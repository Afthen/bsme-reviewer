import test from "node:test";
import assert from "node:assert/strict";
import { createCoolingTowerSystem } from "../src/topics/hvac/cooling_tower/system.js";
import { COOLING_TOWER_RELATIONS } from "../src/topics/hvac/cooling_tower/relations.js";
import { COOLING_TOWER_SYNTHETIC_ASSUMPTIONS } from "../src/topics/hvac/cooling_tower/assumptions.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { withSeededRandom } from "./matrix_helpers.js";
const close = (actual, expected, label, tolerance = 1e-9) => {
    assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: expected ${expected}, received ${actual}`);
};
test("drift-inclusive COC satisfies independent water and dissolved-solids balances", () => {
    const fixtures = [
        { evaporation: 2.4, drift: 0, coc: 3, blowdown: 1.2 },
        { evaporation: 2.4, drift: 0, coc: 4, blowdown: 0.8 },
        { evaporation: 2.4, drift: 0.2, coc: 3, blowdown: 1.0 },
        { evaporation: 2.4, drift: 0.2, coc: 4, blowdown: 0.6 },
        { evaporation: 2.4, drift: 0.2, coc: 5, blowdown: 0.4 }
    ];
    for (const fixture of fixtures) {
        const { evaporation: E, drift: D, coc, blowdown: B } = fixture;
        const makeup = E + B + D;
        const achievedCoc = 1 + E / (B + D);
        const solidsBalanceOutlet = coc * (B + D);
        close(B, E / (coc - 1) - D, `COC=${coc}, drift=${D}: independent blowdown equation`);
        close(achievedCoc, coc, `COC=${coc}, drift=${D}: achieved concentration`);
        close(makeup, E + B + D, `COC=${coc}, drift=${D}: water mass balance`);
        close(makeup, solidsBalanceOutlet, `COC=${coc}, drift=${D}: dissolved-solids balance`);
    }
    // At zero drift, the corrected equation reduces exactly to the former
    // evaporation/blowdown relation.
    for (const coc of [3, 4, 5]) {
        const E = 2.4;
        const B = E / (coc - 1);
        close(1 + E / (B + 0), coc, `zero-drift limit for COC=${coc}`);
    }
    const infeasibleBlowdown = 2.4 / (5 - 1) - 0.7;
    assert.ok(infeasibleBlowdown < 0, "requested COC must be rejected when drift exceeds the available concentrated outlet");
});
test("US generator's complete discrete temperature/COC sample space excludes exactly the infeasible combinations", () => {
    const infeasible = [];
    const driftFraction = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent / 100;
    const usSpecificHeat = convertUnitValue(COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterSpecificHeatKJPerKgK, "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)");
    for (const t1 of [96, 100, 105]) {
        for (const t2 of [85, 88, 90]) {
            const range = t1 - t2;
            const evaporationPerCirculatingMass = (usSpecificHeat * range / (58.0 - 41.5)) * (0.028 - 0.015);
            for (const coc of [3, 4, 5]) {
                const blowdownPerCirculatingMass = evaporationPerCirculatingMass / (coc - 1) - driftFraction;
                if (blowdownPerCirculatingMass < 0)
                    infeasible.push(`${t1}/${t2}/${coc}`);
            }
        }
    }
    assert.deepEqual(infeasible.sort(), [
        "100/90/5",
        "96/88/5",
        "96/90/4",
        "96/90/5"
    ]);
});
test("generated SI, US, and mixed cooling-tower states conserve water and dissolved solids", () => {
    for (const mode of ["SI", "US", "MIXED"]) {
        for (let seed = 1; seed <= 250; seed++) {
            const system = withSeededRandom(seed, () => createCoolingTowerSystem({ sys: mode }));
            const { m_evap: E, m_drift: D, m_bd: B, m_mu: M, COC } = system;
            assert.ok(B >= 0, `${mode} seed=${seed}: blowdown must never be negative`);
            assert.ok([3, 4, 5].includes(COC), `${mode} seed=${seed}: COC must remain in the supported discrete set`);
            close(COC, 1 + E / (B + D), `${mode} seed=${seed}: achieved COC`);
            close(M, E + B + D, `${mode} seed=${seed}: total water mass balance`);
            close(M, COC * (B + D), `${mode} seed=${seed}: dissolved-solids balance`);
            close(system.f_drift, COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent, `${mode} seed=${seed}: declared synthetic drift fraction`);
        }
    }
});
test("US water properties are registry projections of the canonical 25°C SI reference", () => {
    const si = createCoolingTowerSystem({ sys: "SI" });
    const us = createCoolingTowerSystem({ sys: "US" });
    const assumptions = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS;
    close(si.rho_w, assumptions.waterDensityKgPerM3, "SI water density reference");
    close(si.c_pw, assumptions.waterSpecificHeatKJPerKgK, "SI water specific heat reference");
    close(us.rho_w, convertUnitValue(assumptions.waterDensityKgPerM3, "kg/m^3", "lb_m/ft^3"), "US water density registry projection");
    close(us.c_pw, convertUnitValue(assumptions.waterSpecificHeatKJPerKgK, "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)"), "US water specific heat registry projection");
    assert.match(us._names.f_drift, /Synthetic Drift Loss Fraction/);
    assert.match(si._names.rho_w, /25°C/);
    assert.match(si._names.c_pw, /25°C/);
});
test("cooling tower COC relation explicitly includes drift in the concentrated outlet", () => {
    const relation = COOLING_TOWER_RELATIONS.find(item => item.id === "eq_ct_coc");
    assert.ok(relation);
    assert.equal(relation.baseFormula, "COC = 1 + m_evap / (m_bd + m_drift)");
    const drift = COOLING_TOWER_RELATIONS.find(item => item.id === "eq_ct_drift");
    assert.equal(drift.baseFormula, "m_drift = f_drift * m_w");
    assert.ok(relation.nodes.includes("m_drift"));
});
test("cooling-tower sample selection remains defined at both random-source endpoints", () => {
    for (const mode of ["SI", "US", "MIXED"]) {
        for (const endpoint of [-1, 1]) {
            let system;
            try {
                system = createCoolingTowerSystem({ sys: mode, rng: () => endpoint });
            }
            catch (error) {
                throw new Error(`${mode} endpoint=${endpoint}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
            }
            for (const [key, value] of Object.entries(system)) {
                if (typeof value === "number")
                    assert.ok(Number.isFinite(value), `${mode} endpoint=${endpoint}: ${key} must be finite`);
            }
            assert.ok(system.m_bd >= 0, `${mode} endpoint=${endpoint}: blowdown must be non-negative`);
            close(system.COC, 1 + system.m_evap / (system.m_bd + system.m_drift), `${mode} endpoint=${endpoint}: achieved COC`);
            close(system.m_mu, system.m_evap + system.m_bd + system.m_drift, `${mode} endpoint=${endpoint}: make-up balance`);
        }
    }
});
