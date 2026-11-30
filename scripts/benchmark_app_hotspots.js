/**
 * Reproducible baseline for application hot paths not covered by the
 * generation/derivation benchmark.
 *
 * Usage: npm run bench:app
 *
 * Uses synthetic mastery data in Node's in-memory storage fallback. It never
 * touches browser localStorage or a user's saved progress.
 */
import os from "node:os";
import { performance } from "node:perf_hooks";
import { MCQ_MANIFEST, loadMcqSets } from "../src/mcq/index.js";
import { selectBatch, getSetStats, getSetMastery, getSetsReviewSummary } from "../src/mcq/engine.js";
import {
  writeMcqMasteryStore, writeMcqMasteryReplicas,
  flattenMcqReplicas, appendMcqMasteryAttempt
} from "../src/mastery/storage.js";
import { TOPIC_MANIFEST, loadAllTopics } from "../src/topics/index.js";
import {
  buildTopicMasteryTree, summarizeTopicMasteryTree, sortTopicMasteryTree
} from "../src/ui/topic_mastery_tree.js";

const WARMUP = Math.max(0, Number(process.env.BENCH_WARMUP || 1));
const ITERATIONS = Math.max(1, Number(process.env.BENCH_ITERATIONS || 3));
const EVENTS_PER_QUESTION = Math.max(1, Number(process.env.BENCH_EVENTS_PER_QUESTION || 6));

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] || 0;
}
function summarize(values) {
  return {
    samples: values.length,
    median_ms: Number(percentile(values, 0.5).toFixed(3)),
    p95_ms: Number(percentile(values, 0.95).toFixed(3)),
    min_ms: Number(Math.min(...values).toFixed(3)),
    max_ms: Number(Math.max(...values).toFixed(3))
  };
}
function timed(fn) {
  const start = performance.now();
  const value = fn();
  return { value, elapsed: performance.now() - start };
}
async function timedAsync(fn) {
  const start = performance.now();
  const value = await fn();
  return { value, elapsed: performance.now() - start };
}
function sample(fn, warmup = WARMUP, iterations = ITERATIONS) {
  const values = [];
  for (let i = 0; i < warmup + iterations; i++) {
    const result = timed(fn);
    if (i >= warmup) values.push(result.elapsed);
  }
  return summarize(values);
}
function allQuestions(sets) {
  return sets.flatMap(set => (set.questions || []).map(question => ({
    setId: set.id, questionId: question.id
  })));
}
function makeFlatStore(sets) {
  const store = {};
  for (const set of sets) {
    for (const question of set.questions || []) {
      store[`${set.id}::${question.id}`] = {
        attempts: [true, false, true, false, true, true, false, true],
        seen: 12
      };
    }
  }
  return store;
}
function makeReplicas(questions, eventCount) {
  const deviceId = "benchmark-device";
  const records = {};
  for (const question of questions) {
    const key = `${question.setId}::${question.questionId}`;
    records[key] = {
      seenBase: 4,
      events: Array.from({ length: eventCount }, (_, index) => ({
        id: `${deviceId}:${key}:${index + 1}`,
        deviceId,
        revision: index + 1,
        causal: index > 0 ? { [deviceId]: index } : {},
        success: index % 2 === 0,
        timestamp: index + 1
      }))
    };
  }
  return { [deviceId]: { revision: eventCount, questions: records } };
}

const start = performance.now();
const loadedMcq = await timedAsync(() =>
  loadMcqSets(MCQ_MANIFEST.map(entry => entry.id))
);
const sets = loadedMcq.value;
const questions = allQuestions(sets);
writeMcqMasteryStore(makeFlatStore(sets));

const selectBatchTiming = sample(() => selectBatch(sets, 25));
const setStatsAndMasteryTiming = sample(() => {
  let seen = 0;
  let mastery = 0;
  for (const set of sets) {
    seen += getSetStats(set).seen;
    mastery += getSetMastery(set);
  }
  return { seen, mastery };
}, 0, 3);
const setSummarySnapshotTiming = sample(() => getSetsReviewSummary(sets));

const replicas = makeReplicas(questions, EVENTS_PER_QUESTION);
const flattenTiming = sample(() => flattenMcqReplicas(replicas), 0, ITERATIONS);
const appendSamples = [];
for (let i = 0; i < ITERATIONS; i++) {
  writeMcqMasteryReplicas(replicas);
  const first = questions[0];
  const result = timed(() => {
    if (first) appendMcqMasteryAttempt(first.setId, first.questionId, true);
  });
  appendSamples.push(result.elapsed);
}
const appendTiming = summarize(appendSamples);

const loadedTopics = await timedAsync(() => loadAllTopics());
const topics = loadedTopics.value;
const equationCount = topics.reduce(
  (sum, topic) => sum + (topic.equations?.length || 0), 0
);
const treeTiming = sample(() => {
  const tree = buildTopicMasteryTree(TOPIC_MANIFEST, topics);
  const summaries = summarizeTopicMasteryTree(tree, () => 0.5);
  sortTopicMasteryTree(tree, summaries);
  return tree;
});

const report = {
  benchmark: "bsme-app-hotspots-v1",
  node: process.version,
  platform: `${process.platform}/${process.arch}`,
  cpu_count: os.availableParallelism?.() || os.cpus().length,
  warmup_iterations: WARMUP,
  measured_iterations: ITERATIONS,
  mcq: {
    set_count: sets.length,
    question_count: questions.length,
    synthetic_attempts_per_question: 8,
    load_all_sets_ms: Number(loadedMcq.elapsed.toFixed(3)),
    select_batch_25: selectBatchTiming,
    all_set_stats_and_mastery_wrappers: setStatsAndMasteryTiming,
    all_set_summary_snapshot: setSummarySnapshotTiming,
    replica_events_per_question: EVENTS_PER_QUESTION,
    flatten_all_replicas: flattenTiming,
    append_one_attempt_and_rebuild_projection: appendTiming
  },
  topic_mastery: {
    topic_count: topics.length,
    equation_count: equationCount,
    load_all_topics_ms: Number(loadedTopics.elapsed.toFixed(3)),
    build_summarize_sort_tree: treeTiming
  },
  total_elapsed_ms: Number((performance.now() - start).toFixed(3))
};
process.stdout.write(JSON.stringify(report, null, 2) + "\n");
