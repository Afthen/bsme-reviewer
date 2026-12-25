import test from "node:test";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const requireFromRepository = createRequire(path.join(process.cwd(), "package.json"));
const ts = requireFromRepository("typescript");
// The trusted main-branch validator is used only when the trusted workflow
// path is supplied alongside it for the preflight contract test. The target
// repository audit must exercise its own validator even though the workflow
// step exposes TRUSTED_VALIDATOR_PATH to other commands.
const useTrustedControlPlane = Boolean(
  process.env.TRUSTED_VALIDATOR_PATH && process.env.TRUSTED_SYNC_WORKFLOW_PATH
);
const validatorPath = useTrustedControlPlane
  ? process.env.TRUSTED_VALIDATOR_PATH
  : path.join(process.cwd(), "scripts/validate-generated-output-request.cjs");
const validator = requireFromRepository(validatorPath);

const tasks = {
  tasks: {
    "typescript-focused": {
      commands: [{ id: "build-types", argv: ["npm", "run", "build:types"] }],
      outputPaths: ["src/core/existing.js"]
    },
    "full-verification": {
      commands: [{ id: "full", argv: ["npm", "run", "build:types"] }],
      outputPaths: ["src/core/existing.js", "src/topics/index.js", "src/mcq/index.js"]
    },
    "repository-checks": {
      commands: [{ id: "test", argv: ["npm", "test"] }],
      outputPaths: ["src/core/existing.js"]
    }
  }
};

function body(request) {
  const fence = String.fromCharCode(96).repeat(3);
  return "<!-- generated-output-sync:v1 -->\n\n" + fence + "json\n" + JSON.stringify(request, null, 2) + "\n" + fence + "\n";
}

test("source-derived requests combine compiler outputs with the trusted profile allowlist", () => {
  const parsed = validator.parseGeneratedOutputRequest(body({
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "a".repeat(40),
    profile: "typescript-focused",
    sourcePaths: ["src/topics/hvac/cooling_tower/index.ts", "src/topics/hvac/dryers/system.ts"]
  }), tasks);
  assert.equal(parsed.sourceDerived, true);
  assert.deepEqual(parsed.outputPaths, [
    "src/core/existing.js",
    "src/topics/hvac/cooling_tower/index.js",
    "src/topics/hvac/dryers/system.js"
  ]);
});

test("full-verification accepts new topic sources and retains all fixed outputs", () => {
  const parsed = validator.parseGeneratedOutputRequest(body({
    targetBranch: "feat/new-topic-generation",
    expectedHeadSha: "a".repeat(40),
    profile: "full-verification",
    sourcePaths: ["src/topics/manufacturing/machining/index.ts", "src/topics/manufacturing/machining/system.ts"]
  }), tasks);
  assert.equal(parsed.sourceDerived, true);
  assert.ok(parsed.outputPaths.includes("src/core/existing.js"));
  assert.ok(parsed.outputPaths.includes("src/topics/index.js"));
  assert.ok(parsed.outputPaths.includes("src/mcq/index.js"));
  assert.ok(parsed.outputPaths.includes("src/topics/manufacturing/machining/index.js"));
  assert.ok(parsed.outputPaths.includes("src/topics/manufacturing/machining/system.js"));
});

test("derived outputs that already belong to the trusted profile are deduplicated", () => {
  const parsed = validator.parseGeneratedOutputRequest(body({
    targetBranch: "feat/new-topic-generation",
    expectedHeadSha: "a".repeat(40),
    profile: "full-verification",
    sourcePaths: ["src/core/existing.ts", "src/topics/manufacturing/machining/system.ts"]
  }), tasks);
  assert.equal(parsed.outputPaths.filter(output => output === "src/core/existing.js").length, 1);
  assert.ok(parsed.outputPaths.includes("src/topics/manufacturing/machining/system.js"));
});

test("feature branches are valid generated-output targets", () => {
  const parsed = validator.parseGeneratedOutputRequest(body({
    targetBranch: "feat/752-machine-design-springs-typescript",
    expectedHeadSha: "e".repeat(40),
    profile: "typescript-focused",
    sourcePaths: ["src/topics/machine_design/springs/helical_coil/system.ts"]
  }), tasks);
  assert.equal(parsed.targetBranch, "feat/752-machine-design-springs-typescript");
  const testTarget = validator.parseGeneratedOutputRequest(body({
    targetBranch: "test/442-adversarial-statement-contract",
    expectedHeadSha: "f".repeat(40),
    profile: "typescript-focused",
    sourcePaths: ["src/core/problem_statement.ts"]
  }), tasks);
  assert.equal(testTarget.targetBranch, "test/442-adversarial-statement-contract");
});

test("legacy profile-only requests retain their trusted output allowlist", () => {
  const parsed = validator.parseGeneratedOutputRequest(body({
    targetBranch: "fix/legacy-generated-output",
    expectedHeadSha: "b".repeat(40),
    profile: "full-verification"
  }), tasks);
  assert.equal(parsed.sourceDerived, false);
  assert.deepEqual(parsed.outputPaths, ["src/core/existing.js", "src/topics/index.js", "src/mcq/index.js"]);
});

test("source-derived requests reject profiles without the trusted TypeScript build", () => {
  assert.throws(() => validator.parseGeneratedOutputRequest(body({
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "c".repeat(40),
    profile: "repository-checks",
    sourcePaths: ["src/topics/hvac/dryers/index.ts"]
  }), tasks), /does not execute the TypeScript build/);
});

test("source-derived requests reject traversal, absolute, vendor, invalid-extension, reserved, and duplicate paths", () => {
  const invalid = [
    ["../src/topic.ts"],
    ["/src/topic.ts"],
    ["src/../topic.ts"],
    ["src\\topics\\hvac\\topic.ts"],
    ["src/topics/hvac/topic.js"],
    ["scripts/topic.ts"],
    ["src/vendor/library/topic.ts"],
    ["src/topics/index.ts"],
    ["src/topics/hvac/topic.d.ts"],
    ["src/topics/hvac/topic.ts", "src/topics/hvac/topic.ts"]
  ];
  for (const sourcePaths of invalid) {
    assert.throws(() => validator.deriveOutputPaths(sourcePaths));
  }
});

test("request parser locates one JSON fence structurally and ignores other fenced languages", () => {
  const request = {
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "d".repeat(40),
    profile: "typescript-focused"
  };
  const fence = String.fromCharCode(96).repeat(3);
  const mixed = "<!-- generated-output-sync:v1 -->\n\n" +
    fence + "text\nnot the request\n" + fence + "\n" +
    fence + "json\n" + JSON.stringify(request, null, 2) + "\n" + fence + "\n";
  const parsed = validator.parseGeneratedOutputRequest(mixed, tasks);
  assert.equal(parsed.targetBranch, request.targetBranch);
  assert.equal(parsed.sourceDerived, false);
  assert.throws(() => validator.parseGeneratedOutputRequest(
    "<!-- generated-output-sync:v1 -->\n\n" + fence + "text\n{}\n" + fence,
    tasks
  ), /fenced JSON object/);
  assert.throws(() => validator.parseGeneratedOutputRequest(body(request) + body(request), tasks), /exactly one/);
  assert.throws(() => validator.parseGeneratedOutputRequest(
    "<!-- generated-output-sync:v1 -->\n\n" + fence + "json\n{}",
    tasks
  ), /fenced JSON object/);
});

test("request parser rejects unknown fields, malformed SHAs, and untrusted output overrides", () => {
  const base = {
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "d".repeat(40),
    profile: "full-verification",
    sourcePaths: ["src/topics/hvac/dryers/index.ts"]
  };
  assert.throws(() => validator.parseGeneratedOutputRequest(body({ ...base, outputPaths: ["src/evil.js"] }), tasks), /Do not supply outputPaths/);
  assert.throws(() => validator.parseGeneratedOutputRequest(body({ ...base, expectedHeadSha: "short" }), tasks), /40-character/);
  assert.throws(() => validator.parseGeneratedOutputRequest(body({ ...base, arbitrary: true }), tasks), /Unsupported/);
});


test("request identity is stable for equivalent payloads and unique for explicit retries", () => {
  const base = {
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "e".repeat(40),
    profile: "typescript-focused",
    sourcePaths: ["src/topics/hvac/dryers/system.ts", "src/topics/hvac/cooling_tower/index.ts"]
  };
  const first = validator.parseGeneratedOutputRequest(body(base), tasks);
  const reordered = validator.parseGeneratedOutputRequest(body({
    ...base,
    sourcePaths: [...base.sourcePaths].reverse()
  }), tasks);
  const retry = validator.parseGeneratedOutputRequest(body({
    ...base,
    requestNonce: "retry-2"
  }), tasks);
  assert.equal(first.requestId, reordered.requestId);
  assert.notEqual(first.requestId, retry.requestId);
  assert.equal(first.requestId.length, 64);
});

test("request identity nonce accepts only bounded ASCII token characters", () => {
  const base = {
    targetBranch: "migration/hvac-family",
    expectedHeadSha: "e".repeat(40),
    profile: "typescript-focused",
    sourcePaths: ["src/topics/hvac/dryers/system.ts"]
  };
  assert.throws(() => validator.parseGeneratedOutputRequest(body({ ...base, requestNonce: "retry 2" }), tasks), /requestNonce/);
  assert.throws(() => validator.parseGeneratedOutputRequest(body({ ...base, requestNonce: "x".repeat(129) }), tasks), /requestNonce/);
});

test("core proportionality templates belong to the trusted emitting project", () => {
  const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), "tsconfig.physical-domain.json"), "utf8"));
  assert.ok(config.include.includes("src/core/proportionality.ts"));
  assert.ok(config.include.includes("src/topics/**/*.ts"));
});

test("source validation requires an existing source included in an emitting TypeScript project", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-sync-"));
  try {
    fs.mkdirSync(path.join(root, "src/topics/example"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/topics/example/included.ts"), "export const included: number = 1;\n");
    fs.writeFileSync(path.join(root, "src/topics/example/excluded.ts"), "export const excluded: number = 2;\n");
    fs.writeFileSync(path.join(root, "tsconfig.physical-domain.json"), JSON.stringify({
      compilerOptions: { target: "ES2022", module: "ESNext", noEmit: false, strict: true },
      include: ["src/topics/example/included.ts"]
    }));
    const outputPaths = validator.validateSourcePaths(["src/topics/example/included.ts"], {
      root,
      ts,
      tsconfigPaths: ["tsconfig.physical-domain.json"]
    });
    assert.deepEqual(outputPaths, ["src/topics/example/included.js"]);
    assert.throws(() => validator.validateSourcePaths(["src/topics/example/excluded.ts"], {
      root,
      ts,
      tsconfigPaths: ["tsconfig.physical-domain.json"]
    }), /not included/);
    assert.throws(() => validator.validateSourcePaths(["src/topics/example/missing.ts"], {
      root,
      ts,
      tsconfigPaths: ["tsconfig.physical-domain.json"]
    }), /does not exist/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("generated write-set validation is idempotent and rejects unrelated or missing outputs", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-write-set-"));
  try {
    fs.mkdirSync(path.join(root, "src/core"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/core/a.js"), "export const a = 1;\n");
    fs.writeFileSync(path.join(root, "src/core/b.js"), "export const b = 2;\n");
    assert.deepEqual(validator.validateGeneratedWriteSet(["src/core/a.js"], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: true,
      root
    }), ["src/core/a.js"]);
    assert.deepEqual(validator.validateGeneratedWriteSet([], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: true,
      root
    }), []);
    assert.throws(() => validator.validateGeneratedWriteSet([], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: false,
      root
    }), /No generated JavaScript outputs changed/);
    fs.rmSync(path.join(root, "src/core/b.js"));
    assert.deepEqual(validator.validateGeneratedWriteSet([], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: true,
      requiredOutputPaths: ["src/core/a.js"],
      root
    }), []);
    assert.throws(() => validator.validateGeneratedWriteSet([], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: true,
      requiredOutputPaths: ["src/core/a.js", "src/core/b.js"],
      root
    }), /Expected compiler output is missing/);
    fs.writeFileSync(path.join(root, "src/core/b.js"), "export const b = 2;\n");
    assert.throws(() => validator.validateGeneratedWriteSet(["src/core/a.js", "src/core/b.js"], ["src/core/a.js"], {
      sourceDerived: true,
      root
    }), /outside the approved output set/);
    assert.deepEqual(validator.validateGeneratedWriteSet(["src/core/a.js"], ["src/core/a.js", "src/core/b.js"], {
      sourceDerived: false,
      root
    }), ["src/core/a.js"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});


test("trusted TypeScript build scripts and dependency lock cannot be changed by a target branch", () => {
  const trusted = { scripts: {
    "build:types": "npm run build:physical-domain",
    "build:physical-domain": "tsc -p tsconfig.physical-domain.json",
    "build:study": "tsc -p tsconfig.study.json",
    "build:derivation": "tsc -p tsconfig.derivation.json",
    "build:mcq": "tsc -p tsconfig.mcq.json",
    "verify:types": "npm run typecheck && node --test tests/typescript.test.js",
    "typecheck": "tsc --noEmit"
  }};
  const lock = Buffer.from("trusted lock");
  const sha = crypto.createHash("sha256").update(lock).digest("hex");
  assert.equal(validator.validateTrustedBuildContract({ scripts: { ...trusted.scripts, "test:governance": "node --test" } }, trusted, lock, sha), true);
  assert.throws(() => validator.validateTrustedBuildContract({
    scripts: { ...trusted.scripts, "build:types": "node malicious.js" }
  }, trusted, lock, sha), /changed trusted TypeScript build script/);
  assert.throws(() => validator.validateTrustedBuildContract({ scripts: trusted.scripts }, trusted, Buffer.from("altered lock"), sha), /changed package-lock/);
});

test("git status parser reads NUL-delimited tracked and untracked paths, including spaces", () => {
  assert.deepEqual(validator.parseGitStatusPaths(" M src/changed.js\0?? src/new file.js\0"), [
    "src/changed.js",
    "src/new file.js"
  ]);
});

test("git status parser rejects rename, copy, unmerged, and control-character paths", () => {
  assert.throws(() => validator.parseGitStatusPaths("R  src/new.js\0src/old.js\0"), /Unsupported/);
  assert.throws(() => validator.parseGitStatusPaths("C  src/copied.js\0src/source.js\0"), /Unsupported/);
  assert.throws(() => validator.parseGitStatusPaths("UU src/conflict.js\0"), /Unsupported/);
  assert.throws(() => validator.parseGitStatusPaths("?? src/bad\nname.js\0"), /control characters/);
});

test("git status parser strips one benign leading dot segment but rejects traversal and reports the raw path", () => {
  assert.deepEqual(
    validator.parseGitStatusPaths(" M ./src/changed.js\0?? ./src/new file.js\0"),
    ["src/changed.js", "src/new file.js"]
  );
  assert.throws(
    () => validator.parseGitStatusPaths(" M src/../outside.js\0"),
    error =>
      error.message.includes('Invalid generated-output git status path "src/../outside.js"') &&
      error.message.includes("unsafe path segment")
  );
  assert.throws(
    () => validator.parseGitStatusPaths(" M ../outside.js\0"),
    /unsafe path segment/
  );
});


test("source-derived workflow maps TypeScript paths to JavaScript paths with the extension separator", () => {
  const workflowPath = process.env.TRUSTED_SYNC_WORKFLOW_PATH ||
    path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml");
  const workflow = fs.readFileSync(workflowPath, "utf8");
  assert.ok(workflow.includes('source.slice(0, -3) + ".js"'));
});

test("source-derived workflow heredoc terminator survives YAML block indentation", () => {
  const workflowPath = process.env.TRUSTED_SYNC_WORKFLOW_PATH || path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml");
  const lines = fs.readFileSync(workflowPath, "utf8").split(/\r?\n/);
  const conditionalIndex = lines.findIndex(line => line.includes('if [[ "$SOURCE_DERIVED" == "true" ]]'));
  assert.notEqual(conditionalIndex, -1, "source-derived validation conditional must exist");
  const openerIndex = lines.findIndex((line, index) =>
    index > conditionalIndex && line.includes("node --input-type=commonjs <<'NODE'")
  );
  assert.notEqual(openerIndex, -1, "source-derived validation here-document must exist");
  const terminatorIndex = lines.findIndex((line, index) =>
    index > openerIndex && line.trim() === "NODE"
  );
  assert.notEqual(terminatorIndex, -1, "source-derived validation here-document must close");
  let runBlockIndex = -1;
  for (let index = 0; index < openerIndex; index++) {
    if (lines[index].trim() === "run: |") runBlockIndex = index;
  }
  assert.notEqual(runBlockIndex, -1, "source-derived shell script must belong to a literal run block");
  const firstScriptLine = lines.slice(runBlockIndex + 1).find(line => line.trim().length > 0);
  const runBlockIndent = firstScriptLine.match(/^ */)[0].length;
  assert.equal(
    lines[terminatorIndex].match(/^ */)[0].length,
    runBlockIndent,
    "YAML strips the run-block indentation; the shell here-document terminator must then start at column zero"
  );
  assert.ok(terminatorIndex < lines.findIndex((line, index) => index > terminatorIndex && line.trim() === "fi"));
});


test("generated-output promotions serialize per issue without blocking independent outcomes", () => {
  const workflow = fs.readFileSync(
    process.env.TRUSTED_SYNC_WORKFLOW_PATH || path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml"),
    "utf8"
  );
  assert.match(workflow, /^  group: generated-output-sync-\$\{\{ github\.event\.issue\.number \}\}$/m);
  assert.match(workflow, /^  cancel-in-progress: false$/m);
});


test("incidental compiler siblings are removed without disturbing requested outputs", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-output-cleanup-"));
  const write = (relativePath, value) => {
    const absolute = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, value);
  };
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "ignore" });
  try {
    write("src/requested.ts", "export const requested: number = 1;\n");
    write("src/requested.js", "export const requested = 0;\n");
    write("src/incidental.ts", "export const incidental: number = 2;\n");
    write("src/incidental.js", "export const incidental = 0;\n");
    write("tests/types/contract.ts", "export interface Contract { value: number; }\n");
    git("init");
    git("config", "user.name", "Generated Output Test");
    git("config", "user.email", "generated-output-test@example.invalid");
    git("add", ".");
    git("commit", "-m", "baseline");
    write("src/requested.js", "export const requested = 1;\n");
    write("src/incidental.js", "export const incidental = 2;\n");
    write("tests/types/contract.js", "export {};\n");

    const cleaned = validator.cleanUnrequestedTypeScriptOutputs({
      root,
      outputPaths: ["src/requested.js"]
    });

    assert.deepEqual(cleaned.sort(), ["src/incidental.js", "tests/types/contract.js"]);
    assert.equal(fs.readFileSync(path.join(root, "src/requested.js"), "utf8"), "export const requested = 1;\n");
    assert.equal(fs.readFileSync(path.join(root, "src/incidental.js"), "utf8"), "export const incidental = 0;\n");
    assert.equal(fs.existsSync(path.join(root, "tests/types/contract.js")), false);
    assert.deepEqual(
      validator.parseGitStatusPaths(execFileSync("git", ["status", "--porcelain", "-z"], { cwd: root, encoding: "utf8" })),
      ["src/requested.js"]
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});


test("source-derived promotion accepts a complete 153-file migration batch but remains bounded at 200", () => {
  const sources = Array.from({ length: 153 }, (_, index) =>
    `src/core/promotion-batch-${index}.ts`
  );
  const outputs = validator.deriveOutputPaths(sources);
  assert.equal(outputs.length, 153);
  assert.equal(outputs[0], "src/core/promotion-batch-0.js");
  assert.equal(outputs[152], "src/core/promotion-batch-152.js");
  assert.throws(() => validator.deriveOutputPaths([
    ...sources,
    ...Array.from({ length: 48 }, (_, index) =>
      `src/core/promotion-batch-extra-${index}.ts`
    )
  ]), /between 1 and 200 TypeScript source paths/);
});

test("generated-output promotion reuses exact-head canonical workflow checks before dispatch fallback", () => {
  const workflowPath = process.env.TRUSTED_SYNC_WORKFLOW_PATH || path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml");
  const workflow = fs.readFileSync(workflowPath, "utf8");
  assert.match(workflow, /^  actions: write$/m);
  assert.ok(workflow.includes("ci_verification_plan.mjs"));
  assert.ok(workflow.includes("requiredWorkflows"));
  assert.ok(workflow.includes("git diff --name-only -z"));
  assert.ok(workflow.includes('types: [created, edited]'));
  assert.ok(workflow.includes("github.event.comment.body"));
  assert.ok(workflow.includes("github.actor == github.repository_owner"));
  assert.ok(workflow.includes('issues: write'));
  assert.ok(workflow.includes('generated-output-sync:receipts:v1:start'));
  assert.ok(workflow.includes('steps.preflight.outputs.execute'));
  assert.ok(workflow.indexOf('Claim request and reject stale expected head') < workflow.indexOf('Set up Node.js'));
  assert.ok(workflow.indexOf('rev-parse', workflow.indexOf('Claim request and reject stale expected head')) < workflow.indexOf('npm ci --ignore-scripts'));
  assert.ok(workflow.includes('failureStage'));
  assert.ok(workflow.includes('PROMOTED_HEAD_SHA:'));
  assert.ok(workflow.includes('gh run view "$run_id" --json headSha,conclusion'));
  const handoffStart = workflow.indexOf("name: Reuse or dispatch canonical exact-head CI");
  const handoffEnd = workflow.indexOf("name: Record generated-output request outcome", handoffStart);
  const handoff = workflow.slice(handoffStart, handoffEnd);
  assert.equal((handoff.match(/verify_remote_head/g) || []).length, 3);
  assert.ok(handoff.indexOf("verify_remote_head") < handoff.indexOf("gh pr list"));
  assert.ok(handoff.lastIndexOf("verify_remote_head") > handoff.indexOf("watch_failed"));
  for (const filename of ["tests.yml", "ui-quality.yml", "browser-performance.yml", "spatial-visual.yml", "statement-review-corpus.yml"]) {
    assert.ok(workflow.includes(filename), filename + " must be supported by canonical dispatch");
  }
  assert.ok(workflow.includes('timeout 8m gh run watch "$run_id" --exit-status'));
  assert.ok(workflow.includes('run_ids_file="$RUNNER_TEMP/generated-output-ci-runs.tsv"'));
  assert.ok(workflow.includes('watch_pids+=("$!")'));
  assert.ok(workflow.includes('if ! wait "$pid"; then watch_failed=1; fi'));
  assert.ok(workflow.includes('$PROMOTED_HEAD_SHA|success'));
});

test("pull-request and standalone promotion CI runs do not cancel each other", () => {
  for (const workflowName of ["tests.yml", "ui-quality.yml", "browser-performance.yml"]) {
    const workflow = fs.readFileSync(path.join(process.cwd(), ".github/workflows", workflowName), "utf8");
    assert.match(workflow, /github\.event_name/);
  }
});

test("generated-output profiles isolate registry promotion and include registries in TypeScript promotion", () => {
  const tasksPath = path.join(process.cwd(), "scripts/agent-workspace/tasks.json");
  const tasks = JSON.parse(fs.readFileSync(tasksPath, "utf8")).tasks;
  const expectedRegistries = ["src/mcq/index.js", "src/topics/index.js"];

  const registry = tasks["registry-focused"];
  assert.ok(registry, "registry-focused must be a trusted profile");
  assert.deepEqual([...registry.outputPaths].sort(), expectedRegistries);
  assert.deepEqual(registry.commands.map(command => command.argv), [
    ["npm", "run", "gen:registry"],
    ["npm", "run", "gen:registry", "--", "--check"]
  ]);

  const typescript = tasks["typescript-focused"];
  assert.ok(typescript.outputPaths.includes("src/mcq/index.js"));
  assert.ok(typescript.outputPaths.includes("src/topics/index.js"));
  assert.ok(typescript.commands.some(command =>
    command.argv.join(" ") === "npm run gen:registry"
  ));
});
