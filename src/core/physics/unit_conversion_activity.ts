/**
 * Registry-backed unit-conversion exercise generation.
 *
 * Candidate pairs come only from selectable registered unit forms. Dimensional,
 * quantity-kind, affine-temperature, and scale semantics are delegated to the
 * canonical unit model; this module contains no conversion constants.
 */
import { getCategories, buildConversion, isRegisteredUnitChoice } from "@core/physics/unit_catalog.js";
import type { ConversionSuccess } from "@core/physics/unit_catalog.js";
import type { DimensionVector, UnitAtomBag } from "@cas/units/definitions.js";
import {
  getUnitAtomBag,
  areQuantityKindsCompatible,
  convertUnitValue
} from "@cas/units/index.js";

export interface UnitConversionPair {
  readonly fromUnit: string;
  readonly toUnit: string;
  readonly dimension: DimensionVector;
  readonly quantityKind: string;
  readonly conversionKind: ConversionSuccess["kind"];
}

export interface UnitConversionOptions {
  seed?: string | number;
  values?: readonly number[];
}

export interface UnitConversionExercise {
  readonly id: string;
  readonly fromUnit: string;
  readonly toUnit: string;
  readonly value: number;
  readonly expectedValue: number;
  readonly dimension: DimensionVector;
  readonly quantityKind: string;
  readonly conversion: ConversionSuccess;
}

export type UnitConversionGradeResult =
  | { status: "invalid"; correct: false }
  | { status: "correct"; correct: true; expectedValue: number; tolerance: number }
  | { status: "incorrect"; correct: false; expectedValue: number; tolerance: number };

const SAMPLE_VALUES: readonly number[] = Object.freeze([1, 2, 5, 10, 20, 25, 50, 100, 250, 500, 1000]);
const MIN_RESULT_MAGNITUDE = 1e-5;
const MAX_RESULT_MAGNITUDE = 1e8;
let cachedPairs: readonly UnitConversionPair[] | null = null;

function createRandom(seed: string | number): () => number {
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

function registeredUnits(): string[] {
  const units = new Set<string>();
  for (const category of getCategories()) {
    for (const entry of category.entries || []) {
      if (entry?.unit && isRegisteredUnitChoice(entry.unit)) units.add(entry.unit);
    }
  }
  return [...units];
}

export function getUnitConversionPairs(): UnitConversionPair[] {
  if (cachedPairs) return cachedPairs.map(pair => ({ ...pair }));
  const descriptors: Array<{ unit: string; bag: UnitAtomBag }> = registeredUnits()
    .map(unit => ({ unit, bag: getUnitAtomBag(unit) }))
    .filter(({ bag }) => !bag.isUnknown);
  const pairs: UnitConversionPair[] = [];

  for (const from of descriptors) {
    for (const to of descriptors) {
      if (from.unit === to.unit) continue;
      const a = from.bag, b = to.bag;
      if (a.kind !== b.kind ||
          !areQuantityKindsCompatible(a.quantityKind, b.quantityKind) ||
          Object.keys(a.dimMap).length !== Object.keys(b.dimMap).length ||
          Object.entries(a.dimMap).some(([dimension, power]) => b.dimMap[dimension] !== power) ||
          (Math.abs(a.scale - b.scale) <= 1e-12 && Math.abs(a.offset - b.offset) <= 1e-12)) {
        continue;
      }

      const conversion = buildConversion(from.unit, to.unit, 1);
      if (!conversion.ok || conversion.canonical !== true) continue;
      pairs.push({
        fromUnit: from.unit,
        toUnit: to.unit,
        dimension: a.dimMap,
        quantityKind: a.quantityKind,
        conversionKind: conversion.kind
      });
    }
  }

  cachedPairs = Object.freeze(pairs.map(pair => Object.freeze({ ...pair })));
  return pairs.map(pair => ({ ...pair }));
}

export function generateUnitConversionExercise({ seed = "unit-conversion", values = SAMPLE_VALUES }: UnitConversionOptions = {}): UnitConversionExercise {
  if (!Array.isArray(values) || values.length === 0 ||
      values.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new TypeError("Unit-conversion sample values must be positive finite numbers.");
  }
  const pairs = getUnitConversionPairs();
  if (pairs.length === 0) throw new Error("No compatible registered unit-conversion pairs are available.");

  const random = createRandom(seed);
  const start = Math.floor(random() * pairs.length);
  for (let offset = 0; offset < pairs.length; offset++) {
    const pairIndex = (start + offset) % pairs.length;
    const pair = pairs[pairIndex];
    if (!pair) continue;
    const valueStart = Math.floor(random() * values.length);
    for (let attempt = 0; attempt < values.length; attempt++) {
      const valueIndex = (valueStart + attempt) % values.length;
      const value = values[valueIndex];
      if (value === undefined) continue;
      let expectedValue: number;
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

export function gradeUnitConversionAnswer(
  exercise: Pick<UnitConversionExercise, "expectedValue"> | null | undefined,
  submittedValue: number
): UnitConversionGradeResult {
  if (!exercise || !Number.isFinite(exercise.expectedValue) || !Number.isFinite(submittedValue)) {
    return { status: "invalid", correct: false };
  }
  const tolerance = Math.max(1e-9, Math.abs(exercise.expectedValue) * 1e-3);
  const correct = Math.abs(submittedValue - exercise.expectedValue) <= tolerance;
  if (correct) {
    return { status: "correct", correct: true, expectedValue: exercise.expectedValue, tolerance };
  }
  return { status: "incorrect", correct: false, expectedValue: exercise.expectedValue, tolerance };
}
