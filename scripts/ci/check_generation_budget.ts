import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const BUDGETS = {
  startup_topic_load_ms: 2000,
  generation_p95_ms: 40,
  derivation_p95_ms: 5
};

const output = execFileSync(
  process.execPath,
  ["--import", "./scripts/ci/alias_loader.mjs", "./scripts/benchmarks/benchmark_generation.js"],
  {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, BENCH_WARMUP: "2", BENCH_ITERATIONS: "3", BENCH_TOPIC_COUNT: "1000" },
    maxBuffer: 64 * 1024 * 1024
  }
);
const report = JSON.parse(output) as {
  startup_topic_load_ms: number;
  generation: { p95_ms: number };
  derivation: { p95_ms: number };
};

const failures: string[] = [];
if (report.startup_topic_load_ms > BUDGETS.startup_topic_load_ms) {
  failures.push(`startup_topic_load_ms ${report.startup_topic_load_ms} > ${BUDGETS.startup_topic_load_ms}`);
}
if (report.generation.p95_ms > BUDGETS.generation_p95_ms) {
  failures.push(`generation.p95_ms ${report.generation.p95_ms} > ${BUDGETS.generation_p95_ms}`);
}
if (report.derivation.p95_ms > BUDGETS.derivation_p95_ms) {
  failures.push(`derivation.p95_ms ${report.derivation.p95_ms} > ${BUDGETS.derivation_p95_ms}`);
}

if (failures.length > 0) {
  process.stderr.write("Performance budget exceeded:\n");
  for (const failure of failures) process.stderr.write(`- ${failure}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Performance budgets OK.\n");
}