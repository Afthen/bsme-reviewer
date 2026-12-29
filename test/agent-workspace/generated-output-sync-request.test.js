import test from "node:test";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
const requireFromRepository = createRequire(path.join(process.cwd(), "package.json"));
const { parse: parseYaml } = requireFromRepository("yaml");
function loadTaskProfileSnapshot({ eventName, readTrusted, readWorkingTree }) {
    if (eventName === "issue_comment" || eventName === "workflow_dispatch") {
        try {
            return JSON.parse(readTrusted()).tasks;
        }
        catch {
            return JSON.parse(readWorkingTree()).tasks;
        }
    }
    return JSON.parse(readWorkingTree()).tasks;
}
const ts = requireFromRepository("typescript");
const validatorPath = process.env.TRUSTED_VALIDATOR_PATH || path.join(process.cwd(), "scripts/governance/validate-generated-output-request.cjs");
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
    return "<!-- authored-by:assistant | canonical-status -->\n<!-- generated-output-sync:v1 -->\n" + fence + "json\n" + JSON.stringify(request, null, 2) + "\n" + fence + "\n";
}
test("temporary trusted copies resolve YAML from the repository dependency tree", () => {
    const resolved = requireFromRepository.resolve("yaml");
    assert.ok(resolved.startsWith(path.join(process.cwd(), "node_modules") + path.sep), "YAML must resolve from the checked-out repository, not the temporary test directory");
    assert.equal(typeof parseYaml, "function");
});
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
        sourcePaths: ["src/core/problem/problem_statement.ts"]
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
test("core proportionality templates belong to the trusted emitting project", () => {
    const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), "tsconfig.physical-domain.json"), "utf8"));
    assert.ok(config.include.includes("src/core/assessment/proportionality.ts"));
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
    }
    finally {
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
    }
    finally {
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
            "verify:types": "npm run typecheck && node --test test/typescript.test.js",
            "typecheck": "tsc --noEmit"
        } };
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
    assert.deepEqual(validator.parseGitStatusPaths(" M ./src/changed.js\0?? ./src/new file.js\0"), ["src/changed.js", "src/new file.js"]);
    assert.throws(() => validator.parseGitStatusPaths(" M src/../outside.js\0"), error => error.message.includes('Invalid generated-output git status path "src/../outside.js"') &&
        error.message.includes("unsafe path segment"));
    assert.throws(() => validator.parseGitStatusPaths(" M ../outside.js\0"), /unsafe path segment/);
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
    const openerIndex = lines.findIndex((line, index) => index > conditionalIndex && line.includes("node --input-type=commonjs <<'NODE'"));
    assert.notEqual(openerIndex, -1, "source-derived validation here-document must exist");
    const terminatorIndex = lines.findIndex((line, index) => index > openerIndex && line.trim() === "NODE");
    assert.notEqual(terminatorIndex, -1, "source-derived validation here-document must close");
    let runBlockIndex = -1;
    for (let index = 0; index < openerIndex; index++) {
        if (lines[index].trim() === "run: |")
            runBlockIndex = index;
    }
    assert.notEqual(runBlockIndex, -1, "source-derived shell script must belong to a literal run block");
    const firstScriptLine = lines.slice(runBlockIndex + 1).find(line => line.trim().length > 0);
    const runBlockIndent = firstScriptLine.match(/^ */)[0].length;
    assert.equal(lines[terminatorIndex].match(/^ */)[0].length, runBlockIndent, "YAML strips the run-block indentation; the shell here-document terminator must then start at column zero");
    assert.ok(terminatorIndex < lines.findIndex((line, index) => index > terminatorIndex && line.trim() === "fi"));
});
test("generated-output promotions serialize per issue without blocking independent outcomes", () => {
    const workflow = fs.readFileSync(process.env.TRUSTED_SYNC_WORKFLOW_PATH || path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml"), "utf8");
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
        write("test/types/contract.ts", "export interface Contract { value: number; }\n");
        git("init");
        git("config", "core.autocrlf", "false");
        git("config", "user.name", "Generated Output Test");
        git("config", "user.email", "generated-output-test@example.invalid");
        git("add", ".");
        git("commit", "-m", "baseline");
        write("src/requested.js", "export const requested = 1;\n");
        write("src/incidental.js", "export const incidental = 2;\n");
        write("test/types/contract.js", "export {};\n");
        const cleaned = validator.cleanUnrequestedTypeScriptOutputs({
            root,
            outputPaths: ["src/requested.js"]
        });
        assert.deepEqual(cleaned.sort(), ["src/incidental.js", "test/types/contract.js"]);
        assert.equal(fs.readFileSync(path.join(root, "src/requested.js"), "utf8").replace(/\r\n/g, "\n"), "export const requested = 1;\n");
        assert.equal(fs.readFileSync(path.join(root, "src/incidental.js"), "utf8").replace(/\r\n/g, "\n"), "export const incidental = 0;\n");
        assert.equal(fs.existsSync(path.join(root, "test/types/contract.js")), false);
        assert.deepEqual(validator.parseGitStatusPaths(execFileSync("git", ["status", "--porcelain", "-z"], { cwd: root, encoding: "utf8" })), ["src/requested.js"]);
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
test("generated-output promotion uses an automation token so PR checks do not require manual approval", () => {
    const workflowPath = process.env.TRUSTED_SYNC_WORKFLOW_PATH || path.join(process.cwd(), ".github/workflows/sync-generated-outputs.yml");
    const workflow = fs.readFileSync(workflowPath, "utf8");
    const commitStep = workflow.slice(workflow.indexOf("name: Commit generated outputs to the target branch"), workflow.indexOf("name: Reuse or dispatch exact-head CI"));
    assert.ok(commitStep.includes("GH_TOKEN: ${{ secrets.BSME_AUTOMATION_TOKEN }}"));
    assert.ok(!commitStep.includes("secrets.GITHUB_TOKEN"));
    assert.match(commitStep, /repository Actions secret BSME_AUTOMATION_TOKEN/);
    assert.match(workflow, /^  actions: write$/m);
    assert.match(workflow, /types: \[created, edited\]/);
    assert.match(workflow, /contains\(github\.event\.comment\.body/);
    assert.match(workflow, /\.conclusion != "action_required"/);
    assert.match(workflow, /PROMOTED_HEAD_SHA:/);
    assert.match(workflow, /\.event == "pull_request"/);
    assert.match(workflow, /\.event == "workflow_dispatch"/);
    assert.match(workflow, /gh run list[^\n]*\| jq -r --arg sha "\$PROMOTED_HEAD_SHA"/);
    assert.doesNotMatch(workflow, /gh run list[^\n]*--jq --arg/);
    assert.match(workflow, /if \[\[ -z "\$run_id" \]\]; then/);
    assert.match(workflow, /gh workflow run tests\.yml --ref "\$TARGET_BRANCH" -f test_files=/);
    assert.match(workflow, /gh workflow run ui-quality\.yml --ref "\$TARGET_BRANCH"/);
    assert.match(workflow, /gh workflow run browser-performance\.yml --ref "\$TARGET_BRANCH"/);
    assert.match(workflow, /gh run watch "\$run_id" --exit-status/);
    assert.match(workflow, /\$PROMOTED_HEAD_SHA\|success/);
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
        ["npm", "run", "verify:registry"]
    ]);
    const typescript = tasks["typescript-focused"];
    assert.ok(typescript.outputPaths.includes("src/mcq/index.js"));
    assert.ok(typescript.outputPaths.includes("src/topics/index.js"));
    assert.ok(typescript.commands.some(command => command.argv.join(" ") === "npm run gen:registry"));
});
test("source-derived promotion accepts a complete 153-file migration batch but remains bounded at 200", () => {
    const sources = Array.from({ length: 153 }, (_, index) => `src/core/promotion-batch-${index}.ts`);
    const outputs = validator.deriveOutputPaths(sources);
    assert.equal(outputs.length, 153);
    assert.equal(outputs[0], "src/core/promotion-batch-0.js");
    assert.equal(outputs[152], "src/core/promotion-batch-152.js");
    assert.throws(() => validator.deriveOutputPaths([
        ...sources,
        ...Array.from({ length: 48 }, (_, index) => `src/core/promotion-batch-extra-${index}.ts`)
    ]), /between 1 and 200 TypeScript source paths/);
});
test("verify:types separates prebuild contracts from committed-output freshness", () => {
    const scripts = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")).scripts;
    assert.equal(scripts["verify:types:contracts"], "npm run typecheck && node --import ./scripts/ci/alias_loader.mjs --test test/typescript.test.js test/pages-release-manifest.test.js");
    assert.equal(scripts["verify:types"], "npm run verify:types:contracts && npm run verify:generated && npm run verify:imports");
});
test("task profile assertions use trusted main during promotion and candidate files in PR tests", () => {
    const trusted = JSON.stringify({ tasks: { profile: { source: "main" } } });
    const candidate = JSON.stringify({ tasks: { profile: { source: "candidate" } } });
    const readTrusted = () => trusted;
    const readWorkingTree = () => candidate;
    assert.equal(loadTaskProfileSnapshot({ eventName: "issue_comment", readTrusted, readWorkingTree }).profile.source, "main");
    assert.equal(loadTaskProfileSnapshot({ eventName: "pull_request", readTrusted, readWorkingTree }).profile.source, "candidate");
    assert.equal(loadTaskProfileSnapshot({
        eventName: "issue_comment",
        readTrusted: () => { throw new Error("origin/main unavailable"); },
        readWorkingTree
    }).profile.source, "candidate");
});
test("trusted task profiles run contracts before emission and verify registries afterward", () => {
    const tasks = loadTaskProfileSnapshot({
        eventName: process.env.GITHUB_EVENT_NAME,
        readTrusted: () => execFileSync("git", ["show", "origin/main:scripts/agent-workspace/tasks.json"], {
            cwd: process.cwd(),
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"]
        }),
        readWorkingTree: () => fs.readFileSync(path.join(process.cwd(), "scripts/agent-workspace/tasks.json"), "utf8")
    });
    const fullCommands = tasks["full-verification"].commands;
    const focusedCommands = tasks["typescript-focused"].commands;
    const full = fullCommands.map(command => command.id);
    const focused = focusedCommands.map(command => command.id);
    assert.ok(full.indexOf("strict-types") < full.indexOf("build-typescript-runtime"));
    assert.deepEqual(fullCommands.find(command => command.id === "strict-types").argv, ["npm", "run", "verify:types:contracts"]);
    assert.deepEqual(focusedCommands.find(command => command.id === "strict-types").argv, ["npm", "run", "verify:types:contracts"]);
    assert.ok(full.indexOf("build-typescript-runtime") < full.indexOf("generate-registries"));
    assert.ok(full.indexOf("generate-registries") < full.indexOf("verify-registries"));
    assert.ok(full.includes("node-regression-and-static-audits"));
    assert.ok(focused.indexOf("strict-types") < focused.indexOf("build-typescript-runtime"));
    assert.ok(focused.indexOf("build-typescript-runtime") < focused.indexOf("generate-registries"));
    assert.ok(focused.indexOf("generate-registries") < focused.indexOf("verify-registries"));
});
test("full acceptance workflows run only on main/performance pushes or ready pull requests", () => {
    const root = process.cwd();
    const cases = [
        { file: ".github/workflows/tests.yml", expectedPush: ["main"], jobs: ["matrix", "rest", "full"] },
        { file: ".github/workflows/browser-performance.yml", expectedPush: ["main", "perf/browser-*"], jobs: ["browser-baseline"] },
        { file: ".github/workflows/ui-quality.yml", expectedPush: ["main"], jobs: ["ui-quality"] },
        { file: ".github/workflows/spatial-visual.yml", expectedPush: ["main"], jobs: ["rendered-visuals"] },
        { file: ".github/workflows/statement-review-corpus.yml", expectedPush: ["main"], jobs: ["review-corpus"] }
    ];
    for (const item of cases) {
        const workflow = parseYaml(fs.readFileSync(path.join(root, item.file), "utf8"));
        assert.deepEqual(workflow.on.push.branches, item.expectedPush, item.file + " push branches");
        assert.ok(workflow.on.pull_request, item.file + " retains pull_request trigger");
        assert.ok(workflow.on.pull_request.types.includes("ready_for_review"), item.file + " accepts ready_for_review");
        for (const jobName of item.jobs) {
            const condition = String(workflow.jobs[jobName]?.if || "");
            assert.ok(condition.includes("!github.event.pull_request.draft"), item.file + " " + jobName + " draft gate");
        }
    }
});
