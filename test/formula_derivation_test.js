/**
 * test/formula_derivation_test.js
 * Regression tests for first-principles derivations backed by canonical formula IDs.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { defineRelation } from "../src/core/relation_builder.js";
import {
  defineFormula,
  validateFormulaDerivationReferences
} from "../src/core/formula_catalog.js";
import { solveDAG } from "../src/core/graph_solver.js";
import {
  TORSION_RELATIONS,
  TORSION_FORMULA_CATALOG
} from "../src/topics/machine_design/stress/torsion/relations.js";
import { torsionTopic } from "../src/topics/machine_design/stress/torsion/index.js";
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

test("canonical formula IDs survive relation compilation and reach solution steps", () => {
  const general = {
    title: "General relation derivation",
    steps: [{ label: "General case", explanation: "The governing relation.", formulaId: "eq_test_y_x" }]
  };
  const si = {
    title: "SI derivation",
    steps: [{ label: "SI case", explanation: "SI-specific development.", formulaId: "eq_test_y_x" }]
  };
  const us = {
    title: "US derivation",
    steps: [{ label: "US case", explanation: "US-specific development.", formulaId: "eq_test_y_x" }]
  };
  const catalog = [
    defineFormula({ id: "eq_test_y_x", name: "Test identity", canonicalTex: "y = x" })
  ];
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

  assert.equal(validateFormulaDerivationReferences([relation], catalog), true);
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
  assert.equal(
    solveDAG(["x"], { sys: "SI", x: 3, y: 3 }, [fallback], {})[0].formulaDerivation,
    general
  );
});

test("solid circular torsion derivations reference actual topic formula definitions", () => {
  assert.equal(torsionTopic.formulaCatalog, TORSION_FORMULA_CATALOG);
  assert.equal(validateFormulaDerivationReferences(TORSION_RELATIONS, TORSION_FORMULA_CATALOG), true);

  const byId = new Map(TORSION_FORMULA_CATALOG.map(formula => [formula.id, formula]));
  const polarMoment = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_j");
  const sectionModulus = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_zp");
  const stress = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_stress_j");
  const stressZp = TORSION_RELATIONS.find(relation => relation.id === "eq_stress_tor_solid_stress_zp");

  assert.ok(polarMoment?.formulaDerivation);
  assert.ok(sectionModulus?.formulaDerivation);
  assert.ok(stress?.formulaDerivation);
  assert.ok(stressZp?.formulaDerivation);

  assert.ok(byId.get("eq_torsion_polar_moment_definition").canonicalTex.includes("\\int_A"));
  assert.ok(byId.get("eq_torsion_torque_resultant").canonicalTex.includes("\\int_A"));
  assert.ok(byId.get("eq_torsion_kinematic_shear_strain").canonicalTex.includes("\\gamma"));
  assert.ok(byId.get("eq_torsion_shear_hookes_law").canonicalTex.includes("\\tau"));

  const expectedStressChain = [
    "eq_torsion_kinematic_shear_strain",
    "eq_torsion_shear_hookes_law",
    "eq_torsion_torque_resultant",
    "eq_torsion_substituted_torque_integral",
    "eq_torsion_polar_moment_definition",
    "eq_torsion_integrated_torque_twist",
    "eq_torsion_stress_distribution",
    "eq_stress_tor_solid_stress_j"
  ];
  assert.deepEqual(stress.formulaDerivation.steps.map(step => step.formulaId), expectedStressChain);

  for (const relation of [polarMoment, sectionModulus, stress, stressZp]) {
    for (const step of relation.formulaDerivation.steps) {
      assert.ok(byId.has(step.formulaId), `missing formula ${step.formulaId}`);
      assert.equal(Object.hasOwn(step, "tex"), false, "derivation steps must not duplicate formula TeX");
    }
  }

  // Integral-only fundamentals live in the display catalog, not the solver's relation graph.
  assert.equal(TORSION_RELATIONS.some(relation => relation.id === "eq_torsion_polar_moment_definition"), false);
  assert.equal(TORSION_RELATIONS.some(relation => relation.id === "eq_torsion_torque_resultant"), false);

  const solutionStep = solveDAG(
    ["T_1", "r_1", "J_1"],
    { sys: "SI", T_1: 100, r_1: 10, J_1: 100, tau_1: 10 },
    [stress],
    {}
  )[0];
  assert.equal(solutionStep.formulaDerivation, stress.formulaDerivation);
});

test("formula reference validation rejects missing and duplicate catalog entries", () => {
  const relation = {
    id: "eq_test_missing_reference",
    formulaDerivation: {
      steps: [{ formulaId: "eq_does_not_exist" }]
    }
  };
  assert.throws(
    () => validateFormulaDerivationReferences([relation], []),
    /references missing formula/
  );

  const duplicate = defineFormula({ id: "eq_duplicate", name: "A", canonicalTex: "a=b" });
  assert.throws(
    () => validateFormulaDerivationReferences([], [duplicate, duplicate]),
    /Duplicate formula catalog id/
  );
});

test("formula derivation renderer resolves catalog TeX and keeps copy as text", () => {
  withMockDocument(() => {
    const catalog = [
      defineFormula({
        id: "eq_test_hookes_law",
        name: "Shear Hooke's law",
        canonicalTex: "\\tau = G\\gamma"
      })
    ];

    assert.equal(renderFormulaDerivation(null, catalog), null);
    assert.equal(renderFormulaDerivation({ steps: [] }, catalog), null);

    const derivation = {
      title: "First principles",
      introduction: "A physical explanation.",
      assumptions: ["Linear elasticity."],
      steps: [{
        label: "Hooke's law",
        explanation: "<not HTML>",
        formulaId: "eq_test_hookes_law"
      }],
      references: [{ citation: "Mechanics of Materials", locator: "Torsion chapter" }]
    };
    const rendered = renderFormulaDerivation(derivation, catalog);
    assert.equal(rendered.className, "formula-derivation");
    assert.ok(rendered.textContent.includes("First principles"));
    assert.ok(rendered.textContent.includes("<not HTML>"));
    assert.ok(rendered.textContent.includes("Mechanics of Materials — Torsion chapter"));
    const equations = findByClass(rendered, "formula-derivation-equation");
    assert.equal(equations.length, 1);
    assert.equal(equations[0].textContent, "$$\\tau = G\\gamma$$");

    assert.throws(
      () => renderFormulaDerivation({ steps: [{ formulaId: "eq_missing" }] }, catalog),
      /references missing formula/
    );
  });
});
