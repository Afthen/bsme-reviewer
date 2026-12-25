import { selectTestsForChangedPaths } from "../scripts/test_file_selection.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW_DIRECTORY = path.join(ROOT, ".github/workflows");
const WORKFLOW_FILES = fs.readdirSync(WORKFLOW_DIRECTORY)
  .filter(file => file.endsWith(".yml") || file.endsWith(".yaml"))
  .sort();

function readWorkflow(filename) {
  const source = fs.readFileSync(path.join(WORKFLOW_DIRECTORY, filename), "utf8");
  const document = parseDocument(source, { uniqueKeys: true });
  assert.equal(document.errors.length, 0, filename + " must parse as valid YAML");
  return { source, value: document.toJS() };
}

const workflows = new Map(WORKFLOW_FILES.map(filename => [filename, readWorkflow(filename)]));
const workflow = filename => {
  const result = workflows.get(filename);
  assert.ok(result, "missing workflow " + filename);
  return result.value;
};
const stepsFor = (document, jobId) => {
  const job = document.jobs?.[jobId];
  assert.ok(job, "missing job " + jobId);
  return job.steps ?? [];
};
const allSteps = document => Object.values(document.jobs ?? {}).flatMap(job => job.steps ?? []);
const allActionReferences = document => Object.values(document.jobs ?? {}).flatMap(job => [
  ...(job.uses ? [job.uses] : []),
  ...(job.steps ?? []).flatMap(step => step.uses ? [step.uses] : [])
]);
const hasKey = (value, key) => {
  if (Array.isArray(value)) return value.some(item => hasKey(item, key));
  if (value === null || typeof value !== "object") return false;
  return Object.entries(value).some(([entryKey, entryValue]) =>
    entryKey === key || hasKey(entryValue, key)
  );
};
const isPinnedReference = reference => {
  const separator = reference.lastIndexOf("@");
  if (separator <= 0) return false;
  const digest = reference.slice(separator + 1);
  return digest.length === 40 && Array.from(digest).every(character =>
    "0123456789abcdef".includes(character)
  );
};
const taskRegistry = JSON.parse(fs.readFileSync(
  path.join(ROOT, "scripts/agent-workspace/tasks.json"), "utf8"
));

test("all GitHub Actions workflow documents parse and expose string run scalars", () => {
  assert.ok(WORKFLOW_FILES.length > 0);
  for (const filename of WORKFLOW_FILES) {
    const document = workflow(filename);
    for (const [jobId, job] of Object.entries(document.jobs ?? {})) {
      for (const step of job.steps ?? []) {
        if (Object.hasOwn(step, "run")) {
          assert.equal(typeof step.run, "string", filename + ":" + jobId + " run must be a YAML string scalar");
        }
      }
    }
  }
});

test("external workflow actions are SHA-pinned and local reusable workflows resolve", () => {
  for (const filename of WORKFLOW_FILES) {
    for (const reference of allActionReferences(workflow(filename))) {
      if (reference.startsWith("./")) {
        const localPath = path.resolve(ROOT, reference);
        assert.ok(fs.existsSync(localPath), filename + " references missing local action/workflow " + reference);
        if (reference.endsWith(".yml") || reference.endsWith(".yaml")) {
          const local = parseDocument(fs.readFileSync(localPath, "utf8"), { uniqueKeys: true });
          assert.equal(local.errors.length, 0, reference + " must parse as YAML");
          assert.ok(local.toJS().on?.workflow_call, reference + " must expose workflow_call");
        }
      } else {
        assert.ok(isPinnedReference(reference), filename + " has an unpinned action " + reference);
      }
    }
  }
});

test("every Linux runner job declares a fixed image and explicit timeout", () => {
  for (const filename of WORKFLOW_FILES) {
    for (const [jobId, job] of Object.entries(workflow(filename).jobs ?? {})) {
      const runners = Array.isArray(job["runs-on"]) ? job["runs-on"] : [job["runs-on"]];
      if (runners.some(runner => typeof runner === "string" && runner.startsWith("ubuntu-"))) {
        assert.ok(!runners.includes("ubuntu-latest"), filename + ":" + jobId + " must not use a floating Ubuntu image");
        assert.ok(Number.isInteger(job["timeout-minutes"]) && job["timeout-minutes"] > 0,
          filename + ":" + jobId + " must have an explicit timeout");
      }
    }
  }
});

test("only generated-output promotion receives Actions write permission", () => {
  for (const filename of WORKFLOW_FILES) {
    const document = workflow(filename);
    const permissionMaps = [
      document.permissions,
      ...Object.values(document.jobs ?? {}).map(job => job.permissions)
    ].filter(value => value && typeof value === "object");
    const hasActionsWrite = permissionMaps.some(permissions => permissions.actions === "write");
    assert.equal(hasActionsWrite, filename === "sync-generated-outputs.yml",
      filename + " Actions permission scope");
  }
});

test("agent workspace dispatch uses the owning canonical-status comment, remains owner-only and read-only", () => {
  const document = workflow("agent-workspace.yml");
  const job = document.jobs.execute;
  assert.deepEqual(document.permissions, { contents: "read", issues: "read" });
  assert.deepEqual(job.permissions, { contents: "read", issues: "read" });
  assert.deepEqual(document.on.issue_comment.types, ["created", "edited"]);
  assert.equal(document.on.issues, undefined);
  assert.ok(job.if.includes("github.actor == github.repository_owner"));
  assert.ok(job.if.includes("github.event.issue.state == 'open'"));
  assert.ok(job.if.includes("github.event.issue.pull_request == null"));
  assert.ok(job.if.includes("github.event.issue.user.login == github.repository_owner"));
  assert.ok(job.if.includes("github.event.comment.user.login == github.repository_owner"));
  assert.ok(job.if.includes("startsWith(github.event.comment.body, '<!-- authored-by:assistant | canonical-status -->')"));
  assert.ok(job.if.includes("contains(github.event.comment.body, '<!-- agent-workspace:dispatch:v1 -->')"));
  assert.ok(!job.if.includes("[AGENT WORKSPACE]"));
  assert.equal(hasKey(document, "GITHUB_TOKEN"), false);

  const steps = stepsFor(document, "execute");
  const dispatchKey = steps.find(step => step.id === "dispatch_key");
  assert.ok(dispatchKey.run.includes("dispatchCommentPayload"));
  assert.ok(dispatchKey.run.includes("shouldExecuteCommentEdit"));
  assert.equal(dispatchKey.env.COMMENT_BODY, "${{ github.event.comment.body }}");
  assert.equal(dispatchKey.env.PREVIOUS_COMMENT_BODY, "${{ github.event.changes.body.from }}");
  const request = steps.find(step => step.id === "request");
  assert.equal(request.env.COMMENT_BODY, "${{ github.event.comment.body }}");
  assert.equal(request.env.COMMENT_USER, "${{ github.event.comment.user.login }}");
  assert.equal(request.env.ISSUE_IS_PULL_REQUEST, "${{ github.event.issue.pull_request && 'true' || 'false' }}");

  const controlCheckout = steps.find(step => step.id === "control_checkout");
  const targetCheckout = steps.find(step => step.id === "target_checkout");
  assert.equal(controlCheckout.with.ref, "${{ github.sha }}");
  assert.equal(controlCheckout.with["persist-credentials"], false);
  assert.equal(targetCheckout.with.ref, "${{ steps.request.outputs.commit_sha }}");
  assert.equal(targetCheckout.with["persist-credentials"], false);

  for (const task of Object.values(taskRegistry.tasks)) {
    for (const command of task.commands) {
      assert.ok(!["git", "gh"].includes(command.argv[0]),
        "registered workspace commands must not directly invoke Git or GitHub write tools");
    }
  }
});

test("agent workspace task options and read-only caches match the trusted registry", () => {
  const document = workflow("agent-workspace.yml");
  const options = document.on.workflow_dispatch.inputs.task_id.options;
  assert.deepEqual(options, Object.keys(taskRegistry.tasks));

  const steps = stepsFor(document, "execute");
  const npmCache = steps.find(step => step.id === "npm_cache");
  const browserCache = steps.find(step => step.id === "browser_cache");
  assert.equal(npmCache.with.key,
    "node-cache-${{ runner.os }}-x64-npm-${{ hashFiles('workspace/package-lock.json') }}");
  assert.equal(browserCache.with.key,
    "${{ runner.os }}-ubuntu-24.04-playwright-core-${{ hashFiles('workspace/package-lock.json') }}-chromium");
  assert.equal(npmCache.with["lookup-only"], true);
  assert.equal(browserCache.with["lookup-only"], true);
  assert.equal(npmCache.with["restore-keys"], undefined);
  assert.equal(browserCache.with["restore-keys"], undefined);

  const browserVerify = steps.find(step => step.id === "browser_verify");
  assert.equal(browserVerify.name, "Verify Chromium launch before browser task execution");
  const finalizer = steps.find(step => step.name === "Finalize machine-readable result");
  assert.equal(finalizer.env.STEP_BROWSER_VERIFY, "${{ steps.browser_verify.outcome }}");
});

test("generated-output promotion is owner-only, repository-serialized, and edit-safe", () => {
  const document = workflow("sync-generated-outputs.yml");
  assert.deepEqual(document.on.issue_comment.types, ["created", "edited"]);
  assert.equal(document.concurrency.group, "generated-output-sync-${{ github.repository }}");
  assert.equal(document.concurrency["cancel-in-progress"], false);
  assert.deepEqual(document.permissions, {
    actions: "write",
    contents: "write",
    "pull-requests": "read"
  });

  const job = document.jobs.sync;
  assert.ok(job.if.includes("github.actor == github.repository_owner"));
  assert.ok(job.if.includes("github.event.comment.user.login == github.repository_owner"));
  assert.ok(job.if.includes("github.event.issue.pull_request == null"));
  assert.ok(job.if.includes("startsWith(github.event.comment.body, '<!-- authored-by:assistant | canonical-status -->')"));
  assert.ok(job.if.includes("contains(github.event.comment.body, '<!-- generated-output-sync:v1 -->')"));
  const dispatchKey = stepsFor(document, "sync").find(step => step.id === "dispatch_key");
  assert.ok(dispatchKey.run.includes("extractGeneratedOutputRequestPayload"));
  assert.ok(dispatchKey.run.includes("PREVIOUS_COMMENT_BODY"));
  const request = stepsFor(document, "sync").find(step => step.id === "request");
  assert.ok(request.if.includes("steps.dispatch_key.outputs.execute == 'true'"));
});

test("generated-output promotion claims durable receipts and verifies the remote exact head", () => {
  const steps = stepsFor(workflow("sync-generated-outputs.yml"), "sync");
  const preflight = steps.find(step => step.id === "preflight");
  const generate = steps.find(step => step.id === "generate");
  const handoff = steps.find(step => step.id === "ci_handoff");
  const outcome = steps.find(step => step.name === "Record immutable generated-output outcome receipt");

  assert.ok(preflight.run.includes("generatedOutputReceiptRefs"));
  assert.ok(preflight.run.includes("claimRef"));
  assert.ok(preflight.run.includes('execFileSync("git", ["ls-remote", "--refs", "origin", claimRef]'));
  assert.ok(preflight.run.includes('execFileSync("git", ["push", "origin", claimRef]'));
  assert.ok(preflight.run.includes("rejected-stale"));
  assert.ok(preflight.run.includes("requestId"));
  assert.ok(generate.run.includes("validateSourcePaths"));
  assert.ok(generate.run.includes("run-generated-output-profile.mjs"));
  assert.ok(generate.run.includes("generated-output-profile-commands.mjs"));;
  assert.ok(generate.run.includes(String.fromCharCode(10) + "NODE" + String.fromCharCode(10)));
  assert.ok(handoff.run.includes("verify_remote_head"));
  assert.ok(handoff.run.includes("git ls-remote --heads origin"));
  assert.ok(outcome.run.includes("generatedOutputReceiptRefs"));
  assert.ok(outcome.run.includes("generated-output-sync/v1/result/"));
  assert.ok(outcome.run.includes('execFileSync("git", ["push", "origin", resultRef]'));
  assert.ok(outcome.run.includes("succeeded"));
  assert.ok(outcome.run.includes("failed"));
  assert.ok(!outcome.run.includes("/issues/comments/"));
});

test("draft CI remains targeted while strict TypeScript stays in the full verification tier", () => {
  const document = workflow("tests.yml");
  assert.ok(document.jobs.targeted.if.includes("github.event.pull_request.draft"));
  assert.ok(document.jobs.matrix.if.includes("!github.event.pull_request.draft"));
  assert.ok(document.jobs.rest.if.includes("!github.event.pull_request.draft"));
  assert.ok(document.jobs.full.needs.includes("typescript"));
  assert.ok(document.jobs.typescript.steps.some(step =>
    step.name === "Enforce strict TypeScript contracts"
  ));
});

test("UI, browser, spatial, and statement workflows use exact-head path-scoped PR triggers", () => {
  const cases = [
    ["ui-quality.yml", ["app.js", "src/**", "styles/**", "tsconfig*.json"]],
    ["browser-performance.yml", ["app.js", "src/**", "scripts/benchmark_browser_startup.js"]],
    ["spatial-visual.yml", ["src/**/spatial_*", "src/spatial_extensions/**", "tsconfig*.json"]],
    ["statement-review-corpus.yml", ["app.js", "src/topics/**", "scripts/render_statement_review_corpus.mjs"]]
  ];
  for (const [filename, requiredPaths] of cases) {
    const document = workflow(filename);
    assert.deepEqual(document.on.pull_request.branches, ["**"]);
    assert.ok(document.on.pull_request.types.includes("synchronize"));
    for (const requiredPath of requiredPaths) {
      assert.ok(document.on.pull_request.paths.includes(requiredPath),
        filename + " missing path filter " + requiredPath);
    }
    assert.equal(document.concurrency["cancel-in-progress"], true);
    assert.ok(document.concurrency.group.includes("${{ github.event_name }}"));
  }
});

test("post-CI task graph and branch lifecycle audits remain exact-head and non-cancelling", () => {
  const graph = workflow("agent-task-graph-workflow-run.yml");
  assert.deepEqual(graph.on.workflow_run.types, ["completed"]);
  for (const name of [
    "BSME Reviewer Tests",
    "UI Quality",
    "Browser Performance Baseline",
    "Spatial Diagram Visual Verification",
    "Statement Corpus Review"
  ]) assert.ok(graph.on.workflow_run.workflows.includes(name));
  assert.equal(graph.jobs.audit.uses, "./.github/workflows/agent-task-graph-core.yml");
  assert.equal(graph.concurrency["cancel-in-progress"], false);

  const lifecycle = workflow("branch-lifecycle-audit.yml");
  assert.deepEqual(lifecycle.on.push.branches, ["main"]);
  assert.ok(lifecycle.on.schedule.some(schedule => schedule.cron === "17 */6 * * *"));
  assert.equal(lifecycle.jobs.audit.uses, "./.github/workflows/branch-lifecycle-core.yml");
  assert.equal(lifecycle.concurrency["cancel-in-progress"], false);
});

test("performance baselines and issue/PR bijection retain separate trigger scopes", () => {
  const performance = workflow("performance-baselines.yml");
  assert.ok(performance.on.push.branches.includes("perf/**"));
  assert.equal(performance.on.pull_request, undefined);

  const bijection = workflow("issue-pr-bijection.yml");
  assert.deepEqual(bijection.on.issues.types, ["opened", "edited", "closed", "reopened"]);
  assert.deepEqual(bijection.on.pull_request.types, ["opened", "edited", "closed", "reopened"]);
});

test("PR and standalone verification events have distinct concurrency groups", () => {
  for (const filename of ["tests.yml", "ui-quality.yml", "browser-performance.yml"]) {
    const group = workflow(filename).concurrency.group;
    assert.ok(group.includes("${{ github.event_name }}"), filename + " must isolate event types");
  }
});

test("workflow changes select parser-based workflow contracts in draft CI", () => {
  const selected = selectTestsForChangedPaths([".github/workflows/tests.yml"]);
  assert.ok(selected.includes("test/audit_workflow_coalescing_test.js"));
  assert.ok(selected.includes("test/workflow_yaml_contract_test.js"));
  assert.ok(selected.includes("test/run_hygiene_test.js"));

  assert.ok(selected.includes("test/typescript_migration_inventory_test.js"));
});


test("generated-output workflow claim and result scripts execute idempotent Git receipts", () => {
  const steps = stepsFor(workflow("sync-generated-outputs.yml"), "sync");
  const preflight = steps.find(step => step.id === "preflight");
  const outcome = steps.find(step => step.name === "Record immutable generated-output outcome receipt");
  assert.ok(preflight?.run);
  assert.ok(outcome?.run);
  const extractNodeScript = run => {
    const marker = "node --input-type=commonjs <<'NODE'\\n";
    const start = run.indexOf(marker);
    const end = run.lastIndexOf("\\nNODE");
    assert.ok(start >= 0 && end > start, "workflow step must contain an executable Node heredoc");
    return run.slice(start + marker.length, end);
  };
  const preflightScript = extractNodeScript(preflight.run);
  const outcomeScript = extractNodeScript(outcome.run);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-output-receipts-"));
  try {
    const remote = path.join(temp, "remote.git");
    const repository = path.join(temp, "work");
    const bin = path.join(temp, "bin");
    const runnerTemp = path.join(temp, "runner");
    fs.mkdirSync(bin);
    fs.mkdirSync(runnerTemp);
    execFileSync("git", ["init", "--bare", remote], { stdio: "ignore" });
    execFileSync("git", ["init", repository], { stdio: "ignore" });
    execFileSync("git", ["checkout", "-b", "feature/receipt-test"], { cwd: repository, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Receipt Test"], { cwd: repository });
    execFileSync("git", ["config", "user.email", "receipt-test@example.invalid"], { cwd: repository });
    fs.writeFileSync(path.join(repository, "source.ts"), "export const receiptTest = true;\\n");
    execFileSync("git", ["add", "source.ts"], { cwd: repository });
    execFileSync("git", ["commit", "-m", "receipt test source"], { cwd: repository, stdio: "ignore" });
    const actualHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repository, encoding: "utf8" }).trim();
    execFileSync("git", ["remote", "add", "origin", remote], { cwd: repository });
    execFileSync("git", ["push", "--set-upstream", "origin", "feature/receipt-test"], { cwd: repository, stdio: "ignore" });
    const ghStub = path.join(bin, "gh");
    fs.writeFileSync(ghStub, "#!/bin/sh\\nexit 0\\n");
    fs.chmodSync(ghStub, 0o755);
    const outputPath = path.join(temp, "github-output.txt");
    const summaryPath = path.join(temp, "step-summary.md");
    fs.writeFileSync(outputPath, "");
    fs.writeFileSync(summaryPath, "");
    const baseEnv = {
      ...process.env,
      PATH: bin + path.delimiter + (process.env.PATH || ""),
      GH_TOKEN: "local-test-token",
      TRUSTED_VALIDATOR_PATH: path.join(ROOT, "scripts/validate-generated-output-request.cjs"),
      RUNNER_TEMP: runnerTemp,
      GITHUB_OUTPUT: outputPath,
      GITHUB_STEP_SUMMARY: summaryPath,
      GITHUB_SERVER_URL: "https://github.com",
      GITHUB_REPOSITORY: "Afthen/bsme-reviewer",
      GITHUB_RUN_ID: "receipt-test-run",
      SOURCE_PATHS_JSON: JSON.stringify(["src/example.ts"]),
      TARGET_BRANCH: "feature/receipt-test",
      PROFILE: "test"
    };
    const runScript = (script, env) => execFileSync(
      process.execPath,
      ["--input-type=commonjs"],
      { cwd: repository, env, input: script, encoding: "utf8" }
    );
    const claimRef = requestId => "refs/tags/generated-output-sync/v1/claim/" + requestId;
    const resultRef = requestId => "refs/tags/generated-output-sync/v1/result/" + requestId;
    const remoteHas = ref => execFileSync(
      "git",
      ["ls-remote", "--refs", "origin", ref],
      { cwd: repository, encoding: "utf8" }
    ).trim().length > 0;
    const tagReceipt = ref => {
      const raw = execFileSync("git", ["cat-file", "-p", ref], { cwd: repository, encoding: "utf8" });
      const separator = raw.indexOf("\\n\\n");
      assert.ok(separator >= 0, "annotated tag must contain a receipt message");
      return JSON.parse(raw.slice(separator + 2).trim());
    };

    const firstRequestId = "a".repeat(64);
    const firstEnv = {
      ...baseEnv,
      REQUEST_ID: firstRequestId,
      EXPECTED_HEAD_SHA: actualHead
    };
    runScript(preflightScript, firstEnv);
    assert.match(fs.readFileSync(outputPath, "utf8"), /execute=true/);
    assert.match(fs.readFileSync(outputPath, "utf8"), /request_claimed=true/);
    assert.ok(remoteHas(claimRef(firstRequestId)));
    assert.equal(tagReceipt(claimRef(firstRequestId)).status, "accepted");

    fs.writeFileSync(outputPath, "");
    runScript(preflightScript, firstEnv);
    assert.match(fs.readFileSync(outputPath, "utf8"), /execute=false/);
    assert.match(fs.readFileSync(outputPath, "utf8"), /request_claimed=false/);
    assert.match(fs.readFileSync(outputPath, "utf8"), /replay=true/);
    assert.equal(remoteHas(resultRef(firstRequestId)), false);

    const staleRequestId = "b".repeat(64);
    const staleExpectedHead = "f".repeat(40);
    const staleEnv = {
      ...baseEnv,
      REQUEST_ID: staleRequestId,
      EXPECTED_HEAD_SHA: staleExpectedHead
    };
    fs.writeFileSync(outputPath, "");
    runScript(preflightScript, staleEnv);
    assert.match(fs.readFileSync(outputPath, "utf8"), /execute=false/);
    assert.match(fs.readFileSync(outputPath, "utf8"), /request_claimed=true/);
    assert.match(fs.readFileSync(outputPath, "utf8"), /rejected_stale=true/);
    assert.equal(tagReceipt(claimRef(staleRequestId)).status, "rejected-stale");
    runScript(outcomeScript, {
      ...staleEnv,
      OUTPUT_HEAD_SHA: actualHead,
      ACTUAL_HEAD_SHA: actualHead,
      JOB_STATUS: "failure",
      REJECTED_STALE: "true",
      STEP_REQUEST: "success",
      STEP_PREFLIGHT: "success",
      STEP_REJECT_STALE: "failure",
      STEP_GENERATE: "skipped",
      STEP_VALIDATE_OUTPUTS: "skipped",
      STEP_COMMIT_OUTPUTS: "skipped",
      STEP_CI_HANDOFF: "skipped"
    });
    const staleResult = tagReceipt(resultRef(staleRequestId));
    assert.equal(staleResult.status, "rejected-stale");
    assert.equal(staleResult.failureStage, "stale-head-rejection");
    assert.equal(staleResult.expectedHeadSha, staleExpectedHead);
    assert.equal(staleResult.actualHeadSha, actualHead);

    const successRequestId = "c".repeat(64);
    const successEnv = {
      ...baseEnv,
      REQUEST_ID: successRequestId,
      EXPECTED_HEAD_SHA: actualHead
    };
    fs.writeFileSync(outputPath, "");
    runScript(preflightScript, successEnv);
    runScript(outcomeScript, {
      ...successEnv,
      OUTPUT_HEAD_SHA: actualHead,
      ACTUAL_HEAD_SHA: actualHead,
      JOB_STATUS: "success",
      REJECTED_STALE: "false",
      STEP_REQUEST: "success",
      STEP_PREFLIGHT: "success",
      STEP_REJECT_STALE: "skipped",
      STEP_GENERATE: "success",
      STEP_VALIDATE_OUTPUTS: "success",
      STEP_COMMIT_OUTPUTS: "success",
      STEP_CI_HANDOFF: "success"
    });
    const successResult = tagReceipt(resultRef(successRequestId));
    assert.equal(successResult.status, "succeeded");
    assert.equal(successResult.failureStage, null);
    assert.equal(successResult.actualHeadSha, actualHead);
    assert.match(fs.readFileSync(summaryPath, "utf8"), /Generated-output request receipt/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
