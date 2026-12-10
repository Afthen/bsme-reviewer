import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadAllTopics } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";
import { createValidatorRng, deriveValidatorSeed } from "../scripts/validator_rng.js";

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
  assert.ok(first.samples.every(sample => Number.isSafeInteger(sample.seed) && Object.keys(sample.state).length > 0));
});

test("different root seeds produce different stochastic system samples", () => {
  const first = validateTopic(dryer, { rootSeed: 101, samplesPerSystem: 2 });
  const second = validateTopic(dryer, { rootSeed: 202, samplesPerSystem: 2 });
  assert.notDeepEqual(first.samples, second.samples);
});

test("stochastic topic factories consume the injected RNG rather than global randomness", () => {
  const fixtures = [
    dryer,
    topics.find(topic => /Cooling Tower/i.test(topic.title)),
    topics.find(topic => /Spur Gears/i.test(topic.title)),
    topics.find(topic => /Variable Loads/i.test(topic.title))
  ];
  assert.ok(fixtures.every(Boolean), "all stochastic integration fixtures must exist");
  const originalRandom = Math.random;
  for (const topic of fixtures) {
    for (const system of ["SI", "US"]) {
      const left = topic.createSystem({
        sys: system,
        rng: createValidatorRng(73, topic.id, system, 2)
      });
      const right = topic.createSystem({
        sys: system,
        rng: createValidatorRng(73, topic.id, system, 2)
      });
      assert.deepEqual(left, right, `${topic.id}/${system} must replay exactly`);
    }
  }
  assert.strictEqual(Math.random, originalRandom, "factory injection must not mutate global Math.random");
});

test("stochastic topic modules have no direct global Math.random calls", async () => {
  const files = [
    "../src/topics/hvac/dryers/system.js",
    "../src/topics/hvac/cooling_tower/system.js",
    "../src/topics/machine_design/spur_gears/system.js",
    "../src/topics/machine_design/bevel_gears/system.js",
    "../src/topics/machine_design/helical_gears/system.js",
    "../src/topics/hvac/air_handling/pure_outside_air/system.js",
    "../src/topics/hvac/air_handling/outside_air_with_return/system.js",
    "../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/system.js",
    "../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/system.js",
    "../src/topics/powerplant_design/internal_combustion_engines/diesel_engine/system.js",
    "../src/topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/system.js",
    "../src/topics/powerplant_design/plant_operation/energy_balance/system.js",
    "../src/topics/powerplant_design/plant_operation/variable_loads/system.js",
    "../src/topics/powerplant_design/plant_operation/variable_loads/index.js",
    "../src/topics/powerplant_design/renewable_power_plants/wind_powerplant/index.js",
    "../src/topics/powerplant_design/renewable_power_plants/solar_photovoltaic/index.js"
  ];
  for (const path of files) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /Math\\.random\\s*\\(\\s*\\)/, `${path} must consume injected rng`);
  }
});

test("seeded RNG streams are deterministic and bounded", () => {
  const a = createValidatorRng(5, dryer.id, "SI", 0);
  const b = createValidatorRng(5, dryer.id, "SI", 0);
  const valuesA = Array.from({ length: 20 }, () => a());
  const valuesB = Array.from({ length: 20 }, () => b());
  assert.deepEqual(valuesA, valuesB);
  assert.ok(valuesA.every(value => value >= 0 && value < 1));
});
