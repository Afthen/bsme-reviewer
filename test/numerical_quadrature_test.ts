/**
 * Numerical quadrature regressions: exactness, composite panels, and admissibility.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  integrateUniform,
  quadratureCoefficients,
  QUADRATURE_RULES,
  DEFAULT_QUADRATURE_METHOD,
  commonQuadratureIntervalMultiple,
  uniformQuadratureFormula,
  MAX_PROBLEM_GENERATION_INTERVAL_BLOCKS,
  sampleBoundedQuadratureIntervalCount
} from "@core/physics/numerical_quadrature.js";

const polynomialSamples = (degree, intervalCount, step = 1) =>
  Array.from({ length: intervalCount + 1 }, (_, index) => (index * step) ** degree);

test("all four quadrature rules are registered with their actual panel constraints", () => {
  const registered = Object.keys(QUADRATURE_RULES);
  for (const method of ["simpson_1_3", "trapezoidal", "simpson_3_8", "boole"]) {
    assert.ok(registered.includes(method), "missing required board method " + method);
  }
  assert.equal(DEFAULT_QUADRATURE_METHOD, registered[0]);
  const commonMultiple = commonQuadratureIntervalMultiple();
  assert.ok(Number.isSafeInteger(commonMultiple) && commonMultiple > 0);
  for (const rule of Object.values(QUADRATURE_RULES)) {
    assert.ok(commonMultiple >= rule.minimumIntervals);
    assert.equal(commonMultiple % rule.intervalMultiple, 0);
    assert.equal(commonMultiple % rule.minimumIntervals, 0);
  }
  assert.equal(QUADRATURE_RULES.trapezoidal.intervalMultiple, 1);
  assert.equal(QUADRATURE_RULES.simpson_1_3.intervalMultiple, 2);
  assert.equal(QUADRATURE_RULES.simpson_3_8.intervalMultiple, 3);
  assert.equal(QUADRATURE_RULES.boole.intervalMultiple, 4);
  assert.deepEqual(QUADRATURE_RULES.trapezoidal.panelWeights, [0.5, 0.5]);
  assert.deepEqual(QUADRATURE_RULES.simpson_1_3.panelWeights, [1, 4, 1]);
  assert.deepEqual(QUADRATURE_RULES.simpson_3_8.panelWeights, [1, 3, 3, 1]);
  assert.deepEqual(QUADRATURE_RULES.boole.panelWeights, [7, 32, 12, 32, 7]);
});

test("trapezoidal rule integrates linear functions and composes across panels", () => {
  assert.equal(integrateUniform(polynomialSamples(1, 7), 1, "trapezoidal"), 24.5);
});

test("Simpson's 1/3 rule is exact through cubic order over composite panels", () => {
  assert.equal(integrateUniform(polynomialSamples(3, 8), 1, "simpson_1_3"), 1024);
});

test("Simpson's 3/8 rule is exact through cubic order over composite panels", () => {
  assert.equal(integrateUniform(polynomialSamples(3, 9), 1, "simpson_3_8"), 1640.25);
});

test("composite Boole's rule is exact through fifth order and joins panels", () => {
  const actual = integrateUniform(polynomialSamples(5, 8), 1, "boole");
  assert.ok(Math.abs(actual - 8 ** 6 / 6) < 1e-9);
});

test("quadrature coefficients combine shared panel endpoints", () => {
  const rule = quadratureCoefficients("boole", 8);
  assert.deepEqual(rule.coefficients, [7, 32, 12, 32, 14, 32, 12, 32, 7]);
});


test("rule coefficients are composed from panel descriptors rather than per-method branches", () => {
  assert.deepEqual(quadratureCoefficients("trapezoidal", 3).coefficients, [0.5, 1, 1, 0.5]);
  assert.deepEqual(quadratureCoefficients("simpson_1_3", 4).coefficients, [1, 4, 2, 4, 1]);
  assert.deepEqual(quadratureCoefficients("simpson_3_8", 6).coefficients, [1, 3, 3, 2, 3, 3, 1]);
  assert.deepEqual(quadratureCoefficients("boole", 8).coefficients, [7, 32, 12, 32, 14, 32, 12, 32, 7]);
});

test("quadrature rejects invalid methods, grids, sample values, and interval counts", () => {
  assert.throws(() => quadratureCoefficients("simpson_1_3", 3), RangeError);
  assert.throws(() => quadratureCoefficients("simpson_3_8", 4), RangeError);
  assert.throws(() => quadratureCoefficients("boole", 6), RangeError);
  assert.throws(() => quadratureCoefficients("unknown", 4), RangeError);
  assert.throws(() => integrateUniform([1, 2], 0, "trapezoidal"), RangeError);
  assert.throws(() => integrateUniform([1, Infinity], 1, "trapezoidal"), TypeError);
  assert.throws(() => integrateUniform([1], 1, "trapezoidal"), TypeError);
});


test("authored quadrature formulas use the same registered coefficients as numerical integration", () => {
  assert.equal(
    uniformQuadratureFormula(["P_1", "P_2", "P_3"], "dt", "simpson_1_3", "E_gen"),
    "E_gen = dt / 3 * (P_1 + 4 * P_2 + P_3)"
  );
  assert.equal(
    uniformQuadratureFormula(["P_1", "P_2"], "dt", "trapezoidal", "E_gen"),
    "E_gen = dt * (0.5 * P_1 + 0.5 * P_2)"
  );
  assert.throws(() => uniformQuadratureFormula(["bad-name", "P_2"], "dt", "trapezoidal", "E"), TypeError);
});

test("sampled quadrature interval counts have a deterministic complexity ceiling", () => {
  const commonMultiple = commonQuadratureIntervalMultiple();
  assert.equal(MAX_PROBLEM_GENERATION_INTERVAL_BLOCKS, 2);
  assert.equal(sampleBoundedQuadratureIntervalCount(() => 0), commonMultiple);
  assert.equal(sampleBoundedQuadratureIntervalCount(() => 0.5), commonMultiple * 2);
  assert.equal(sampleBoundedQuadratureIntervalCount(() => 0.999999999), commonMultiple * 2);
  for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, -0.01, 1]) {
    assert.throws(
      () => sampleBoundedQuadratureIntervalCount(() => invalid),
      RangeError
    );
  }
  assert.throws(
    () => sampleBoundedQuadratureIntervalCount(null as unknown as () => number),
    TypeError
  );
});
