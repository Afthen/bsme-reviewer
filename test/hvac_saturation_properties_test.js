import test from "node:test";
import assert from "node:assert/strict";
import { saturationPressurePa, dewFrostPointFromPressurePa } from "../src/topics/hvac/common/saturation_pressure.js";
test("Hyland-Wexler forward property matches independent ice and liquid reference points", () => {
    const iceMinusOne = saturationPressurePa(272.15, "ice");
    const waterAtZero = saturationPressurePa(273.15, "liquid");
    const waterAtThirtyEight = saturationPressurePa(311.15, "liquid");
    const waterAtForty = saturationPressurePa(313.15, "liquid");
    assert.ok(Math.abs(iceMinusOne - 562.67) < 0.1, "−1°C ice saturation reference");
    assert.ok(Math.abs(waterAtZero - 611.213) < 0.01, "0°C liquid-water saturation reference");
    assert.ok(Math.abs(waterAtThirtyEight - 6632.37) / 6632.37 < 0.0002, "38°C liquid-water reference agrees with independent IAPWS-IF97 within the published correlation tolerance");
    assert.ok(Math.abs(waterAtForty - 7384.4) / 7384.4 < 0.0002, "40°C liquid-water reference agrees with IAPWS within the published correlation tolerance");
});
test("ice/liquid branches meet at the declared 0°C phase boundary", () => {
    const ice = saturationPressurePa(273.15, "ice");
    const liquid = saturationPressurePa(273.15, "liquid");
    const relativeGap = Math.abs(liquid - ice) / liquid;
    assert.ok(relativeGap < 0.0001, "phase-branch discontinuity must remain below 0.01%");
    assert.equal(saturationPressurePa(273.15), liquid, "auto selects liquid water at exactly 0°C");
    assert.ok(saturationPressurePa(273.14) < ice, "auto selects the ice branch below freezing");
});
test("inverse property returns liquid dew point, ice frost point, and an explicit shared boundary", () => {
    for (const [temperatureK, phase] of [[272.15, "ice"], [313.15, "liquid"]]) {
        const pressure = saturationPressurePa(temperatureK, phase);
        const inverse = dewFrostPointFromPressurePa(pressure);
        assert.equal(inverse.phase, phase);
        assert.ok(Math.abs(inverse.temperatureK - temperatureK) < 1e-7);
        assert.ok(Math.abs(inverse.residualPa) <= 1e-6);
    }
    const iceAtZero = saturationPressurePa(273.15, "ice");
    const waterAtZero = saturationPressurePa(273.15, "liquid");
    const boundary = dewFrostPointFromPressurePa((iceAtZero + waterAtZero) / 2);
    assert.equal(boundary.phase, "boundary");
    assert.equal(boundary.temperatureK, 273.15);
});
test("phase and inverse ranges fail closed outside the published ASHRAE domain", () => {
    assert.doesNotThrow(() => saturationPressurePa(173.15, "ice"));
    assert.doesNotThrow(() => saturationPressurePa(473.15, "liquid"));
    assert.throws(() => saturationPressurePa(173.149, "ice"), RangeError);
    assert.throws(() => saturationPressurePa(473.151, "liquid"), RangeError);
    assert.throws(() => saturationPressurePa(170, "ice"), RangeError);
    assert.throws(() => saturationPressurePa(474, "liquid"), RangeError);
    assert.throws(() => saturationPressurePa(273.15, "steam"), RangeError);
    assert.throws(() => dewFrostPointFromPressurePa(0), RangeError);
    assert.throws(() => dewFrostPointFromPressurePa(1e-9), RangeError);
    assert.throws(() => dewFrostPointFromPressurePa(2e6), RangeError);
});
