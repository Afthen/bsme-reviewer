import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createCheckedValidatorRng,
  createValidatorCase,
  createValidatorRng,
  deriveValidatorSeed,
  normalizeValidatorSeed,
  projectValidatorInputs
} from "./validator_rng.js";

describe("explicit validator RNG contract", () => {
  it("derives stable seeds from root, topic identity, mode, and sample index", () => {
    const input = { rootSeed: 20261210, topicId: "hvac_cooling_tower", systemMode: "SI", sampleIndex: 0 };
    assert.equal(deriveValidatorSeed(input), deriveValidatorSeed({ ...input }));
    assert.notEqual(
      deriveValidatorSeed(input),
      deriveValidatorSeed({ ...input, topicId: "hvac_dryers" })
    );
    assert.notEqual(
      deriveValidatorSeed(input),
      deriveValidatorSeed({ ...input, systemMode: "US" })
    );
    assert.notEqual(
      deriveValidatorSeed(input),
      deriveValidatorSeed({ ...input, sampleIndex: 1 })
    );
  });

  it("produces identical streams for the same seed and independent streams for different seeds", () => {
    const a = createValidatorRng(42);
    const b = createValidatorRng(42);
    const c = createValidatorRng(43);
    assert.deepEqual(Array.from({ length: 8 }, a), Array.from({ length: 8 }, b));
    assert.notDeepEqual(Array.from({ length: 8 }, createValidatorRng(42)), Array.from({ length: 8 }, c));
  });

  it("rejects missing and out-of-range injected RNG draws with case context", () => {
    assert.throws(() => createCheckedValidatorRng(null), /RNG must be a function/);
    for (const value of [NaN, Infinity, -0.1, 1, 2, "0.5"]) {
      const rng = createCheckedValidatorRng(() => value, "topicId=test, mode=SI");
      assert.throws(() => rng(), /topicId=test, mode=SI.*RNG must return/);
    }
    assert.equal(createCheckedValidatorRng(() => 0.25)(), 0.25);
  });

  it("does not mutate ambient Math.random", () => {
    const original = Math.random;
    const sample = createValidatorCase({
      rootSeed: 1, topicId: "sample-topic", systemMode: "SI", sampleIndex: 0
    });
    for (let i = 0; i < 20; i++) sample.rng();
    assert.equal(Math.random, original);
  });

  it("validates seed and case identity", () => {
    assert.throws(() => normalizeValidatorSeed(-1), /unsigned 32-bit/);
    assert.throws(() => normalizeValidatorSeed(1.5), /unsigned 32-bit/);
    assert.throws(() => deriveValidatorSeed({
      rootSeed: 1, topicId: "", systemMode: "SI", sampleIndex: 0
    }), /topicId/);
    assert.throws(() => deriveValidatorSeed({
      rootSeed: 1, topicId: "x", systemMode: "MIXED", sampleIndex: 0
    }), /SI or US/);
    assert.throws(() => deriveValidatorSeed({
      rootSeed: 1, topicId: "x", systemMode: "SI", sampleIndex: -1
    }), /sampleIndex/);
  });

  it("projects physical values and unit frames in stable key order", () => {
    const first = projectValidatorInputs({
      sys: "SI", z: 3, a: 1, _u: { z: "m", a: "kg" }, _names: { a: "A" }
    });
    const second = projectValidatorInputs({
      _names: { a: "A" }, _u: { a: "kg", z: "m" }, a: 1, z: 3, sys: "SI"
    });
    assert.deepEqual(first, second);
    assert.deepEqual(first, {
      sys: "SI", values: { a: 1, z: 3 }, units: { a: "kg", z: "m" }
    });
  });
});
