import test from "node:test";
import assert from "node:assert/strict";
import {
  createProportionalityMcq,
  PROPORTIONALITY_TEMPLATES,
  solveProportionality
} from "../src/core/proportionality.js";

test("direct and inverse proportionality produce opposite changes", () => {
  const direct = solveProportionality(PROPORTIONALITY_TEMPLATES.direct(), 10);
  const inverse = solveProportionality(PROPORTIONALITY_TEMPLATES.inverse(), 10);
  assert.equal(direct.dependentMultiplier, 2);
  assert.equal(direct.finalDependentValue, 20);
  assert.equal(inverse.dependentMultiplier, 0.5);
  assert.equal(inverse.finalDependentValue, 5);
});

test("decreases reverse the expected direction for direct and inverse relations", () => {
  const directDecrease = solveProportionality(PROPORTIONALITY_TEMPLATES.direct("x", 0.5), 80);
  const inverseDecrease = solveProportionality(PROPORTIONALITY_TEMPLATES.inverse("x", 0.5), 80);
  assert.equal(directDecrease.finalDependentValue, 40);
  assert.equal(inverseDecrease.finalDependentValue, 160);
});

test("joint and combined proportionality compose all variable changes", () => {
  const joint = solveProportionality(PROPORTIONALITY_TEMPLATES.joint(), 10);
  const combined = solveProportionality(PROPORTIONALITY_TEMPLATES.combined(), 10);
  assert.equal(joint.dependentMultiplier, 6);
  assert.ok(Math.abs(combined.dependentMultiplier - 2 / 3) < 1e-12);
});

test("power-law templates preserve exponent sensitivity", () => {
  const square = solveProportionality(PROPORTIONALITY_TEMPLATES.powerLaw("diameter", 2, 2), 10);
  const inverseSquare = solveProportionality(PROPORTIONALITY_TEMPLATES.powerLaw("distance", -2, 2), 10);
  assert.equal(square.dependentMultiplier, 4);
  assert.equal(inverseSquare.dependentMultiplier, 0.25);
});

test("MCQ answer is derived from the same oracle as numerical problem generation", () => {
  const template = PROPORTIONALITY_TEMPLATES.combined("speed", "resistance");
  const problem = solveProportionality(template, 120);
  const mcq = createProportionalityMcq(template, 120);
  assert.equal(mcq.answer, problem.dependentMultiplier + "× the original value");
  assert.equal(mcq.options.length, 4);
  assert.equal(new Set(mcq.options).size, 4);
  assert.ok(mcq.options.includes(mcq.answer));
});

test("invalid proportionality factors are rejected", () => {
  assert.throws(() => solveProportionality({
    id: "bad", title: "bad", expression: "y ∝ x",
    factors: [{ variable: "x", change: 0, exponent: 1 }]
  }, 10), RangeError);
});
