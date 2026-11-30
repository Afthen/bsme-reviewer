/**
 * Registry-backed unit-conversion exercise generation.
 *
 * Candidate pairs come only from selectable registered unit forms. Dimensional,
 * quantity-kind, affine-temperature, and scale semantics are delegated to the
 * canonical unit model; this module contains no conversion constants.
 */
import { getCategories, buildConversion, isRegisteredUnitChoice } from "./unit_catalog.js";
import {
  getUnitAtomBag,
  areQuantityKindsCompatible,
  convertUnitValue
} from "../cas/units/index.js";

const SAMPLE_VALUES = Object.freeze([1, 2, 5, 10, 20, 25, 50, 100, 250, 500, 1000]);
const MIN_RESULT_MAGNITUDE = 1e-5;
const MAX_RESULT_MAGNITUDE = 1e8;
let cachedPairs = null;

function createRandom(seed) {
  let state = 2166136261;
  for (const char of String(seed ?? "unit-conversion")) {
    state ^= char.charCodeAt(0);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function registeredUnits() {
  const units = new Set();
  for (const category of getCategories()) {
    for (const entry of category.entries || []) {
      if (entry?.unit && isRegisteredUnitChoice(entry.unit)) units.add(entry.unit);
    }
  }
  return [...units];
}

export function getUnitConversionPairs() {
  if (cachedPairs) return cachedPairs.map(pair => ({ ...pair }));
  const units = registeredUnits();
  const pairs = [];

  for (const fromUnit of units) {
    const from = getUnitAtomBag(fromUnit);
    if (from.isUnknown) continue;
    for (const toUnit of units) {
      if (fromUnit === toUnit) continue;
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
      if (!conversion.ok || conversion.canonical !== true) continue;
      pairs.push({
        fromUnit,
        toUnit,
        dimension: from.dimMap,
        quantityKind: from.quantityKind,
        conversionKind: conversion.kind
      });
    }
  }

  cachedPairs = Object.freeze(pairs.map(pair => Object.freeze({ ...pair })));
  return pairs.map(pair => ({ ...pair }));
}

export function generateUnitConversionExercise({ seed = "unit-conversion", values = SAMPLE_VALUES } = {}) {
  if (!Array.isArray(values) || values.length === 0 ||
      values.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new TypeError("Unit-conversion sample values must be positive finite numbers.");
  }
  const pairs = getUnitConversionPairs();
  if (pairs.length === 0) throw new Error("No compatible registered unit-conversion pairs are available.");

  const random = createRandom(seed);
  const start = Math.floor(random() * pairs.length);
  for (let offset = 0; offset < pairs.length; offset++) {
    const pair = pairs[(start + offset) % pairs.length];
    const valueStart = Math.floor(random() * values.length);
    for (let attempt = 0; attempt < values.length; attempt++) {
      const value = values[(valueStart + attempt) % values.length];
      let expectedValue;
      try {
        expectedValue = convertUnitValue(value, pair.fromUnit, pair.toUnit);
      } catch {
        continue;
      }
      const magnitude = Math.abs(expectedValue);
      if (!Number.isFinite(expectedValue) ||
          (magnitude !== 0 && (magnitude < MIN_RESULT_MAGNITUDE || magnitude > MAX_RESULT_MAGNITUDE))) {
        continue;
      }
      const conversion = buildConversion(pair.fromUnit, pair.toUnit, value);
      if (!conversion.ok || conversion.canonical !== true) continue;
      return Object.freeze({
        id: `unit-conversion:${String(seed)}`,
        fromUnit: pair.fromUnit,
        toUnit: pair.toUnit,
        value,
        expectedValue,
        dimension: { ...pair.dimension },
        quantityKind: pair.quantityKind,
        conversion
      });
    }
  }
  throw new Error("Could not find a readable conversion exercise from the registered unit pairs.");
}

export function gradeUnitConversionAnswer(exercise, submittedValue) {
  if (!exercise || !Number.isFinite(exercise.expectedValue) || !Number.isFinite(submittedValue)) {
    return { status: "invalid", correct: false };
  }
  const tolerance = Math.max(1e-9, Math.abs(exercise.expectedValue) * 1e-3);
  const correct = Math.abs(submittedValue - exercise.expectedValue) <= tolerance;
  return {
    status: correct ? "correct" : "incorrect",
    correct,
    expectedValue: exercise.expectedValue,
    tolerance
  };
}
