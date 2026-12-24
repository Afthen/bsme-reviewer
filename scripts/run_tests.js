/**
 * scripts/run_tests.js
 * Cross-platform test runner for Windows, macOS, Linux, and GitHub Codespaces.
 * Verifies generated registries, executes the test suite with quiet_reporter,
 * and provides true real-time streaming tee to terminal and tmp/test_out.txt.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { selectTestFiles } from "./test_file_selection.js";
import { discoverTestFiles, validateHelperImports, validateTestInventory } from "./test_inventory.js";

const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, "tmp");
const OUT_FILE = path.join(TMP_DIR, "test_out.txt");

fs.mkdirSync(TMP_DIR, { recursive: true });

// 1. Verify generated registries without mutating committed source files.
const genReg = path.join(ROOT, "scripts", "gen_registry.js");
if (fs.existsSync(genReg)) {
  execFileSync(process.execPath, [genReg, "--check"], { cwd: ROOT, stdio: "inherit" });
}

// 2. Build test file suite
const helperTestFiles = {
  "test/ci_verification_plan_test.js": "test/run_test.js",
  "test/carousel_tooltip_view_test.js": "test/run_test.js",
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
const reporterPath = "./scripts/quiet_reporter.js";
const TEST_CONCURRENCY = 1;
const testArgs = [
  "--test",
  // Node isolates test files in separate child processes. Bound worker fan-out
  // so broad PR diffs cannot exhaust CI memory while independent suites still run
  // concurrently; the value is deliberately centralized for every test profile.
  `--test-concurrency=${TEST_CONCURRENCY}`,
  `--test-reporter=${reporterPath}`,
  ...testFiles,
  ...extraArgs
];

const logStream = fs.createWriteStream(OUT_FILE, { flags: "w", encoding: "utf8" });

const child = spawn(process.execPath, testArgs, {
  cwd: ROOT,
  env: process.env,
  stdio: ["inherit", "pipe", "pipe"]
});

child.stdout.on("data", chunk => {
  process.stdout.write(chunk);
  logStream.write(chunk);
});

child.stderr.on("data", chunk => {
  process.stderr.write(chunk);
  logStream.write(chunk);
});

child.on("close", code => {
  logStream.end(() => {
    process.exit(code ?? 0);
  });
});
