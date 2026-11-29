/**
 * scripts/run_tests.js
 * Cross-platform test runner for Windows, macOS, Linux, and GitHub Codespaces.
 * Runs prerequisite generators, executes the test suite with quiet_reporter,
 * and provides true real-time streaming tee to terminal and tmp/test_out.txt.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, "tmp");
const OUT_FILE = path.join(TMP_DIR, "test_out.txt");

fs.mkdirSync(TMP_DIR, { recursive: true });

// 1. Run prerequisite cleanup and registry generation
const cleanMcqs = path.join(ROOT, "scripts", "clean_mcqs.js");
const genReg = path.join(ROOT, "scripts", "gen_registry.js");

if (fs.existsSync(cleanMcqs)) {
  execFileSync(process.execPath, [cleanMcqs], { cwd: ROOT, stdio: "inherit" });
}
if (fs.existsSync(genReg)) {
  execFileSync(process.execPath, [genReg], { cwd: ROOT, stdio: "inherit" });
}

// 1b. Enforce architectural file-size budgets before running tests
const godFileGuard = path.join(ROOT, "scripts", "check_god_files.js");
if (fs.existsSync(godFileGuard)) {
  execFileSync(process.execPath, [godFileGuard], { cwd: ROOT, stdio: "inherit" });
}

// 2. Build test file suite
const testFiles = [
  "test/run_test.js",
  "test/sidebar_view_test.js",
  "test/topic_mastery_tree_test.js",
  "test/architecture_invariants_test.js",
  "test/architecture_invariants_test.js",
  "test/mechanical_topics_test.js",
  "test/taxonomy_test.js",
  "test/couplings_test.js",
  "test/run_hygiene_test.js",
  "test/derivation_matrix_test.js",
  "test/rate_parts_test.js",
  "test/shared_token_sum_test.js",
  "test/patch_test.js",
  "test/trace_test.js",
  "test/section_d_test.js",
  "test/sibling_markup_test.js",
  "test/memo_equivalence_test.js",
  "test/unit_catalog_test.js",
  "test/xmb_model_test.js",
  "test/patch_format_test.js",
  "test/prefix_policy_test.js",
  "test/ctx_test.js",
  "test/reporter_test.js"
].filter(f => fs.existsSync(path.join(ROOT, f)));

const extraArgs = process.argv.slice(2);
const reporterPath = "./scripts/quiet_reporter.js";
const testArgs = [
  "--test",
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
