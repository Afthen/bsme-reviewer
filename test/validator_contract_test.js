import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateTopic } from "./validator.js";

function topicFor({ formula = "x = 2", nodes = ["x"], values = {} } = {}) {
  return {
    id: "validator-finite-comparison-contract",
    title: "Validator finite comparison contract",
    varsDb: Object.fromEntries(nodes.map(name => [name, {}])),
    solverRelations: [{
      id: "synthetic-relation",
      nodes,
      solvable: [],
      baseFormula: formula
    }],
    createSystem: ({ sys }) => ({ sys, ...values })
  };
}

describe("topic validator finite-comparison contract", () => {
  it("rejects missing, null, string, NaN, and infinite expected values", () => {
    const cases = [
      ["missing", {}],
      ["null", { x: null }],
      ["string", { x: "2" }],
      ["NaN", { x: NaN }],
      ["positive infinity", { x: Infinity }],
      ["negative infinity", { x: -Infinity }]
    ];

    for (const [label, values] of cases) {
      const report = validateTopic(topicFor({ values }), { samplesPerSystem: 1 });
      assert.equal(report.testedPairs, 2, label);
      assert.equal(report.passedPairs, 0, label);
      assert.equal(report.passedRelations, 0, label);
      assert.ok(report.errors.some(error => error.includes("Invalid ground truth")), label);
    }
  });

  it("rejects non-finite computed values even when the expected value is finite", () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      const report = validateTopic(topicFor({
        formula: "x = y",
        nodes: ["x", "y"],
        values: { x: 2, y: value }
      }), { samplesPerSystem: 1 });
      assert.equal(report.passedPairs, 0, String(value));
      assert.equal(report.passedRelations, 0, String(value));
      assert.ok(report.errors.some(error => error.includes("Non-finite evaluation")), String(value));
    }
  });

  it("preserves finite zero and negative-value comparisons", () => {
    for (const value of [0, -2]) {
      const report = validateTopic(topicFor({
        formula: "x = y",
        nodes: ["x", "y"],
        values: { x: value, y: value }
      }), { samplesPerSystem: 1 });
      assert.equal(report.errors.length, 0, String(value));
      assert.equal(report.testedPairs, 4, String(value));
      assert.equal(report.passedPairs, 4, String(value));
      assert.equal(report.passedRelations, 2, String(value));
    }
  });
});
