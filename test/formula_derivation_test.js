/**
 * test/formula_derivation_test.js
 * Regression tests for physical derivations attached to canonical relations.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { defineRelation } from "../src/core/relation_builder.js";
import { solveDAG } from "../src/core/graph_solver.js";
import { TORSION_RELATIONS } from "../src/topics/machine_design/stress/torsion/relations.js";
import { renderFormulaDerivation } from "../src/ui/formula_derivation_view.js";

class MockElement {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.className = "";
    this._textContent = "";
  }
  set textContent(value) {
    this._textContent = String(value ?? "");
    this.children = [];
  }
  get textContent() {
    return this._textContent + this.children.map(child => child.textContent).join("");
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
}

function withMockDocument(run) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new MockElement(tag) };
  try { return run(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function findByClass(root, className, found = []) {
  if (root.className === className) found.push(root);
  (root.children || []).forEach(child => findByClass(child, className, found));
  return found;
}

test("canonical relation derivations survive compilation and reach the generated solution step", () => {
  const general = {
    title: "General relation derivation",
    steps: [{ label: "General case", explanation: "The governing relation.", tex: "y = x" }]
  };
  const si = {
    title: "SI derivation",
    steps: [{ label: "SI case", explanation: "SI-specific development.", tex: "y = x" }]
  };
  const us = {
    title: "US derivation",
    steps: [{ label: "US case", explanation: "US-specific development.", tex: "y = x" }]
  };
  const relation = defineRelation({
    id: "eq_test_formula_derivation",
    name: "Test relation",
    formula: "y = x",
    formulaDerivation: general,
    variants: {
      SI: { formula: "y = x", formulaDerivation: si },
      US: { formula: "y = x", formulaDerivation: us }
    }
  });

  const siStep = solveDAG(["x"], { sys: "SI", x: 3, y: 3 }, [relation], {})[0];
  const usStep = solveDAG(["x"], { sys: "US", x: 3, y: 3 }, [relation], {})[0];
  assert.equal(siStep.formulaDerivation, si);
  assert.equal(usStep.formulaDerivation, us);

  const fallback = defineRelation({
    id: "eq_test_formula_derivation_fallback",
    name: "Fallback relation",
    formula: "y = x",
    formulaDerivation: general,
    variants: { SI: { formula: "y = x" } }
  });
  const fallbackStep = solveDAG(["x"], { sys: "SI", x: 3, y: 3 }, [fallback], {})[0];
  assert.equal(fallbackStep.formulaDerivation, general);
});

test("solid circular torsion relations include first-principles geometry and stress derivations", () => {
  const polarMoment = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_j");
  const stress = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_stress_j");
  assert.ok(polarMoment?.formulaDerivation);
  assert.ok(stress?.formulaDerivation);
  assert.ok(polarMoment.formulaDerivation.steps.some(step => step.tex.includes("\\int_A")));
  assert.ok(stress.formulaDerivation.steps.some(step => step.tex.includes("\\gamma(\\rho)")));
  assert.ok(stress.formulaDerivation.steps.some(step => step.tex.includes("\\int_A")));
  assert.ok(stress.formulaDerivation.steps.at(-1).tex.includes("16T_1"));
  assert.match(stress.formulaDerivation.assumptions.join(" "), /Saint-Venant torsion/);

  const solutionStep = solveDAG(
    ["T_1", "r_1", "J_1"],
    { sys: "SI", T_1: 100, r_1: 10, J_1: 100, tau_1: 10 },
    [stress],
    {}
  )[0];
  assert.equal(solutionStep.formulaDerivation, stress.formulaDerivation);
});

test("formula derivation renderer keeps metadata as text and emits display-math blocks", () => {
  withMockDocument(() => {
    assert.equal(renderFormulaDerivation(null), null);
    assert.equal(renderFormulaDerivation({ steps: [] }), null);

    const derivation = {
      title: "First principles",
      introduction: "A physical explanation.",
      assumptions: ["Linear elasticity."],
      steps: [{
        label: "Hooke's law",
        explanation: "<not HTML>",
        tex: "\\tau = G\\gamma"
      }],
      references: [{ citation: "Mechanics of Materials", locator: "Torsion chapter" }]
    };
    const rendered = renderFormulaDerivation(derivation);
    assert.equal(rendered.className, "formula-derivation");
    assert.ok(rendered.textContent.includes("First principles"));
    assert.ok(rendered.textContent.includes("<not HTML>"));
    assert.ok(rendered.textContent.includes("Mechanics of Materials — Torsion chapter"));
    const equations = findByClass(rendered, "formula-derivation-equation");
    assert.equal(equations.length, 1);
    assert.equal(equations[0].textContent, "$$\\tau = G\\gamma$$");
  });
});
