import test from "node:test";
import assert from "node:assert/strict";
import { loadAllTopics } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";
import { createValidatorRng, deriveValidatorSeed } from "./validator_rng.js";

const topics = await loadAllTopics();
const dryer = topics.find(topic => topic.id.includes("dryer"));
assert.ok(dryer, "the all-topic registry must include the dryer stochastic fixture");

test("validator seed derivation is stable and separates topic, system, and sample coordinates", () => {
  const seed = deriveValidatorSeed(42, dryer.id, "SI", 0);
  assert.equal(seed, deriveValidatorSeed(42, dryer.id, "SI", 0));
  assert.notEqual(seed, deriveValidatorSeed(42, dryer.id, "US", 0));
  assert.notEqual(seed, deriveValidatorSeed(42, dryer.id, "SI", 1));
  assert.notEqual(seed, deriveValidatorSeed(43, dryer.id, "SI", 0));
});

test("same root seed reproduces every recorded SI and US validator sample without mutating Math.random", () => {
  const originalRandom = Math.random;
  const first = validateTopic(dryer, { rootSeed: 20261210, samplesPerSystem: 2 });
  assert.strictEqual(Math.random, originalRandom, "validator must not replace the global RNG");
  const second = validateTopic(dryer, { rootSeed: 20261210, samplesPerSystem: 2 });
  assert.strictEqual(Math.random, originalRandom, "repeat validation must leave the global RNG untouched");
  assert.deepEqual(first.samples, second.samples);
  assert.equal(first.samples.length, 4);
  assert.deepEqual(first.samples.map(sample => sample.system), ["SI", "SI", "US", "US"]);
  assert.ok(first.samples.every(sample => Number.isSafeInteger(sample.seed) && Object.keys(sample.values).length > 0));
});

test("different root seeds produce different stochastic system samples", () => {
  const first = validateTopic(dryer, { rootSeed: 101, samplesPerSystem: 2 });
  const second = validateTopic(dryer, { rootSeed: 202, samplesPerSystem: 2 });
  assert.notDeepEqual(first.samples, second.samples);
});

test("seeded RNG streams are deterministic and bounded", () => {
  const a = createValidatorRng(5, dryer.id, "SI", 0);
  const b = createValidatorRng(5, dryer.id, "SI", 0);
  const valuesA = Array.from({ length: 20 }, () => a());
  const valuesB = Array.from({ length: 20 }, () => b());
  assert.deepEqual(valuesA, valuesB);
  assert.ok(valuesA.every(value => value >= 0 && value < 1));
});
