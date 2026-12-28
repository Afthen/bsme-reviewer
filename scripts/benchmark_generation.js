/**
 * Reproducible CPU-side baseline for problem generation and derivation.
 * Usage: npm run bench:baseline
 */
import os from "node:os";
import { performance } from "node:perf_hooks";
import { TOPIC_MANIFEST, loadTopics } from "../src/topics/index.js";
import { generateProblem } from "../src/core/problem_gen.js";
import { buildAlignedDerivation } from "../src/core/derivation.js";

const WARMUP = Number(process.env.BENCH_WARMUP || 3);
const ITERATIONS = Number(process.env.BENCH_ITERATIONS || 20);
const TOPIC_COUNT = Number(process.env.BENCH_TOPIC_COUNT || 8);

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seeded(seed, fn) {
  const original = Math.random;
  Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = original; }
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] || 0;
}

function summarize(samples) {
  return {
    samples: samples.length,
    median_ms: Number(percentile(samples, 0.5).toFixed(3)),
    p95_ms: Number(percentile(samples, 0.95).toFixed(3)),
    min_ms: Number(Math.min(...samples).toFixed(3)),
    max_ms: Number(Math.max(...samples).toFixed(3))
  };
}

function timed(fn) {
  const start = performance.now();
  const value = fn();
  return { value, elapsed: performance.now() - start };
}

const startupStart = performance.now();
const topics = await loadTopics(TOPIC_MANIFEST.slice(0, TOPIC_COUNT).map(topic => topic.id));
const startupElapsed = performance.now() - startupStart;
if (!topics.length) throw new Error("No benchmark topics loaded");

const generation = [];
const generationByTopic = new Map();
const derivation = [];
let generatedProblems = 0;
let derivedSteps = 0;

for (let i = 0; i < WARMUP + ITERATIONS; i++) {
  for (let topicIndex = 0; topicIndex < topics.length; topicIndex++) {
    const topic = topics[topicIndex];
    const seed = 0xB5 + i * 97 + topicIndex;
    const generated = timed(() => seeded(seed, () => generateProblem(topic, () => 0)));
    if (i >= WARMUP) {
      generation.push(generated.elapsed);
      const samples = generationByTopic.get(topic.id) || [];
      samples.push({ iteration: i, seed, elapsed_ms: Number(generated.elapsed.toFixed(3)) });
      generationByTopic.set(topic.id, samples);
    }
    generatedProblems++;

    const steps = (generated.value.solution || []).filter(step => !step.isFaded).slice(0, 5);
    for (const step of steps) {
      const derived = timed(() => buildAlignedDerivation(
        step,
        generated.value.system,
        generated.value.allSteps || generated.value.solution || [],
        generated.value.varsDb,
        generated.value.solverRelations || [],
        new Set(),
        generated.value.givens || []
      ));
      if (i >= WARMUP) derivation.push(derived.elapsed);
      derivedSteps++;
    }
  }
}

const report = {
  benchmark: "bsme-generation-derivation-v1",
  node: process.version,
  platform: process.platform + "/" + process.arch,
  cpu_count: os.availableParallelism?.() || os.cpus().length,
  warmup_per_topic: WARMUP,
  measured_iterations_per_topic: ITERATIONS,
  topic_ids: topics.map(topic => topic.id),
  startup_topic_load_ms: Number(startupElapsed.toFixed(3)),
  generated_problems_including_warmup: generatedProblems,
  derived_steps_including_warmup: derivedSteps,
  generation: summarize(generation),
  per_topic_generation: [...generationByTopic.entries()].map(([topicId, samples]) => ({
    topic_id: topicId,
    ...summarize(samples.map(sample => sample.elapsed_ms)),
    slowest_sample: samples.reduce((slowest, sample) => sample.elapsed_ms > slowest.elapsed_ms ? sample : slowest, samples[0])
  })).sort((a, b) => b.max_ms - a.max_ms),
  derivation: summarize(derivation)
};

process.stdout.write(JSON.stringify(report, null, 2) + "\n");
