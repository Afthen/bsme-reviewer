import test from "node:test";
import assert from "node:assert/strict";
import { convertUnitValue } from "../src/cas/units/index.js";
import { saturationPressurePa } from "../src/topics/hvac/common/saturation_pressure.js";
import { createBypassAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/system.js";
const close = (actual, expected, tolerance, message) => {
    assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected}, received ${actual}`);
};
test("bypass ADP enthalpy uses the phase-aware saturated-air property at 10°C and 101.325 kPa", () => {
    const tAdpK = convertUnitValue(10, "°C", "K");
    const servicePwsKPa = saturationPressurePa(tAdpK, "liquid") / 1000;
    close(servicePwsKPa, 1.228, 0.001, "10°C saturation-pressure reference");
    // Independent rounded steam-table reference and the repository's declared
    // psychrometric constants: W_s = 0.622 P_ws/(P_t-P_ws), then Air Properties h.
    const referencePwsKPa = 1.228;
    const totalPressureKPa = 101.325;
    const humidityRatio = 0.622 * referencePwsKPa / (totalPressureKPa - referencePwsKPa);
    const expectedEnthalpy = 1.0062 * 10 + humidityRatio * (2501 + 1.88 * 10);
    const si = createBypassAirSystem({ sys: "SI", rng: () => 0.2 });
    close(si.h_adp, expectedEnthalpy, 0.01, "SI saturated ADP enthalpy");
    assert.ok(Math.abs(si.h_adp - 30) > 0.6, "the old 30 kJ/kg literal must not survive as a saturated-air property");
    const us = createBypassAirSystem({ sys: "US", rng: () => 0.2 });
    close(convertUnitValue(us.h_adp, "Btu/lb_m", "kJ/kg"), expectedEnthalpy, 0.01, "US projection returns the same saturated ADP enthalpy");
    close(convertUnitValue(us.t_adp, "°F", "°C"), 10, 1e-9, "US projection preserves the ADP temperature");
    assert.equal(si._u.h_adp, "kJ/kg");
    assert.equal(us._u.h_adp, "Btu/lb_m");
});
