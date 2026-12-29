import test from "node:test";
import assert from "node:assert/strict";
import { classifyAnswer } from "../src/ui/problem/problem_view.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
test("dimensioned answers require the exact requested registered unit frame", () => {
    assert.equal(classifyAnswer(100, 100, 1e-9, "mm", DIMENSIONS.LENGTH, "mm"), "correct");
    assert.equal(classifyAnswer(10, 100, 1e-9, "mm", DIMENSIONS.LENGTH, "cm"), "incorrect");
    assert.equal(classifyAnswer(100, 100, 1e-9, "mm", DIMENSIONS.LENGTH, ""), "incorrect");
    assert.equal(classifyAnswer(373.15, 373.15, 1e-9, "K", DIMENSIONS.TEMPERATURE, "°C"), "incorrect");
    assert.equal(classifyAnswer(100, 100, 1e-9, "mm", DIMENSIONS.LENGTH, "kg"), "incorrect");
    assert.equal(classifyAnswer(100, 100, 1e-9, "MPa", { M: -1, L: -1, T: -2 }, "N/mm^2"), "incorrect");
});
test("affine temperature frame remains strict even when converted values coincide", () => {
    assert.equal(classifyAnswer(0, 273.15, 1e-9, "K", DIMENSIONS.TEMPERATURE, "°C"), "incorrect");
    assert.equal(classifyAnswer(273.15, 273.15, 1e-9, "K", DIMENSIONS.TEMPERATURE, "K"), "correct");
    assert.equal(classifyAnswer(273.15, 273.15, 1e-9, "K", DIMENSIONS.TEMPERATURE, "Kelvin"), "correct");
    assert.equal(classifyAnswer(10, 10, 1e-9, "ΔK", DIMENSIONS.TEMPERATURE, "Δ°C"), "incorrect");
});
test("dimensionless ratio and percentage equivalence remains partial rather than fully correct", () => {
    assert.equal(classifyAnswer(0.65, 65, 1e-9, "%", {}, "ratio"), "equivalent-unit");
    assert.equal(classifyAnswer(0.65, 65, 1e-9, "%", {}, ""), "equivalent-unit");
    assert.equal(classifyAnswer(65, 0.65, 1e-9, "ratio", {}, "%"), "equivalent-unit");
    assert.equal(classifyAnswer(65, 65, 1e-9, "%", {}, "%"), "correct");
    assert.equal(classifyAnswer(0.65, 0.65, 1e-9, "ratio", {}, ""), "correct");
    assert.equal(classifyAnswer(0.5, 65, 1e-9, "%", {}, "ratio"), "incorrect");
});
test("unitless dimensioned numeric coincidence is never inferred as an alternate unit", () => {
    assert.equal(classifyAnswer(1, 1000, 1e-9, "mm", DIMENSIONS.LENGTH, ""), "incorrect");
    assert.equal(classifyAnswer(1, 1, 1e-9, "mm", DIMENSIONS.LENGTH, ""), "incorrect");
});
