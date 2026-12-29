import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { buildProblemStatement } from "../src/core/problem/problem_statement.js";
function close(actual, expected, label) {
    const tolerance = Math.max(1e-10, Math.abs(expected) * 1e-8);
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
}
function inUnit(system, key, unit) {
    return convertUnitValue(system[key], system._u[key], unit);
}
function verifyDryerGroundTruth(system) {
    const mFeed = inUnit(system, "m_f", "kg/s");
    const mProduct = inUnit(system, "m_p", "kg/s");
    const mSolids = inUnit(system, "m_s", "kg/s");
    const mWater = inUnit(system, "m_w", "kg/s");
    const mAir = inUnit(system, "m_a", "kg/s");
    const wetInitial = inUnit(system, "M_w1", "%") / 100;
    const wetFinal = inUnit(system, "M_w2", "%") / 100;
    const X1 = wetInitial / (1 - wetInitial);
    const X2 = wetFinal / (1 - wetFinal);
    const W1 = inUnit(system, "W_1", "dimless");
    const W2 = inUnit(system, "W_2", "dimless");
    const v1 = inUnit(system, "v_1", "m^3/kg");
    const ta1 = inUnit(system, "t_a1", "°C");
    const ta2 = inUnit(system, "t_a2", "°C");
    const tEvap = inUnit(system, "t_evap", "°C");
    const cpa = inUnit(system, "c_pa", "kJ/kg-ΔK");
    const hfg = inUnit(system, "h_fg", "kJ/kg");
    close(inUnit(system, "X_1", "dimless"), X1, "initial dry-basis moisture");
    close(inUnit(system, "X_2", "dimless"), X2, "final dry-basis moisture");
    close(mSolids, mFeed * (1 - wetInitial), "bone-dry solids flow");
    close(mProduct, mSolids / (1 - wetFinal), "dried product flow");
    close(mWater, mFeed - mProduct, "evaporated water flow");
    close(mWater, mSolids * (X1 - X2), "dry-basis moisture balance");
    close(mAir, mWater / (W2 - W1), "drying air mass flow");
    close(inUnit(system, "V_a", "m^3/s"), mAir * v1, "entering air volume flow");
    close(inUnit(system, "Q_h", "kW"), mAir * cpa * (ta2 - ta1), "air heater heat input");
    close(tEvap, 38, "representative evaporation temperature");
    close(hfg, 2400, "rounded latent heat at 38°C");
    assert.ok(Math.abs(hfg - 2411) / 2411 <= 0.005, "latent heat must remain within 0.5% of the independent ASHRAE 38°C reference");
    close(inUnit(system, "Q_evap", "kW"), mWater * hfg, "evaporative heat load");
    close(inUnit(system, "eta_d", "%"), (inUnit(system, "Q_evap", "kW") / inUnit(system, "Q_h", "kW")) * 100, "dryer thermal efficiency");
}
function oneOf(value, candidates, label) {
    assert.ok(candidates.some(candidate => Math.abs(value - candidate) < 1e-8), `${label}: ${value} is not one of ${candidates.join(", ")}`);
}
test("industrial dryer preserves SI and US source cases while calculating all balances in SI", async () => {
    const topic = await loadTopic("hvac_dryers");
    assert.ok(topic, "dryer topic must be registered");
    const si = withSeededRandom(917, () => topic.createSystem({ sys: "SI" }));
    const us = withSeededRandom(917, () => topic.createSystem({ sys: "US" }));
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    close(si.M_w1, us.M_w1, "shared initial moisture selection");
    close(si.M_w2, us.M_w2, "shared final moisture selection");
    oneOf(si.m_f, [1, 1.5, 2], "SI wet feed source");
    oneOf(us.m_f, [100, 120, 150], "US wet feed source");
    close(si.v_1, 0.87, "SI source specific volume");
    close(us.v_1, 13.9, "US source specific volume");
    close(si.t_a1, 28, "SI source ambient temperature");
    close(us.t_a1, 80, "US source ambient temperature");
    close(si.t_evap, 38, "SI representative evaporation temperature");
    close(us.t_evap, convertUnitValue(38, "°C", "°F"), "US representative evaporation temperature");
    oneOf(si.t_a2, [85, 95, 105], "SI source heated temperature");
    oneOf(us.t_a2, [185, 200, 220], "US source heated temperature");
    close(si.c_pa, 1.0062, "SI source air specific heat");
    close(us.c_pa, 0.24, "US source air specific heat");
    close(si.h_fg, 2400, "SI source latent heat");
    close(us.h_fg, convertUnitValue(si.h_fg, "kJ/kg", "Btu/lb_m"), "US latent heat projected from canonical SI");
    assert.equal(si._u.m_f, "kg/s");
    assert.equal(us._u.m_f, "lb_m/min");
    assert.equal(si._u.V_a, "m^3/s");
    assert.equal(us._u.V_a, "cfm");
    assert.equal(si._u.t_a1, "°C");
    assert.equal(si._u.t_evap, "°C");
    assert.equal(us._u.t_evap, "°F");
    assert.equal(us._u.t_a1, "°F");
    assert.equal(si._u.c_pa, "kJ/kg-ΔK");
    assert.equal(us._u.c_pa, "Btu/(lb_m*Δ°F)");
    assert.equal(si._u.Q_h, "kW");
    assert.equal(us._u.Q_h, "Btu/min");
    verifyDryerGroundTruth(si);
    verifyDryerGroundTruth(us);
    const learnerStatement = buildProblemStatement(["t_a2", "t_evap", "h_fg"], ["Q_evap"], si, topic.varsDb, topic);
    assert.match(learnerStatement, /Heated Air Temperature/);
    assert.match(learnerStatement, /Representative Moisture Evaporation Temperature/);
    assert.match(learnerStatement, /Latent Heat at 38°C Representative Evaporation State/);
    assert.throws(() => topic.createSystem({ sys: "metric" }), RangeError);
});
test("industrial dryer discrete samples remain defined at both random-source endpoints", async () => {
    const topic = await loadTopic("hvac_dryers");
    assert.ok(topic);
    for (const sys of ["SI", "US"]) {
        for (const endpoint of [-1, 1]) {
            let system;
            try {
                system = topic.createSystem({ sys, rng: () => endpoint });
            }
            catch (error) {
                throw new Error(`${sys} endpoint=${endpoint}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
            }
            verifyDryerGroundTruth(system);
            for (const [key, value] of Object.entries(system)) {
                if (typeof value === "number")
                    assert.ok(Number.isFinite(value), `${sys} endpoint=${endpoint}: ${key} must be finite`);
            }
        }
    }
});
