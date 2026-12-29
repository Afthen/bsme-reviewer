/**
 * scripts/ci/run_tests.js
 * Cross-platform test runner for Windows, macOS, Linux, and GitHub Codespaces.
 * Verifies generated registries, executes the test suite with quiet_reporter,
 * and provides true real-time streaming tee to terminal and tmp/test_out.txt.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { selectTestFiles } from "@scripts/ci/test_file_selection.js";
import { discoverTestFiles, validateHelperImports, validateTestInventory } from "@scripts/ci/test_inventory.js";
const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, "tmp");
const ALIAS_LOADER = path.join(ROOT, "scripts", "ci", "alias_loader.mjs");
process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${ALIAS_LOADER}`].filter(Boolean).join(" ");
const OUT_FILE = path.join(TMP_DIR, "test_out.txt");
fs.mkdirSync(TMP_DIR, { recursive: true });
// 1. Verify generated registries without mutating committed source files.
const genReg = path.join(ROOT, "scripts", "build", "gen_registry.js");
if (fs.existsSync(genReg)) {
    execFileSync(process.execPath, [genReg, "--check"], { cwd: ROOT, stdio: "inherit" });
}
// 2. Build test file suite
const helperTestFiles = {
    "test/mcq_test.js": "test/run_test.js",
    "test/topic_mix_test.js": "test/run_test.js",
    "test/spatial_geometry_test.js": "test/run_test.js",
    "test/mesl_algebra_knowledge_test.js": "test/run_test.js",
    "test/mesl_trigonometry_knowledge_test.js": "test/run_test.js",
    "test/mesl_geometry_knowledge_test.js": "test/run_test.js",
    "test/mesl_statistics_knowledge_test.js": "test/run_test.js",
    "test/mesl_differential_calculus_knowledge_test.js": "test/run_test.js",
    "test/mesl_integral_calculus_knowledge_test.js": "test/run_test.js",
    "test/mesl_differential_equations_knowledge_test.js": "test/run_test.js",
    "test/mesl_statics_knowledge_test.js": "test/run_test.js",
    "test/mesl_dynamics_knowledge_test.js": "test/run_test.js",
    "test/mesl_strength_knowledge_test.js": "test/run_test.js",
    "test/mesl_advanced_mathematics_knowledge_test.js": "test/run_test.js",
    "test/curriculum_explorer_view_test.js": "test/run_test.js"
};
const discoveredTestFiles = discoverTestFiles(ROOT);
const availableTestFiles = discoveredTestFiles.filter(file => !Object.hasOwn(helperTestFiles, file));
const inventorySummary = validateTestInventory({
    listedTestFiles: availableTestFiles,
    discoveredTestFiles,
    helperTestFiles
});
validateHelperImports(helperTestFiles, ROOT);
const parseTestFileList = value => value
    ? value.split(/[\s,]+/).filter(Boolean)
    : [];
const requestedTestFiles = parseTestFileList(process.env.BSME_TEST_FILES);
const excludedTestFiles = parseTestFileList(process.env.BSME_EXCLUDE_TEST_FILES);
const testFiles = selectTestFiles(availableTestFiles, {
    requestedTestFiles: requestedTestFiles.length > 0 ? requestedTestFiles : null,
    excludedTestFiles,
    helperTestFiles
});
const extraArgs = process.argv.slice(2);
const reporterPath = "./scripts/ci/quiet_reporter.js";
const TEST_CONCURRENCY = 4;
const logStream = fs.createWriteStream(OUT_FILE, { flags: "w", encoding: "utf8" });
function runTestFile(file) {
    return new Promise(resolve => {
        const startedAt = Date.now();
        let pendingOutput = "";
        let passed = 0;
        let failed = 0;
        let hasSummary = false;
        process.stdout.write(`[test] Running ${file}\n`);
        logStream.write(`[test] Running ${file}\n`);
        const aliasLoader = path.join(ROOT, "scripts", "ci", "alias_loader.mjs");
        const child = spawn(process.execPath, [
            "--import", aliasLoader,
            "--test",
            `--test-reporter=${reporterPath}`,
            file,
            ...extraArgs
        ], {
            cwd: ROOT,
            env: process.env,
            stdio: ["inherit", "pipe", "pipe"]
        });
        function forward(chunk, destination, parseSummary = false) {
            destination.write(chunk);
            logStream.write(chunk);
            if (!parseSummary)
                return;
            pendingOutput += chunk.toString("utf8");
            const lines = pendingOutput.split(/\r?\n/);
            pendingOutput = lines.pop() ?? "";
            for (const line of lines) {
                const match = /^\[test\] (\d+) passed, (\d+) failed \(/.exec(line);
                if (!match)
                    continue;
                passed += Number(match[1]);
                failed += Number(match[2]);
                hasSummary = true;
            }
        }
        child.stdout.on("data", chunk => forward(chunk, process.stdout, true));
        child.stderr.on("data", chunk => forward(chunk, process.stderr));
        child.on("error", error => {
            process.stderr.write(`[test] Failed to start ${file}: ${error.message}\n`);
            logStream.write(`[test] Failed to start ${file}: ${error.message}\n`);
            resolve({ code: 1, passed, failed: failed + 1, elapsedMs: Date.now() - startedAt });
        });
        child.on("close", code => {
            const exitCode = code ?? 1;
            if (exitCode !== 0) {
                if (!hasSummary)
                    failed += 1;
                const message = `[test] ${file} exited with code ${exitCode}\n`;
                process.stderr.write(message);
                logStream.write(message);
            }
            resolve({ code: exitCode, passed, failed, elapsedMs: Date.now() - startedAt });
        });
    });
}
async function runSuite() {
    if (testFiles.length === 0) {
        process.stdout.write("[test] No relevant tests selected.\n");
        logStream.write("[test] No relevant tests selected.\n");
        return 0;
    }
    // The legacy integration suite is the largest single test file. Run it alone
    // so its heap peak cannot overlap with unrelated test workers.
    const orderedFiles = testFiles.includes("test/run_test.js")
        ? ["test/run_test.js", ...testFiles.filter(file => file !== "test/run_test.js")]
        : [...testFiles];
    const startedAt = Date.now();
    let totalPassed = 0;
    let totalFailed = 0;
    let exitCode = 0;
    const failedFiles = [];
    const runAndCollect = async (file) => {
        const result = await runTestFile(file);
        totalPassed += result.passed;
        totalFailed += result.failed;
        if (result.code !== 0) {
            exitCode = result.code;
            failedFiles.push(file);
        }
    };
    if (orderedFiles[0] === "test/run_test.js") {
        await runAndCollect(orderedFiles[0]);
        orderedFiles.shift();
    }
    for (let index = 0; index < orderedFiles.length; index += TEST_CONCURRENCY) {
        const batch = orderedFiles.slice(index, index + TEST_CONCURRENCY);
        await Promise.all(batch.map(runAndCollect));
    }
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);
    const failureSummary = failedFiles.length > 0 ? `; failed files: ${failedFiles.join(", ")}` : "";
    const summary = `[test] ${totalPassed} passed, ${totalFailed} failed (${elapsed}s) across ${testFiles.length} files${failureSummary}\n`;
    process.stdout.write(summary);
    logStream.write(summary);
    return exitCode;
}
runSuite()
    .then(code => logStream.end(() => { process.exitCode = code; }))
    .catch(error => {
    const message = `[test] Runner failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}\n`;
    process.stderr.write(message);
    logStream.write(message);
    logStream.end(() => { process.exitCode = 1; });
});
