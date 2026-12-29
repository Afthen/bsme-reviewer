import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { solveUnitAlgebra } from "../src/cas/units/index.js";
import { findLearnerAvailableDerivation, getUnansweredPrerequisiteSteps, getSingleUnansweredParentStep, getInferablePrerequisiteChain, getLearnerVisibleEquationDerivation, projectLearnerKnowledge } from "../src/core/study/learner_knowledge.js";
const varsDb = {
    a: { name: "A" }, b: { name: "B" }, x: { name: "X" },
    y: { name: "Y" }, z: { name: "Z" }, c: { name: "C" }
};
test("ground-truth values are removed unless they are givens or explicitly answered", () => {
    const system = {
        a: 2, b: 3, x: 6, y: 9, z: 15,
        _u: { a: "m", b: "m", x: "m", y: "m", z: "m" },
        _displaySymbols: { x: "x", y: "y" }
    };
    const projected = projectLearnerKnowledge({
        system, varsDb, knownVariables: ["a", "b", "x"]
    });
    assert.equal(projected.a, 2);
    assert.equal(projected.b, 3);
    assert.equal(projected.x, 6);
    assert.equal("y" in projected, false);
    assert.equal("z" in projected, false);
    assert.deepEqual(projected._displaySymbols, system._displaySymbols);
    assert.deepEqual(projected._u, system._u);
});
test("an independent equation is selected when the generated path uses an unanswered prerequisite", () => {
    const step = {
        targetVar: "y", eqId: "dependent", baseFormula: "y = x + b",
        nodes: ["y", "x", "b"]
    };
    const relations = [
        { id: "dependent", baseFormula: "y = x + b", nodes: ["y", "x", "b"] },
        { id: "independent", baseFormula: "y = a * b", nodes: ["y", "a", "b"] }
    ];
    const result = findLearnerAvailableDerivation({
        step, knownVariables: ["a", "b"], relations, varsDb, system: { sys: "SI" }
    });
    assert.equal(result.id, "independent");
    assert.match(result.rhsExpr, /a/);
    assert.match(result.rhsExpr, /b/);
    assert.doesNotMatch(result.rhsExpr, /\\bx\\b/);
});
test("original equation is retained once all its prerequisite values are demonstrated", () => {
    const step = {
        targetVar: "y", eqId: "dependent", baseFormula: "y = x + b",
        nodes: ["y", "x", "b"]
    };
    const relations = [
        { id: "dependent", baseFormula: "y = x + b", nodes: ["y", "x", "b"] },
        { id: "independent", baseFormula: "y = a * b", nodes: ["y", "a", "b"] }
    ];
    const result = findLearnerAvailableDerivation({
        step, knownVariables: ["x", "b"], relations, varsDb, system: { sys: "SI" }
    });
    assert.equal(result.id, "dependent");
});
test("no independent route is reported when every equation needs an unanswered prerequisite", () => {
    const step = {
        stepIdx: 1, targetVar: "y", eqId: "dependent", baseFormula: "y = x + b",
        nodes: ["y", "x", "b"]
    };
    const relations = [
        { id: "dependent", baseFormula: "y = x + b", nodes: ["y", "x", "b"] },
        { id: "also-dependent", baseFormula: "y = x * b", nodes: ["y", "x", "b"] }
    ];
    assert.equal(findLearnerAvailableDerivation({
        step, knownVariables: ["b"], relations, varsDb, system: { sys: "SI" }
    }), null);
});
test("transitive unanswered prerequisites are returned once in topological order", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [0] },
        { stepIdx: 2, targetVar: "z", parentIndices: [1] }
    ];
    const result = getUnansweredPrerequisiteSteps(steps[2], steps, ["a"]);
    assert.deepEqual(result.map(step => step.targetVar), ["x", "y"]);
    assert.deepEqual(getUnansweredPrerequisiteSteps(steps[2], steps, ["x", "y"]), []);
});
test("missing ancestor references do not invent prerequisites or loop", () => {
    const step = { stepIdx: 0, targetVar: "z", parentIndices: [1] };
    assert.deepEqual(getUnansweredPrerequisiteSteps(step, [step], []), []);
});
test("an unanswered prerequisite remains symbolic in the rendered numeric derivation", async () => {
    const { buildAlignedDerivation } = await import("../src/core/knowledge/derivation.js");
    const vars = {
        x: { name: "X", symbol: "x", unit: "dimless", dimension: "Dimensionless" },
        b: { name: "B", symbol: "b", unit: "dimless", dimension: "Dimensionless" },
        y: { name: "Y", symbol: "y", unit: "dimless", dimension: "Dimensionless" }
    };
    const system = projectLearnerKnowledge({
        system: {
            x: 10, b: 2, y: 12,
            _u: { x: "dimless", b: "dimless", y: "dimless" },
            _displaySymbols: { x: "x", b: "b", y: "y" }
        },
        varsDb: vars,
        knownVariables: ["b"]
    });
    const tex = buildAlignedDerivation({
        targetVar: "y", baseFormula: "y = x + b", rhsExpr: "x + b",
        expectedVal: 12, canonicalTex: "y = x + b"
    }, system, [], vars, [], new Set(), ["b"], {});
    assert.match(tex, /x/);
    assert.doesNotMatch(tex, /10/);
});
test("one omitted direct prerequisite may be inferred, but multiple unknown parents may not", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [] },
        { stepIdx: 2, targetVar: "z", parentIndices: [0, 1] }
    ];
    assert.equal(getSingleUnansweredParentStep(steps[2], steps, ["a", "y"]), steps[0]);
    assert.equal(getSingleUnansweredParentStep(steps[2], steps, ["a"]), null);
    assert.equal(getSingleUnansweredParentStep(steps[2], steps, ["a", "x", "y"]), null);
});
test("inference ignores missing or duplicate parent indices", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "z", parentIndices: [0, 0, 99] }
    ];
    assert.equal(getSingleUnansweredParentStep(steps[1], steps, []), steps[0]);
});
test("a downstream answer infers a unique transitive prerequisite chain", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [0] },
        { stepIdx: 2, targetVar: "z", parentIndices: [1] }
    ];
    const relations = [
        { id: "z-from-y", baseFormula: "z = y + c", nodes: ["z", "y", "c"] },
        { id: "y-from-x", baseFormula: "y = x + b", nodes: ["y", "x", "b"] }
    ];
    const inferred = getInferablePrerequisiteChain({
        step: steps[2], allSteps: steps, knownVariables: ["b", "c"],
        relations, varsDb, system: { sys: "SI" }
    });
    assert.deepEqual(inferred.map(item => item.targetVar), ["y", "x"]);
});
test("an independent route for an intermediate prerequisite stops inference above it", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [0] },
        { stepIdx: 2, targetVar: "z", parentIndices: [1] }
    ];
    const relations = [
        { id: "z-from-y", baseFormula: "z = y + c", nodes: ["z", "y", "c"] },
        { id: "y-from-x", baseFormula: "y = x + b", nodes: ["y", "x", "b"] },
        { id: "y-independent", baseFormula: "y = a * b", nodes: ["y", "a", "b"] }
    ];
    const inferred = getInferablePrerequisiteChain({
        step: steps[2], allSteps: steps, knownVariables: ["a", "b", "c"],
        relations, varsDb, system: { sys: "SI" }
    });
    assert.deepEqual(inferred.map(item => item.targetVar), ["y"]);
});
test("an independent route for the requested target prevents all inferred credit", () => {
    const steps = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [0] },
        { stepIdx: 2, targetVar: "z", parentIndices: [1] }
    ];
    const relations = [
        { id: "z-from-y", baseFormula: "z = y + c", nodes: ["z", "y", "c"] },
        { id: "z-independent", baseFormula: "z = a * c", nodes: ["z", "a", "c"] },
        { id: "y-from-x", baseFormula: "y = x + b", nodes: ["y", "x", "b"] }
    ];
    const inferred = getInferablePrerequisiteChain({
        step: steps[2], allSteps: steps, knownVariables: ["a", "b", "c"],
        relations, varsDb, system: { sys: "SI" }
    });
    assert.deepEqual(inferred, []);
});
test("branching prerequisites and cyclic parent references never receive inferred credit", () => {
    const branching = [
        { stepIdx: 0, targetVar: "x", parentIndices: [] },
        { stepIdx: 1, targetVar: "y", parentIndices: [] },
        { stepIdx: 2, targetVar: "z", parentIndices: [0, 1] }
    ];
    const cycle = [
        { stepIdx: 0, targetVar: "x", parentIndices: [1] },
        { stepIdx: 1, targetVar: "y", parentIndices: [0] }
    ];
    const relations = [
        { id: "z-xy", baseFormula: "z = x + y", nodes: ["z", "x", "y"] },
        { id: "x-y", baseFormula: "x = y + a", nodes: ["x", "y", "a"] },
        { id: "y-x", baseFormula: "y = x + b", nodes: ["y", "x", "b"] }
    ];
    assert.deepEqual(getInferablePrerequisiteChain({
        step: branching[2], allSteps: branching, knownVariables: [],
        relations, varsDb, system: { sys: "SI" }
    }), []);
    assert.deepEqual(getInferablePrerequisiteChain({
        step: cycle[0], allSteps: cycle, knownVariables: [],
        relations, varsDb, system: { sys: "SI" }
    }), []);
});
test("inference stops at a faded or otherwise invisible prerequisite", () => {
    const hidden = { stepIdx: 0, targetVar: "x", parentIndices: [], isFaded: true };
    const visibleParent = { stepIdx: 1, targetVar: "y", parentIndices: [0] };
    const target = { stepIdx: 2, targetVar: "z", parentIndices: [1] };
    const relations = [
        { id: "z-from-y", baseFormula: "z = y + c", nodes: ["z", "y", "c"] },
        { id: "y-from-x", baseFormula: "y = x + b", nodes: ["y", "x", "b"] }
    ];
    assert.deepEqual(getInferablePrerequisiteChain({
        step: target,
        allSteps: [visibleParent, target],
        knownVariables: ["b", "c"],
        relations,
        varsDb,
        system: { sys: "SI" }
    }).map(item => item.targetVar), ["y"]);
    assert.equal(hidden.targetVar, "x");
});
test("an alternate numeric relation never leaves the original dependency graph visible", () => {
    const originalGraph = { title: "Original", nodes: [] };
    const alternativeGraph = { title: "Independent", nodes: [] };
    const step = { eqId: "uses-unanswered-x", derivation: originalGraph };
    assert.equal(getLearnerVisibleEquationDerivation(step, null), originalGraph);
    assert.equal(getLearnerVisibleEquationDerivation(step, { id: "uses-unanswered-x", derivation: originalGraph }), originalGraph);
    assert.equal(getLearnerVisibleEquationDerivation(step, { id: "independent-route", derivation: alternativeGraph }), alternativeGraph);
    assert.equal(getLearnerVisibleEquationDerivation(step, { id: "independent-route", derivation: null }), null);
});
test("find another solution rejects equations that reuse a flagged unit-conversion factor", () => {
    const localVars = {
        F: { name: "Force", symbol: "F", dimension: DIMENSIONS.FORCE, unit: "lb_f" },
        mass: { name: "Mass", symbol: "m", dimension: DIMENSIONS.MASS, unit: "lb_m" },
        acceleration: { name: "Acceleration", symbol: "a", dimension: DIMENSIONS.ACCELERATION, unit: "ft/s^2" },
        W: { name: "Measured Weight", symbol: "W", dimension: DIMENSIONS.FORCE, unit: "lb_f" },
        q: { name: "Additional Force", symbol: "q", dimension: DIMENSIONS.FORCE, unit: "lb_f" },
        mass_alt: { name: "Alternate Mass", symbol: "m_2", dimension: DIMENSIONS.MASS, unit: "lb_m" },
        acceleration_alt: { name: "Alternate Acceleration", symbol: "a_2", dimension: DIMENSIONS.ACCELERATION, unit: "ft/s^2" }
    };
    const system = {
        F: 96,
        mass: 3,
        acceleration: 32,
        W: 96,
        q: 0,
        mass_alt: 3,
        acceleration_alt: 32,
        sys: "US",
        _u: {
            F: "lb_f", mass: "lb_m", acceleration: "ft/s^2", W: "lb_f", q: "lb_f",
            mass_alt: "lb_m", acceleration_alt: "ft/s^2"
        }
    };
    const step = {
        targetVar: "F",
        eqId: "force-from-mass-acceleration",
        expectedVal: 96,
        baseFormula: "F = mass * acceleration",
        nodes: ["F", "mass", "acceleration"]
    };
    const relations = [
        {
            id: "force-from-mass-acceleration",
            baseFormula: "F = mass * acceleration",
            nodes: ["F", "mass", "acceleration"]
        },
        {
            id: "force-from-alternate-mass-acceleration",
            baseFormula: "F = mass_alt * acceleration_alt",
            nodes: ["F", "mass_alt", "acceleration_alt"]
        },
        {
            id: "force-from-measured-loads",
            baseFormula: "F = W + q",
            nodes: ["F", "W", "q"]
        }
    ];
    const generated = solveUnitAlgebra("mass * acceleration", system, "F", "lb_f", localVars);
    const flagged = (generated.conversionScalars || [])[0];
    assert.ok(Number.isFinite(flagged), "the US force/mass bridge should expose an explicit conversion scalar");
    const alternative = findLearnerAvailableDerivation({
        step,
        knownVariables: ["mass", "acceleration", "W", "q", "mass_alt", "acceleration_alt"],
        relations,
        varsDb: localVars,
        system,
        excludedConversionFactors: [flagged],
        excludedEquationIds: ["force-from-mass-acceleration"]
    });
    assert.equal(alternative?.id, "force-from-measured-loads");
    assert.deepEqual(alternative.conversionScalars, []);
});
test("alternate-route search fails closed when unit analysis cannot prove factor avoidance", () => {
    const step = { targetVar: "y", eqId: "original", baseFormula: "y = x * b", nodes: ["y", "x", "b"] };
    const relations = [
        { id: "original", baseFormula: "y = x * b", nodes: ["y", "x", "b"] },
        { id: "alternate", baseFormula: "y = a * b", nodes: ["y", "a", "b"] }
    ];
    const result = findLearnerAvailableDerivation({
        step,
        knownVariables: ["a", "b"],
        relations,
        varsDb,
        system: { sys: "SI", _u: { y: "unknown-unit", a: "m", b: "s" } },
        excludedConversionFactors: [2.54],
        excludedEquationIds: ["original"]
    });
    assert.equal(result, null);
});
