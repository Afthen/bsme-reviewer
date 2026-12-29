/**
 * test/derivation_matrix_test.js
 * Deterministic derivation matrix across two layers (parallelized across CPU cores):
 * 1. Pairwise step matrix: every topic x system x relation x solvable target under
 *    2-wise unit coverage (deduplicating identical deterministic seed states).
 * 2. Seeded problem-generator matrix: every topic x mode (SI/US/MIXED) x seed x mastery.
 * All failures are collected and reported grouped by layer; nothing stops at the first one.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import { Worker } from "node:worker_threads";
import { TOPIC_MANIFEST, loadTopics } from "../src/topics/index.js";
import { DIMENSION_TOKEN_PALETTES } from "../src/core/physics/unit_sampler.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { buildAtomicMatrixWorkItems, runAtomicMatrixForWorkItems } from "./matrix_worker.js";
import { estimateMatrixWorkItemWeight, partitionMatrixWorkItems, selectMatrixTopics } from "../scripts/ci/test_matrix_sharding.js";
function runWorker(workItems) {
    return new Promise((resolve, reject) => {
        const w = new Worker(new URL("./matrix_worker.js", import.meta.url), {
            workerData: { workItems, atomic: true }
        });
        w.once("message", resolve);
        w.once("error", reject);
        w.once("exit", code => {
            if (code !== 0)
                reject(new Error(`Matrix worker exited with code ${code}`));
        });
    });
}
test("specialized capacity and legacy area units stay picker-only until topic-specific sampling rules exist", () => {
    const has = (system, dimension, unit) => (DIMENSION_TOKEN_PALETTES[system]?.[dimension] || []).some(entry => entry.unit === unit);
    assert.equal(has("SI", DIMENSIONS.AREA, "ha"), false);
    assert.equal(has("US", DIMENSIONS.AREA, "acre"), false);
    assert.equal(has("US", DIMENSIONS.LENGTH, "mi"), false);
    assert.equal(has("US", DIMENSIONS.LENGTH, "nmi"), false);
    assert.equal(has("US", DIMENSIONS.LENGTH, "ftUS"), false);
    assert.equal(has("US", DIMENSIONS.VOLUME, "gal"), false);
    assert.equal(has("US", DIMENSIONS.VOLUME, "bbl"), false);
    assert.equal(has("US", DIMENSIONS.VOLUME, "imp_gal"), false);
    // Existing generic engineering sampler forms remain available.
    assert.equal(has("US", DIMENSIONS.VOLUME, "qt"), true);
    assert.equal(has("US", DIMENSIONS.VOLUME, "ft^3"), true);
});
test("Derivation matrix: pairwise step coverage and seeded problem-generator invariants", async () => {
    const filter = process.env.MATRIX_TOPIC?.trim();
    const shardIndex = process.env.MATRIX_SHARD_INDEX;
    const shardTotal = process.env.MATRIX_SHARD_TOTAL;
    const topicIds = selectMatrixTopics(TOPIC_MANIFEST.map(m => m.id), { topicFilter: filter });
    const topics = await loadTopics(topicIds);
    const topicsById = new Map(topics.map(topic => [topic.id, topic]));
    const workItems = await buildAtomicMatrixWorkItems(topicIds);
    assert.ok(workItems.length > 0, "atomic matrix inventory must not be empty");
    assert.ok(workItems.filter(item => item.layer === "steps").every(item => Number.isInteger(item.seed) && Number.isInteger(item.stepIndex) && typeof item.targetVar === "string"), "every atomic step item must identify its seed, step index, and target");
    const atomicKeys = workItems.map(item => `${item.topicId}|${item.layer}|${item.system || item.mode}|${item.seed ?? "-"}|${item.stepIndex ?? "-"}`);
    assert.equal(new Set(atomicKeys).size, workItems.length, "atomic matrix work items must be unique");
    const weightOf = item => item.layer === "setup-failure"
        ? 1
        : estimateMatrixWorkItemWeight(topicsById.get(item.topicId), item);
    const weights = workItems.map(weightOf);
    if ((shardIndex === undefined) !== (shardTotal === undefined)) {
        throw new Error("MATRIX_SHARD_INDEX and MATRIX_SHARD_TOTAL must be provided together.");
    }
    const externalShardIndex = shardIndex === undefined ? 0 : Number(shardIndex);
    const externalShardTotal = shardTotal === undefined ? 1 : Number(shardTotal);
    if (!Number.isInteger(externalShardTotal) || externalShardTotal < 1 ||
        !Number.isInteger(externalShardIndex) || externalShardIndex < 0 ||
        externalShardIndex >= externalShardTotal) {
        throw new Error("MATRIX_SHARD_INDEX must be within a positive MATRIX_SHARD_TOTAL.");
    }
    const selectedWorkItems = shardIndex === undefined
        ? workItems
        : partitionMatrixWorkItems(workItems, weights, externalShardTotal).partitions[externalShardIndex];
    if (!selectedWorkItems?.length) {
        throw new RangeError(`Matrix shard ${externalShardIndex}/${externalShardTotal} contains no work items.`);
    }
    const selectedWeights = selectedWorkItems.map(weightOf);
    const workerCount = Math.min(selectedWorkItems.length, Math.max(1, os.availableParallelism?.() ?? os.cpus().length));
    let results;
    if (workerCount <= 1) {
        results = [await runAtomicMatrixForWorkItems(selectedWorkItems)];
    }
    else {
        const buckets = partitionMatrixWorkItems(selectedWorkItems, selectedWeights, workerCount).partitions;
        results = await Promise.all(buckets.map(runWorker));
    }
    const failures = [];
    let cases = 0;
    let skipped = 0;
    for (const r of results) {
        failures.push(...r.failures);
        cases += r.cases;
        skipped += r.skipped;
    }
    if (skipped > 0)
        console.log(`[matrix] skipped ${skipped} unit levels outside the sig-fig display range`);
    if (process.env.BSME_TEST_TIMINGS === "1") {
        const shardLabel = shardIndex !== undefined ? `shard ${shardIndex}/${shardTotal}` : filter ? `topic ${filter}` : "full";
        console.log(`[matrix] ${shardLabel}: ${workItems.length} work items across ${new Set(workItems.map(item => item.topicId)).size} topics, ${cases} cases, ${skipped} skipped unit levels`);
    }
    if (failures.length > 0) {
        const groups = new Map();
        for (const f of failures) {
            const k = `${f.layer} | ${f.where.split(" {")[0]}`;
            if (!groups.has(k))
                groups.set(k, { n: 0, example: f });
            groups.get(k).n++;
        }
        const byLayer = {};
        for (const f of failures)
            byLayer[f.layer] = (byLayer[f.layer] || 0) + 1;
        console.log(`\n[matrix] ${cases} cases, ${failures.length} failures`);
        console.log("[matrix] failures by layer:", byLayer);
        const count = (keyFn) => {
            const m = new Map();
            for (const f of failures)
                for (const k of [].concat(keyFn(f) ?? []))
                    m.set(k, (m.get(k) || 0) + 1);
            return [...m].sort((a, b) => b[1] - a[1]);
        };
        console.log("[matrix] by topic:", count(f => f.topic));
        console.log("[matrix] by tag:", count(f => f.tags));
        console.log("[matrix] failures with all tokens in canonical units:", failures.filter(f => f.changed === 0).length);
        const minimal = new Map();
        for (const f of failures) {
            if (f.layer !== "derivation-numeric")
                continue;
            const k = f.where.split(" {")[0];
            if (!minimal.has(k) || f.changed < minimal.get(k).changed)
                minimal.set(k, f);
        }
        const mins = [...minimal.values()].sort((a, b) => a.changed - b.changed);
        console.log(`[matrix] distinct failing (relation,target): ${mins.length}`);
        for (const f of mins.slice(0, 10)) {
            console.log(`[matrix] MIN changed=${f.changed} ${f.where} | ROW: ${(f.row || "").slice(0, 160)}`);
        }
        for (const [k, g] of groups) {
            const ex = g.example.where;
            const brace = ex.indexOf(" {");
            console.log(`  ${k} x${g.n} | ${brace >= 0 ? ex.slice(brace + 1) : ""} | ${g.example.msg}`);
        }
    }
    assert.equal(failures.length, 0, `${failures.length} matrix failures (see summary above)`);
});
