import test from "node:test";
import assert from "node:assert/strict";
import { MASTERY_TEMP_HIGH_K, MASTERY_TEMP_LOW_K, blackbodyLinearRgb, getMasteryOklab, getOklabMasteryColor, masteryToKelvin } from "../src/ui/mastery/mastery_colors.js";
test("mastery color path is finite, gamut-bounded, and monotonically warm-to-white", () => {
    let previousKelvin = -Infinity;
    for (let index = 0; index <= 100; index += 1) {
        const mastery = index / 100;
        const kelvin = masteryToKelvin(mastery);
        assert.ok(Number.isFinite(kelvin));
        assert.ok(kelvin >= MASTERY_TEMP_LOW_K && kelvin <= MASTERY_TEMP_HIGH_K);
        assert.ok(kelvin > previousKelvin);
        previousKelvin = kelvin;
        const rgb = blackbodyLinearRgb(kelvin);
        assert.equal(rgb.length, 3);
        assert.ok(rgb.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));
        assert.ok(Math.abs(Math.max(...rgb) - 1) < 1e-12);
        const lab = getMasteryOklab(mastery);
        assert.equal(lab.length, 3);
        assert.ok(lab.every(channel => Number.isFinite(channel)));
        assert.match(getOklabMasteryColor(mastery), /^oklab\(-?\d+\.\d{5} -?\d+\.\d{5} -?\d+\.\d{5}\)$/);
    }
    assert.equal(masteryToKelvin(0), MASTERY_TEMP_LOW_K);
    assert.equal(masteryToKelvin(1), MASTERY_TEMP_HIGH_K);
    assert.equal(masteryToKelvin(-1), masteryToKelvin(0));
    assert.equal(masteryToKelvin(2), masteryToKelvin(1));
    assert.equal(masteryToKelvin(Number.NaN), masteryToKelvin(0));
});
