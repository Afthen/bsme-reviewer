/**
 * Numerical quadrature regressions: exactness, composite panels, and admissibility.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  integrateUniform,
  quadratureCoefficients,
  QUADRATURE_RULES
} from "../src/core/numerical_quadrature.js";

const polynomialSamples = (degree, intervalCount, step = 1) =>
  Array.from({ length: intervalCount + 1 }, (_, index) => (index * step) ** degree);

test("all four quadrature rules are registered with their actual panel constraints", () => {
  assert.deepEqual(Object.keys(QUADRATURE_RULES), [
    "trapezoidal", "simpson_1_3", "simpson_3_8", "boole"
  ]);
  assert.equal(QUADRATURE_RULES.trapezoidal.intervalMultiple, 1);
  assert.equal(QUADRATURE_RULES.simpson_1_3.intervalMultiple, 2);
  assert.equal(QUADRATURE_RULES.simpson_3_8.intervalMultiple, 3);
  assert.equal(QUADRATURE_RULES.boole.intervalMultiple, 4);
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

test("quadrature rejects invalid methods, grids, sample values, and interval counts", () => {
  assert.throws(() => quadratureCoefficients("simpson_1_3", 3), RangeError);
  assert.throws(() => quadratureCoefficients("simpson_3_8", 4), RangeError);
  assert.throws(() => quadratureCoefficients("boole", 6), RangeError);
  assert.throws(() => quadratureCoefficients("unknown", 4), RangeError);
  assert.throws(() => integrateUniform([1, 2], 0, "trapezoidal"), RangeError);
  assert.throws(() => integrateUniform([1, Infinity], 1, "trapezoidal"), TypeError);
  assert.throws(() => integrateUniform([1], 1, "trapezoidal"), TypeError);
});
