import test from "node:test";
import assert from "node:assert/strict";
import { getUnitConversionPairs, generateUnitConversionExercise, gradeUnitConversionAnswer } from "../src/core/physics/unit_conversion_activity.js";
import { convertUnitValue, getUnitAtomBag, areQuantityKindsCompatible } from "../src/cas/units/index.js";
import { buildConversion, getCategories, isRegisteredUnitChoice } from "../src/core/physics/unit_catalog.js";
test("precomputed unit descriptors preserve the exhaustive canonical pair inventory", () => {
    const units = new Set();
    for (const category of getCategories()) {
        for (const entry of category.entries || []) {
            if (entry?.unit && isRegisteredUnitChoice(entry.unit))
                units.add(entry.unit);
        }
    }
    const expected = [];
    for (const fromUnit of units) {
        const from = getUnitAtomBag(fromUnit);
        if (from.isUnknown)
            continue;
        for (const toUnit of units) {
            if (fromUnit === toUnit)
                continue;
            const to = getUnitAtomBag(toUnit);
            if (to.isUnknown ||
                from.kind !== to.kind ||
                !areQuantityKindsCompatible(from.quantityKind, to.quantityKind) ||
                Object.keys(from.dimMap).length !== Object.keys(to.dimMap).length ||
                Object.entries(from.dimMap).some(([dimension, power]) => to.dimMap[dimension] !== power) ||
                (Math.abs(from.scale - to.scale) <= 1e-12 && Math.abs(from.offset - to.offset) <= 1e-12)) {
                continue;
            }
            const conversion = buildConversion(fromUnit, toUnit, 1);
            if (!conversion.ok || conversion.canonical !== true)
                continue;
            expected.push({
                fromUnit,
                toUnit,
                dimension: from.dimMap,
                quantityKind: from.quantityKind,
                conversionKind: conversion.kind
            });
        }
    }
    assert.deepEqual(getUnitConversionPairs(), expected);
});
test("unit conversion pairs come from compatible registered units", () => {
    const pairs = getUnitConversionPairs();
    assert.ok(pairs.length > 0);
    for (const pair of pairs.slice(0, 100)) {
        assert.notEqual(pair.fromUnit, pair.toUnit);
        const conversion = buildConversion(pair.fromUnit, pair.toUnit, 1);
        assert.equal(conversion.ok, true);
        assert.equal(conversion.canonical, true);
        assert.ok(Number.isFinite(convertUnitValue(1, pair.fromUnit, pair.toUnit)));
    }
});
test("unit conversion registry includes affine absolute-temperature conversions", () => {
    const pairs = getUnitConversionPairs();
    assert.ok(pairs.some(pair => pair.fromUnit === "°C" && pair.toUnit === "°F"));
    assert.ok(pairs.some(pair => pair.fromUnit === "°F" && pair.toUnit === "K"));
});
test("unit conversion exercise generation is reproducible and registry-backed", () => {
    const first = generateUnitConversionExercise({ seed: "board-exam-unit-practice" });
    const second = generateUnitConversionExercise({ seed: "board-exam-unit-practice" });
    assert.deepEqual(first, second);
    assert.notEqual(first.fromUnit, first.toUnit);
    assert.equal(first.conversion.ok, true);
    assert.equal(first.conversion.canonical, true);
    assert.equal(first.expectedValue, convertUnitValue(first.value, first.fromUnit, first.toUnit));
});
test("unit conversion answer grading uses relative and absolute tolerance", () => {
    const exercise = generateUnitConversionExercise({ seed: "unit-answer-grading" });
    assert.equal(gradeUnitConversionAnswer(exercise, exercise.expectedValue).status, "correct");
    assert.equal(gradeUnitConversionAnswer(exercise, exercise.expectedValue * 1.0005).status, "correct");
    assert.equal(gradeUnitConversionAnswer(exercise, exercise.expectedValue + Math.max(1, Math.abs(exercise.expectedValue))).status, "incorrect");
    assert.equal(gradeUnitConversionAnswer(exercise, Number.NaN).status, "invalid");
});
