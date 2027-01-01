import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// Budgets measured on this machine class; tolerance of 1.2x absorbs runner noise.
const BUDGETS = {
  startup_topic_load_ms: 2000,
  generation_p95_ms: 40,
  derivation_p95_ms: 5
} as const;
const TOLERANCE = 1.2;
const RUNS = 3;

const env = { ...process.env, BENCH_WARMUP: "2", BENCH_ITERATIONS: "3", BENCH_TOPIC_COUNT: "1000" };

interface Report {
  startup_topic_load_ms: number;
  generation: { p95_ms: number };
  derivation: { p95_ms: number };
}

const reports: Report[] = [];
for (let run = 0; run < RUNS; run++) {
  const output = execFileSync(
    process.execPath,
    ["--import", "./scripts/ci/alias_loader.mjs", "./scripts/benchmarks/benchmark_generation.js"],
    { cwd: ROOT, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 }
  );
  reports.push(JSON.parse(output) as Report);
}

// Use the best (lowest) result across runs to absorb transient noise.
const bestStartup = Math.min(...reports.map((r) => r.startup_topic_load_ms));
const bestGenP95 = Math.min(...reports.map((r) => r.generation.p95_ms));
const bestDerP95 = Math.min(...reports.map((r) => r.derivation.p95_ms));

process.stdout.write(JSON.stringify({
  metadata: {
    node: process.version,
    platform: process.platform + "/" + process.arch,
    cpuCount: os.availableParallelism?.() || os.cpus().length,
    runs: RUNS,
    tolerance: TOLERANCE
  },
  best: { startup_topic_load_ms: bestStartup, generation_p95_ms: bestGenP95, derivation_p95_ms: bestDerP95 }
}, null, 2) + "\n");

const failures: string[] = [];
if (bestStartup > BUDGETS.startup_topic_load_ms * TOLERANCE) {
  failures.push(`startup_topic_load_ms ${bestStartup} > ${BUDGETS.startup_topic_load_ms * TOLERANCE}`);
}
if (bestGenP95 > BUDGETS.generation_p95_ms * TOLERANCE) {
  failures.push(`generation.p95_ms ${bestGenP95} > ${BUDGETS.generation_p95_ms * TOLERANCE}`);
}
if (bestDerP95 > BUDGETS.derivation_p95_ms * TOLERANCE) {
  failures.push(`derivation.p95_ms ${bestDerP95} > ${BUDGETS.derivation_p95_ms * TOLERANCE}`);
}

if (failures.length > 0) {
  process.stderr.write("Performance budget exceeded:\n");
  for (const failure of failures) process.stderr.write(`- ${failure}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Performance budgets OK.\n");
}