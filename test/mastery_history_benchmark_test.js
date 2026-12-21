import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("synthetic mastery history benchmark reports growth without changing evidence semantics", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/benchmark_mastery_history.js"],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        BENCH_HISTORY_SIZES: "25,50",
        BENCH_HISTORY_REPETITIONS: "2"
      },
      timeout: 30000,
      maxBuffer: 2 * 1024 * 1024
    }
  );
  assert.equal(result.status, 0, result.stderr || "benchmark process failed");
  const report = JSON.parse(result.stdout);
  assert.equal(report.benchmark, "synthetic-mastery-history-growth");
  assert.equal(report.synthetic, true);
  assert.equal(report.rows.length, 2);
  assert.deepEqual(report.rows.map(row => row.events_per_ledger), [25, 50]);
  for (const row of report.rows) {
    assert.ok(row.mcq_serialized_bytes > 0);
    assert.ok(row.unit_conversion_serialized_bytes > 0);
    assert.equal(row.mcq_projection.samples, 2);
    assert.equal(row.unit_conversion_projection.samples, 2);
    assert.equal(row.combined_serialization.samples, 2);
    assert.ok(row.mcq_projection.median_ms >= 0);
    assert.ok(row.unit_conversion_projection.median_ms >= 0);
  }
});
