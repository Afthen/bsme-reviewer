import test from "node:test";
import assert from "node:assert/strict";
import {
  getUnitConversionPairs,
  generateUnitConversionExercise,
  gradeUnitConversionAnswer
} from "../src/core/unit_conversion_activity.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { buildConversion } from "../src/core/unit_catalog.js";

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
