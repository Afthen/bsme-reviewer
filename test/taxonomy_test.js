/**
 * test/taxonomy_test.js
 * Regression tests for the derived 3-tier mastery taxonomy.
 * Fixture: real topic schemas/relations (test/fixtures/taxonomy_topics.json).
 * Run: node --test test/taxonomy_test.js
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  PRINCIPLES, APPLICATIONS, FAMILIES, TAXONOMY_OVERRIDES,
  classifyFamily, registerTopicTaxonomy, resetTaxonomyIndex,
  buildTaxonomyReport, getRelationTaxonomy
} from "../src/mastery/taxonomy.js";

const topics = JSON.parse(fs.readFileSync(new URL("./fixtures/taxonomy_topics.json", import.meta.url), "utf8"));
const MAX_APPLICATION_SIZE = 12;

test("catalog integrity: every family maps to a real principle; overrides name real families", () => {
  for (const [k, fam] of Object.entries(FAMILIES)) {
    assert.ok(PRINCIPLES[fam.principle], `family ${k} -> unknown principle ${fam.principle}`);
  }
  for (const [relId, fam] of Object.entries(TAXONOMY_OVERRIDES)) {
    assert.ok(FAMILIES[fam], `override ${relId} -> unknown family ${fam}`);
  }
});

test("every relation classifies (no silent default bucket) and no application is oversized", () => {
  resetTaxonomyIndex();
  const { buckets, unclassified } = buildTaxonomyReport(topics);
  assert.deepEqual(unclassified, [], `unclassified relations: ${unclassified.join(", ")}`);
  for (const [, apps] of buckets) {
    for (const [aId, ids] of apps) {
      assert.ok(ids.length <= MAX_APPLICATION_SIZE, `${aId} has ${ids.length} members: ${ids.join(", ")}`);
    }
  }
});

test("axial-members equations are spread by principle, not dumped in one 'axial' group", () => {
  resetTaxonomyIndex();
  const axial = topics.find(t => t.id === "stress_axial_members");
  const apps = new Set(axial.relations.map(r => getRelationTaxonomy(r, axial)?.applicationId));
  assert.ok(apps.size >= 6, `expected >=6 applications, got ${apps.size}`);
  const principles = new Set(axial.relations.map(r => getRelationTaxonomy(r, axial)?.principleId));
  assert.ok(principles.size >= 4, `expected >=4 principles, got ${principles.size}`);
});

test("known equations land in the physically correct principle", () => {
  resetTaxonomyIndex();
  const expect = {
    eq_stress_ax_stress1: "FORCE_RESISTING_AREA",   // sigma = R / A
    eq_stress_ax_equil: "EQUILIBRIUM_STATICS",      // P = R1 + R2
    eq_stress_ax_stiff1: "CONSTITUTIVE_ELASTIC",    // k = A E / L
    eq_stress_ax_total_len: "GEOMETRIC_COMPATIBILITY",
    eq_base_safety_factor: "CAPACITY_DEMAND_SAFETY",
    eq_shaft_pl_torque: "KINEMATIC_POWER",          // P = T omega
    eq_shaft_pl_rav: "EQUILIBRIUM_STATICS",         // reaction
    eq_stress_th_stress_direct: "CONSTITUTIVE_ELASTIC"
  };
  const byId = new Map();
  for (const t of topics) for (const r of t.relations) byId.set(r.id, { r, t });
  for (const [id, pKey] of Object.entries(expect)) {
    const { r, t } = byId.get(id);
    assert.equal(getRelationTaxonomy(r, t)?.principleId, PRINCIPLES[pKey].id, id);
  }
});

test("id-only callers get the same answer as full callers once the topic is registered", () => {
  resetTaxonomyIndex();
  for (const t of topics) registerTopicTaxonomy(t);
  for (const t of topics) {
    for (const r of t.relations) {
      const full = getRelationTaxonomy(r, t);
      const idOnly = getRelationTaxonomy({ id: r.id });
      const suffixed = getRelationTaxonomy({ id: `${r.id}__3` });
      assert.deepEqual(idOnly, full, r.id);
      assert.deepEqual(suffixed, full, `${r.id}__3`);
    }
  }
});

test("unknown relations return null so evidence never leaks into a wrong group", () => {
  resetTaxonomyIndex();
  assert.equal(getRelationTaxonomy({ id: "eq_never_registered" }), null);
  assert.equal(getRelationTaxonomy({ id: "eq_x", baseFormula: "a = b" }, { varsDb: {} }), null);
});

test("result does not depend on topic load order", () => {
  const snapshot = (order) => {
    resetTaxonomyIndex();
    for (const t of order) registerTopicTaxonomy(structuredClone(t));
    const out = {};
    for (const t of topics) for (const r of t.relations) out[r.id] = getRelationTaxonomy({ id: r.id });
    return out;
  };
  assert.deepEqual(snapshot(topics), snapshot([...topics].reverse()));
});

test("classification ignores relation ids and names entirely (structure only)", () => {
  for (const t of topics) {
    for (const r of t.relations) {
      const renamed = { id: `opaque_${Math.random().toString(36).slice(2)}`, name: "zzz", baseFormula: r.baseFormula };
      assert.equal(classifyFamily(renamed, t.varsDb), classifyFamily(r, t.varsDb), r.id);
    }
  }
});

test("explicit principle/application declared on a relation still wins", () => {
  const rel = { id: "eq_x", principle: PRINCIPLES.FIRST_LAW_THERMO, application: { id: "app_custom" } };
  assert.deepEqual(getRelationTaxonomy(rel), { principleId: PRINCIPLES.FIRST_LAW_THERMO.id, applicationId: "app_custom" });
});

test("application registry is populated so the sidebar can resolve names", () => {
  resetTaxonomyIndex();
  const t = topics[0];
  const tax = getRelationTaxonomy(t.relations[0], t);
  const meta = Object.values(APPLICATIONS).find(a => a.id === tax.applicationId);
  assert.ok(meta && meta.name.length > 0);
  assert.equal(meta.principleId, tax.principleId);
});

test("shear & bearing: unseen bearing stress shares an application with the practised direct shear", () => {
  resetTaxonomyIndex();
  const t = topics.find(x => x.id === "stress_shear_and_bearing");
  registerTopicTaxonomy(t);
  const known = getRelationTaxonomy({ id: "eq_stress_sb_direct_shear" }, { id: t.id });
  const unseen = getRelationTaxonomy({ id: "eq_stress_sb_bearing_stress", baseFormula: "sigma_br = F / (n_f * A_b)" }, t);
  assert.ok(known && unseen, "both must classify");
  assert.equal(unseen.applicationId, known.applicationId);
  assert.equal(unseen.principleId, known.principleId);
});
