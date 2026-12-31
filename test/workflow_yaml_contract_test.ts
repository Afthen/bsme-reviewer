import { selectTestsForChangedPaths } from "@scripts/ci/test_file_selection.js";
import { createRequire } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW_DIRECTORY = path.join(ROOT, ".github/workflows");
const WORKFLOW_FILES = fs.readdirSync(WORKFLOW_DIRECTORY)
  .filter(file => file.endsWith(".yml") || file.endsWith(".yaml"))
  .sort();

function readWorkflow(filename: string) {
  const source = fs.readFileSync(path.join(WORKFLOW_DIRECTORY, filename), "utf8");
  const document = parseDocument(source, { uniqueKeys: true });
  assert.equal(document.errors.length, 0, filename + " must parse as valid YAML");
  return { source, value: document.toJS() };
}

const workflows = new Map<string, { source: string; value: unknown }>(WORKFLOW_FILES.map(filename => [filename, readWorkflow(filename)]));
const workflow = (filename: string): any => {
  const result = workflows.get(filename);
  assert.ok(result, "missing workflow " + filename);
  return result.value;
};
const stepsFor = (document: any, jobId: string) => {
  const job = document.jobs?.[jobId];
  assert.ok(job, "missing job " + jobId);
  return job.steps ?? [];
};
const allSteps = (document: any) => Object.values(document.jobs ?? {}).flatMap(job => job.steps ?? []);
const allActionReferences = (document: any) => Object.values(document.jobs ?? {}).flatMap(job => [
  ...(job.uses ? [job.uses] : []),
  ...(job.steps ?? []).flatMap(step => step.uses ? [step.uses] : [])
]);
const hasKey = (value: unknown, key: string): boolean => {
  if (Array.isArray(value)) return value.some(item => hasKey(item, key));
  if (value === null || typeof value !== "object") return false;
  return Object.entries(value).some(([entryKey, entryValue]) =>
    entryKey === key || hasKey(entryValue, key)
  );
};
const isPinnedReference = (reference: string): boolean => {
  const separator = reference.lastIndexOf("@");
  if (separator <= 0) return false;
  const digest = reference.slice(separator + 1);
  return digest.length === 40 && Array.from(digest).every(character =>
    "0123456789abcdef".includes(character)
  );
};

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
    assert.equal(hasActionsWrite, ["sync-generated-outputs.yml"].includes(filename),
      filename + " Actions permission scope");
  }
});


test("Pages publishing requires an explicit repository-owner release authorization", () => {
  const document = workflow("deploy.yml");
  assert.deepEqual(Object.keys(document.on.workflow_dispatch.inputs).sort(), [
    "commit_sha",
    "release_authorization"
  ]);
  assert.equal(document.on.workflow_dispatch.inputs.commit_sha.required, true);
  assert.equal(document.on.workflow_dispatch.inputs.release_authorization.required, true);
  assert.ok(document.on.workflow_dispatch.inputs.release_authorization.description.includes("AUTHORIZE-PAGES-RELEASE"));
  assert.ok(document.jobs.validation_gate.if.includes("github.actor == github.repository_owner"));
  assert.ok(document.jobs.validation_gate.if.includes("inputs.release_authorization == 'AUTHORIZE-PAGES-RELEASE'"));
  assert.equal(document.jobs.deploy.if, "needs.build.outputs.current == 'true'");
});

test("Pages release validation pins every GitHub CLI query to the explicit repository", () => {
  const document = workflow("deploy.yml");
  const validate = stepsFor(document, "validation_gate").find(step => step.id === "validate");
  assert.ok(validate, "release validation step must exist");
  const runListCalls = validate.run.match(/gh run list[^\n]*/g) ?? [];
  const runViewCalls = validate.run.match(/gh run view[^\n]*/g) ?? [];
  assert.equal(runListCalls.length, 2, "both previous-deployment and exact-head run queries must be present");
  assert.equal(runViewCalls.length, 1, "full BSME job inspection must be present");
  for (const command of [...runListCalls, ...runViewCalls]) {
    assert.ok(command.includes('--repo "$GITHUB_REPOSITORY"'),
      "GitHub CLI command must not depend on checkout working-directory discovery: " + command);
  }
  assert.equal(validate.env.GH_TOKEN, "${{ github.token }}");
  assert.equal(document.jobs.validation_gate.permissions.actions, "read");
});

test("draft CI remains targeted while strict TypeScript stays in the full verification tier", () => {
  const document = workflow("tests.yml");
  assert.ok(document.jobs.targeted.if.includes("github.event_name == 'pull_request'"));
  assert.ok(document.jobs["matrix-shards"].if.includes("!github.event.pull_request.draft"));
  assert.ok(document.jobs.rest.if.includes("!github.event.pull_request.draft"));
  assert.ok(document.jobs.full.if.includes("always()"));
  assert.ok(!document.jobs.typescript.if);
  assert.ok(document.jobs.typescript.steps.some(step =>
    step.name === "Enforce strict TypeScript contracts"
  ));
});

test("Pages deployment policy changes trigger every specialized release validator", () => {
  for (const filename of [
    "browser-performance.yml",
    "spatial-visual.yml",
    "statement-review-corpus.yml"
  ]) {
    const document = workflow(filename);
    assert.ok(document.on.push.paths.includes(".github/workflows/deploy.yml"),
      filename + " must rerun on main when Pages release policy changes");
    assert.ok(document.on.pull_request.paths.includes(".github/workflows/deploy.yml"),
      filename + " must rerun on PRs when Pages release policy changes");
  }
});

test("required workflow path filters and plan path policies agree in both directions", () => {
  interface WorkflowPolicy {
    readonly name: string;
    readonly workflow: string;
    readonly pathFilters: readonly string[] | null;
  }
  const { REQUIRED_WORKFLOW_POLICIES }: {
    REQUIRED_WORKFLOW_POLICIES: readonly WorkflowPolicy[];
  } = require("@scripts/governance/audit-workflow-coalescing.cjs");
  for (const policy of REQUIRED_WORKFLOW_POLICIES) {
    const document = workflow(policy.workflow);
    for (const trigger of ["push", "pull_request"]) {
      const workflowPaths: unknown = document.on?.[trigger]?.paths;
      if (policy.pathFilters === null) {
        assert.equal(workflowPaths, undefined,
          policy.workflow + " must stay unfiltered because the plan always requires " + policy.name);
        continue;
      }
      assert.ok(Array.isArray(workflowPaths),
        policy.workflow + ".on." + trigger + ".paths must list the planned path filters");
      const workflowSet = new Set(workflowPaths);
      const policySet = new Set(policy.pathFilters);
      const missingFromWorkflow = [...policySet].filter(pattern => !workflowSet.has(pattern));
      const missingFromPolicy = [...workflowSet].filter(pattern => !policySet.has(pattern));
      assert.deepEqual(missingFromWorkflow, [],
        policy.workflow + ".on." + trigger + ".paths is missing plan paths");
      assert.deepEqual(missingFromPolicy, [],
        policy.name + " plan is missing " + policy.workflow + ".on." + trigger + ".paths entries");
    }
  }
});

test("UI, browser, spatial, and statement workflows use exact-head path-scoped PR triggers", () => {
  const cases = [
    ["ui-quality.yml", ["app.js", "src/**", "styles/**", "tsconfig*.json"]],
    ["browser-performance.yml", ["app.js", "src/**", "scripts/benchmarks/benchmark_browser_startup.js"]],
    ["spatial-visual.yml", ["src/**/spatial_*", "src/spatial_extensions/**", "tsconfig*.json"]],
    ["statement-review-corpus.yml", ["app.js", "src/topics/**", "scripts/build/render_statement_review_corpus.mjs"]]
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

test("post-CI branch lifecycle audit remains exact-head and non-cancelling", () => {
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
  assert.ok(!bijection.on.pull_request.types.includes("synchronize"),
    "issue-PR bijection must not rerun on code-only synchronize events");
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

test("deeply nested YAML collections produce a bounded parse diagnostic", () => {
  const source = "[".repeat(5000) + "1" + "]".repeat(5000);
  const document = parseDocument(source);
  assert.ok(document.errors.length > 0, "deep nesting must be rejected");
  assert.ok(
    document.errors.every(error => error.name === "YAMLParseError"),
    "deep nesting must produce YAMLParseError diagnostics, not a stack-overflow RangeError"
  );
});

const COMMITTED_WORKFLOW_FILES = new Set(
  execFileSync("git", ["ls-files"], { cwd: ROOT }).toString().split("\n").filter(Boolean)
);
function isCommitted(relativePath: string): boolean {
  return COMMITTED_WORKFLOW_FILES.has(relativePath.replace(/\\/g, "/"));
}
function generatedSource(relativePath: string): string | null {
  const match = relativePath.match(/\.(js|cjs|mjs)$/);
  if (!match) return null;
  const extension = match[0];
  const sourceExtension = extension === ".cjs" ? ".cts" : extension === ".mjs" ? ".mts" : ".ts";
  return relativePath.slice(0, -extension.length) + sourceExtension;
}

test("workflow github-script steps build or commit every required local path before use", () => {
  for (const filename of WORKFLOW_FILES) {
    const document = workflow(filename);
    for (const [jobId, job] of Object.entries(document.jobs ?? {})) {
      let builtTooling = false;
      for (const step of job.steps ?? []) {
        if (typeof step.run === "string" && /build:tooling|npm run build\b/.test(step.run)) {
          builtTooling = true;
        }
        const script = step.with?.script ?? step.script;
        if (typeof script !== "string") continue;
        const requires = [...script.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)]
          .map(match => match[1])
          .filter((requiredPath): requiredPath is string => !!requiredPath);
        for (const requiredPath of requires) {
          if (!requiredPath.startsWith(".") && !requiredPath.startsWith("scripts/") && !requiredPath.startsWith("test/") && !requiredPath.startsWith(".github/")) {
            continue;
          }
          const normalized = requiredPath.replace(/^\.\//, "");
          const localPath = path.resolve(ROOT, normalized);
          const relativePath = path.relative(ROOT, localPath).replace(/\\/g, "/");
          if (isCommitted(relativePath)) continue;
          const source = generatedSource(relativePath);
          if (source && isCommitted(source)) {
            assert.ok(
              builtTooling,
              filename + ":" + jobId + " requires " + requiredPath + " before building governance scripts"
            );
          } else {
            assert.fail(filename + ":" + jobId + " requires a path that does not exist: " + requiredPath);
          }
        }
      }
    }
  }
});
