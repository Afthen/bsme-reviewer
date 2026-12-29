import test from "node:test";
import assert from "node:assert/strict";
import { HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS, SPUR_GEAR_SYNTHETIC_ASSUMPTIONS } from "../src/topics/machine_design/common/gear_design_assumptions.js";
import { lookupLewisFormFactor, minimumFullDepthPinionTeeth } from "../src/topics/machine_design/common/gear_form_factors.js";
test("synthetic gear assumptions are immutable, explicit SI values", () => {
    assert.deepEqual(SPUR_GEAR_SYNTHETIC_ASSUMPTIONS, { S_n_MPa: 250, k_f: 1.45, K_w_MPa: 0.55 });
    assert.deepEqual(HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS, { s_MPa: 140, k_f: 1.45, K_w_MPa: 0.55 });
    assert.ok(Object.isFrozen(SPUR_GEAR_SYNTHETIC_ASSUMPTIONS));
    assert.ok(Object.isFrozen(HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS));
});
test("minimum full-depth pinion teeth follows the pressure-angle relation", () => {
    for (const angle of [14.5, 20, 25, 30].map(value => value * Math.PI / 180)) {
        assert.equal(minimumFullDepthPinionTeeth(angle), Math.ceil(2 / Math.sin(angle) ** 2));
    }
    assert.equal(minimumFullDepthPinionTeeth("0.5235987755982988"), 9);
    assert.throws(() => minimumFullDepthPinionTeeth(0), /Pressure angle/);
    assert.throws(() => minimumFullDepthPinionTeeth(Math.PI / 2), /Pressure angle/);
});
test("Lewis factors use exact table values and linear interpolation", () => {
    assert.equal(lookupLewisFormFactor(14.5, 16), 0.255);
    assert.equal(lookupLewisFormFactor(20, 20), 0.320);
    assert.equal(lookupLewisFormFactor(20, 21), 0.325);
    assert.equal(lookupLewisFormFactor(14.5, 16.5), 0.2595);
    assert.equal(lookupLewisFormFactor("20", "20"), 0.320);
});
test("Lewis factor lookup rejects unsupported angles and below-table tooth counts", () => {
    assert.throws(() => lookupLewisFormFactor(25, 20), /Unsupported Lewis pressure angle/);
    assert.throws(() => lookupLewisFormFactor(20, 15), /below the tabulated range/);
    assert.throws(() => lookupLewisFormFactor(20, Number.NaN), /below the tabulated range/);
});
test("Lewis factor lookup uses the stated rack-limit values beyond the finite table", () => {
    assert.equal(lookupLewisFormFactor(14.5, 400), 0.390);
    assert.equal(lookupLewisFormFactor(20, 400), 0.484);
});
