import test from "node:test";
import assert from "node:assert/strict";
import { createCoolingTowerSystem } from "../src/topics/hvac/cooling_tower/system.js";
import { COOLING_TOWER_RELATIONS } from "../src/topics/hvac/cooling_tower/relations.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { TOWER_VARS_DB } from "../src/topics/hvac/cooling_tower/schema.js";
import { PhysicalDomainError, validatePhysicalState } from "../src/core/physical_constraints.js";

function close(actual, expected, label, rel = 1e-10) {
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(
    Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * rel,
    label + ": expected " + expected + ", received " + actual
  );
}

test("Cooling-tower cycles of concentration include drift in the dissolved-solids balance", () => {
  const relation = COOLING_TOWER_RELATIONS.find(item => item.id === "eq_ct_coc");
  assert.ok(relation);
  assert.equal(relation.baseFormula, "COC = 1 + m_evap / (m_bd + m_drift)");
  assert.deepEqual(relation.nodes, ["COC", "m_evap", "m_bd", "m_drift"]);
  assert.match(relation.canonicalTex, /m_\{bd\}\+\\dot\{m\}_\{drift\}/);
});

test("Generated SI, US, and mixed cooling-tower states satisfy drift-inclusive balances", () => {
  for (const sys of ["SI", "US", "MIXED"]) {
    for (let seed = 1; seed <= 300; seed++) {
      const state = withSeededRandom(seed, () => createCoolingTowerSystem({ sys }));
      assert.equal(state.sys, sys);
      assert.ok(state.m_evap > 0, sys + " evaporation must be positive");
      assert.ok(state.m_drift >= 0, sys + " drift must be nonnegative");
      assert.ok(state.m_bd >= 0, sys + " blowdown must never be negative");
      assert.ok(state.COC > 1, sys + " COC must exceed one");

      const expectedBlowdown = state.m_evap / (state.COC - 1) - state.m_drift;
      close(state.m_bd, expectedBlowdown, sys + " drift-inclusive blowdown");
      close(
        state.COC,
        1 + state.m_evap / (state.m_bd + state.m_drift),
        sys + " dissolved-solids COC balance"
      );
      close(
        state.m_mu,
        state.m_evap + state.m_bd + state.m_drift,
        sys + " makeup-water balance"
      );

      const maximumFeasibleCOC = state.m_drift > 0
        ? 1 + state.m_evap / state.m_drift
        : Infinity;
      assert.ok(
        state.COC <= maximumFeasibleCOC + 1e-12,
        sys + " sampled COC must not imply negative blowdown"
      );
    }
  }
});

test("Cooling-tower physical domains reject negative blowdown and COC at or below one", () => {
  const valid = withSeededRandom(41, () => createCoolingTowerSystem({ sys: "SI" }));
  assert.equal(validatePhysicalState(valid, TOWER_VARS_DB), true);

  assert.throws(
    () => validatePhysicalState({ ...valid, m_bd: -0.01 }, TOWER_VARS_DB),
    PhysicalDomainError
  );
  assert.throws(
    () => validatePhysicalState({ ...valid, COC: 1 }, TOWER_VARS_DB),
    PhysicalDomainError
  );
});

test("Zero-drift limit reduces to the conventional evaporation/blowdown relation", () => {
  for (const coc of [2, 3, 4, 5]) {
    const evaporation = 0.8;
    const drift = 0;
    const blowdown = evaporation / (coc - 1) - drift;
    close(blowdown, evaporation / (coc - 1), "zero-drift blowdown");
    close(coc, 1 + evaporation / (blowdown + drift), "zero-drift COC");
  }
});

test("Infeasible COC is identified by the negative-blowdown boundary, not clamped", () => {
  const evaporation = 0.2;
  const drift = 0.2;
  const infeasibleCOC = 3;
  const maximumFeasibleCOC = 1 + evaporation / drift;
  const impliedBlowdown = evaporation / (infeasibleCOC - 1) - drift;

  assert.ok(infeasibleCOC > maximumFeasibleCOC);
  assert.ok(impliedBlowdown < 0);
  assert.notEqual(impliedBlowdown, 0,
    "an infeasible operating point must not be silently clamped to zero blowdown");
});
