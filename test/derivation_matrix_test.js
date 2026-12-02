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
import { runMatrixForWorkItems } from "./matrix_worker.js";
import { selectMatrixWorkShard, selectMatrixTopics } from "../scripts/test_matrix_sharding.js";
import {
  SEEDS, GEN_SEEDS, mulberry32, withSeededRandom,
  unitLevels, coveringRows, collectSteps, levelStats
} from "./matrix_helpers.js";

function runWorker(workItems) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./matrix_worker.js", import.meta.url), {
      workerData: { workItems }
    });
    w.once("message", resolve);
    w.once("error", reject);
    w.once("exit", code => {
      if (code !== 0) reject(new Error(`Matrix worker exited with code ${code}`));
    });
  });
}

function sameSystemState(a, b) {
  if (!a || !b) return false;
  const keysA = Object.keys(a).filter(k => !k.startsWith("_")).sort();
  const keysB = Object.keys(b).filter(k => !k.startsWith("_")).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (k !== keysB[i] || a[k] !== b[k] || a._u?.[k] !== b._u?.[k]) return false;
  }
  return true;
}

async function buildAtomicMatrixWorkItems(topicIds) {
  const skippedBefore = levelStats.skipped;
  const topics = await loadTopics(topicIds);
  const workItems = [];

  for (const topic of topics) {
    for (const system of ["SI", "US"]) {
      let firstSeedState = null;
      for (const seed of SEEDS) {
        let state;
        try {
          state = withSeededRandom(seed, () => topic.createSystem({ sys: system }));
        } catch (error) {
          workItems.push({
            topicId: topic.id, layer: "setup-failure", system, seed,
            message: error.message
          });
          continue;
        }
        if (firstSeedState && sameSystemState(firstSeedState, state)) continue;
        if (!firstSeedState) firstSeedState = state;

        const steps = collectSteps(topic, system, state);
        for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
          const step = steps[stepIndex];
          const rng = mulberry32(seed * 7919 + step.targetVar.length);
          const tokens = [...new Set([...step.nodes, step.targetVar])]
            .filter(key => topic.varsDb[key]);
          const levels = tokens.map(key => unitLevels(
            state._u?.[key] || topic.varsDb[key].unit,
            topic.varsDb[key],
            rng,
            state[key]
          ));
          const rows = coveringRows(levels.map(level => level.length), rng);
          const targetIndex = tokens.indexOf(step.targetVar);
          rows.push(tokens.map((key, index) => {
            const matchingLevel = levels[index].indexOf(levels[targetIndex][0]);
            return matchingLevel >= 0 ? matchingLevel : 0;
          }));
          for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
            workItems.push({
              topicId: topic.id, layer: "steps", system, seed, stepIndex, rowIndex
            });
          }
        }
      }
    }

    for (const mode of ["SI", "US", "MIXED"]) {
      for (const seed of GEN_SEEDS) {
        workItems.push({ topicId: topic.id, layer: "generator", mode, seed });
      }
    }
  }

  return { workItems, skipped: levelStats.skipped - skippedBefore };
}

test("Derivation matrix: pairwise step coverage and seeded problem-generator invariants", async () => {
  const filter = process.env.MATRIX_TOPIC?.trim();
  const shardIndex = process.env.MATRIX_SHARD_INDEX;
  const shardTotal = process.env.MATRIX_SHARD_TOTAL;
  const topicIds = selectMatrixTopics(TOPIC_MANIFEST.map(m => m.id), { topicFilter: filter });
  const { workItems, skipped: planningSkipped } = await buildAtomicMatrixWorkItems(topicIds);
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
  const selectedWorkItems = selectMatrixWorkShard(workItems, externalShardIndex, externalShardTotal);

  const workerCount = Math.min(selectedWorkItems.length, Math.max(1, os.availableParallelism?.() ?? os.cpus().length));
  let results;
  if (workerCount <= 1) {
    results = [await runMatrixForWorkItems(selectedWorkItems)];
  } else {
    const buckets = Array.from({ length: workerCount }, (_, index) =>
      selectedWorkItems.filter((_, position) => position % workerCount === index)
    );
    results = await Promise.all(buckets.map(runWorker));
  }

  const failures = [];
  let cases = 0;
  let skipped = planningSkipped;
  for (const r of results) {
    failures.push(...r.failures);
    cases += r.cases;
    skipped += r.skipped;
  }

  if (skipped > 0) console.log(`[matrix] skipped ${skipped} unit levels outside the sig-fig display range`);
  if (process.env.BSME_TEST_TIMINGS === "1") {
    const shardLabel = shardIndex !== undefined ? `shard ${shardIndex}/${shardTotal}` : filter ? `topic ${filter}` : "full";
    console.log(`[matrix] ${shardLabel}: ${workItems.length} atomic verification items across ${new Set(workItems.map(item => item.topicId)).size} topics; shard ${externalShardIndex}/${externalShardTotal} selected ${selectedWorkItems.length}, ${cases} checks, ${skipped} skipped unit levels`);
  }
  if (failures.length > 0) {
    const groups = new Map();
    for (const f of failures) {
      const k = `${f.layer} | ${f.where.split(" {")[0]}`;
      if (!groups.has(k)) groups.set(k, { n: 0, example: f });
      groups.get(k).n++;
    }
    const byLayer = {};
    for (const f of failures) byLayer[f.layer] = (byLayer[f.layer] || 0) + 1;
    console.log(`\n[matrix] ${cases} cases, ${failures.length} failures`);
    console.log("[matrix] failures by layer:", byLayer);
    const count = (keyFn) => {
      const m = new Map();
      for (const f of failures) for (const k of [].concat(keyFn(f) ?? [])) m.set(k, (m.get(k) || 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1]);
    };
    console.log("[matrix] by topic:", count(f => f.topic));
    console.log("[matrix] by tag:", count(f => f.tags));

    console.log("[matrix] failures with all tokens in canonical units:", failures.filter(f => f.changed === 0).length);
    const minimal = new Map();
    for (const f of failures) {
      if (f.layer !== "derivation-numeric") continue;
      const k = f.where.split(" {")[0];
      if (!minimal.has(k) || f.changed < minimal.get(k).changed) minimal.set(k, f);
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
