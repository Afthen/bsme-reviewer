import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { buildEquationSelectionExercise, getEquationSelectionCandidates, getEquationSelectionFrontier, validateEquationPath } from "../src/core/equation_path.js";
import { generateAutonomousProblem, generateProblem, ProblemGenerationDepthError } from "../src/core/problem_gen.js";

const relations = [
  { id: "eq-x-sum", masteryId: "x-sum", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
  { id: "eq-y-product", masteryId: "y-product", nodes: ["y", "x", "c"], baseFormula: "y = x * c" },
  { id: "eq-z-sum", masteryId: "z-sum", nodes: ["z", "a", "b"], baseFormula: "z = a + b" },
  { id: "eq-x-alt", masteryId: "x-alt", nodes: ["x", "a", "b"], baseFormula: "x = a - b" }
];

describe("Study equation-selection path validator", () => {
  test("exercise builder exposes givens and terminal goal but withholds numerical solution state", () => {
    const exercise = buildEquationSelectionExercise({
      topicId: "topic-a",
      givens: ["a", "b", "c"],
      goalVar: "y",
      targets: ["y"],
      system: { sys: "SI", x: 999, y: 123 },
      varsDb: {},
      solverRelations: relations,
      solution: [{ targetVar: "y", expectedVal: 123 }],
      allSteps: [{ targetVar: "x", expectedVal: 456 }]
    });
    assert.deepEqual(exercise.givens, ["a", "b", "c"]);
    assert.deepEqual(exercise.targets, ["y"]);
    assert.equal(exercise.systemMode, "SI");
    assert.equal("system" in exercise, false);
    assert.equal("solution" in exercise, false);
    assert.equal("allSteps" in exercise, false);
    assert.equal(JSON.stringify(exercise).includes("123"), false);
  });

  test("accepts a complete multi-step dependency path", () => {
    const result = validateEquationPath({
      givens: ["a", "b", "c"],
      targets: ["y"],
      selectedEquationIds: ["eq-x-sum", "eq-y-product"],
      relations
    });
    assert.equal(result.valid, true);
    assert.deepEqual(result.contributingMasteryIds, ["x-sum", "y-product"]);
  });

  test("accepts an alternate valid route rather than requiring a reference chain", () => {
    const result = validateEquationPath({
      givens: ["a", "b", "c"],
      targets: ["y"],
      selectedEquationIds: ["eq-x-alt", "eq-y-product"],
      relations
    });
    assert.equal(result.valid, true);
    assert.deepEqual(result.contributingEquationIds, ["eq-x-alt", "eq-y-product"]);
  });

  test("rejects a relation selected before its dependencies are known", () => {
    const result = validateEquationPath({
      givens: ["a", "b", "c"],
      targets: ["y"],
      selectedEquationIds: ["eq-y-product", "eq-x-sum"],
      relations
    });
    assert.equal(result.reason, "not_yet_applicable");
  });

  test("rejects duplicate, unknown, redundant, and irrelevant relations", () => {
    const base = { givens: ["a", "b", "c"], targets: ["y"], relations };
    assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-x-sum"] }).reason, "duplicate_equation");
    assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["missing"] }).reason, "unknown_equation");
    assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-x-alt"] }).reason, "redundant_equation");
    assert.equal(
      validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-y-product", "eq-z-sum"] }).reason,
      "irrelevant_equation"
    );
  });

  test("reports an unreachable target as incomplete", () => {
    const result = validateEquationPath({
      givens: ["a", "b"],
      targets: ["y"],
      selectedEquationIds: ["eq-x-sum"],
      relations
    });
    assert.equal(result.status, "incomplete");
    assert.deepEqual(result.missingTargets, ["y"]);
  });

  test("supports multiple targets and resolves the active system variant", () => {
    const multi = validateEquationPath({
      givens: ["a", "b", "c"],
      targets: ["x", "y"],
      selectedEquationIds: ["eq-x-sum", "eq-y-product"],
      relations
    });
    assert.equal(multi.valid, true);

    const variant = validateEquationPath({
      givens: ["c"],
      targets: ["x"],
      selectedEquationIds: ["eq-variant"],
      systemMode: "US",
      varsDb: {},
      relations: [{
        id: "eq-variant",
        nodes: ["x", "a"],
        baseFormula: "x = a + 1",
        variants: { US: { nodes: ["x", "c"], baseFormula: "x = 2 * c" } }
      }]
    });
    assert.equal(variant.valid, true);
  });

  test("rejects relations that cannot isolate the newly derived variable", () => {
    const result = validateEquationPath({
      givens: ["k"],
      targets: ["r_c"],
      selectedEquationIds: ["eq-self"],
      relations: [{ id: "eq-self", nodes: ["r_c", "k"], baseFormula: "e_th = 1 - (1 / (r_k^(k - 1))) * ((r_c^k - 1) / (k * (r_c - 1)))" }]
    });
    assert.equal(result.reason, "not_isolatable");
  });

  test("candidate pool contains only relations with an isolatable variable", () => {
    const candidates = getEquationSelectionCandidates([
      ...relations,
      { id: "bad", nodes: ["r_c", "k"], baseFormula: "e_th = 1 - (1 / (r_k^(k - 1))) * ((r_c^k - 1) / (k * (r_c - 1)))" },
      { id: "derivation-only", solverCapable: false, nodes: ["x", "a"], baseFormula: "x = a" },
      { id: "not-assessed", mastery: false, nodes: ["x", "a"], baseFormula: "x = a" }
    ], null, {});
    assert.equal(candidates.some(relation => relation.id === "bad"), false);
    assert.equal(candidates.some(relation => relation.id === "derivation-only"), false);
    assert.equal(candidates.some(relation => relation.id === "not-assessed"), false);
  });
});

describe("Study generation profile", () => {
  test("minimum solution depth is a hard constraint in autonomous graph generation", () => {
    const result = generateAutonomousProblem(
      [{ id: "single", nodes: ["x", "a", "b"], baseFormula: "x = a + b" }],
      { x: 3, a: 1, b: 2 },
      {},
      () => 0,
      null,
      { minimumSteps: 2 }
    );
    assert.equal(result, null);
  });
});


test("generateProblem returns a typed error when no path meets the hard minimum depth", () => {
  const topic = {
    id: "single-step-only",
    title: "Single-step-only fixture",
    varsDb: {},
    equations: [],
    solverRelations: [
      { id: "single", nodes: ["x", "a", "b"], baseFormula: "x = a + b" }
    ],
    createSystem: ({ sys }) => ({ sys, x: 3, a: 1, b: 2 })
  };

  assert.throws(
    () => generateProblem(topic, () => 0, {
      mode: "SI",
      generationProfile: { minimumSteps: 2, disableFading: true }
    }),
    error => error instanceof ProblemGenerationDepthError &&
      error.code === "MINIMUM_SOLUTION_DEPTH_UNAVAILABLE" &&
      error.minimumSteps === 2 &&
      error.attempts === 20
  );
});


test("equation-selection frontier exposes parallel valid choices and excludes applicable dead ends", () => {
  const graph = [
    { id: "goal", nodes: ["y", "x", "z"], baseFormula: "y = x + z" },
    { id: "x-route-a", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
    { id: "x-route-b", nodes: ["x", "c", "d"], baseFormula: "x = c + d" },
    { id: "dead-end", nodes: ["q", "a", "b"], baseFormula: "q = a + b" }
  ];
  const initial = getEquationSelectionFrontier({
    givens: ["a", "b", "c", "d", "z"],
    targets: ["y"],
    relations: graph
  });
  assert.deepEqual(initial.availableEquationIds, ["x-route-a", "x-route-b"]);
  assert.equal(initial.lockedReasons.goal, "prerequisite_not_determined");
  assert.equal(initial.lockedReasons["dead-end"], "not_on_target_path");

  const next = getEquationSelectionFrontier({
    givens: ["a", "b", "c", "d", "z"],
    targets: ["y"],
    selectedEquationIds: ["x-route-a"],
    relations: graph
  });
  assert.deepEqual(next.availableEquationIds, ["goal"]);
  assert.equal(next.lockedReasons["x-route-b"], "no_new_variable");
});
