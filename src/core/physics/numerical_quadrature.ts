/**
 * src/core/physics/numerical_quadrature.js
 * Descriptor-driven composite quadrature for uniformly spaced numerical samples.
 */

export const QUADRATURE_METHODS = ["simpson_1_3", "trapezoidal", "simpson_3_8", "boole"] as const;
export type QuadratureMethod = typeof QUADRATURE_METHODS[number];

interface QuadratureRule {
  readonly id: QuadratureMethod;
  readonly name: string;
  readonly minimumIntervals: number;
  readonly intervalMultiple: number;
  readonly scaleNumerator: number;
  readonly scaleDenominator: number;
  readonly panelWeights: readonly number[];
}

export interface QuadratureCoefficients {
  readonly method: QuadratureMethod;
  readonly intervalCount: number;
  readonly scaleNumerator: number;
  readonly scaleDenominator: number;
  readonly coefficients: readonly number[];
}

export const QUADRATURE_RULES: Readonly<Record<QuadratureMethod, QuadratureRule>> = Object.freeze({
  simpson_1_3: Object.freeze({
    id: "simpson_1_3",
    name: "Composite Simpson's 1/3 Rule",
    minimumIntervals: 2,
    intervalMultiple: 2,
    scaleNumerator: 1,
    scaleDenominator: 3,
    panelWeights: Object.freeze([1, 4, 1])
  }),
  trapezoidal: Object.freeze({
    id: "trapezoidal",
    name: "Composite Trapezoidal Rule",
    minimumIntervals: 1,
    intervalMultiple: 1,
    scaleNumerator: 1,
    scaleDenominator: 1,
    panelWeights: Object.freeze([0.5, 0.5])
  }),
  simpson_3_8: Object.freeze({
    id: "simpson_3_8",
    name: "Composite Simpson's 3/8 Rule",
    minimumIntervals: 3,
    intervalMultiple: 3,
    scaleNumerator: 3,
    scaleDenominator: 8,
    panelWeights: Object.freeze([1, 3, 3, 1])
  }),
  boole: Object.freeze({
    id: "boole",
    name: "Composite Boole's Rule",
    minimumIntervals: 4,
    intervalMultiple: 4,
    scaleNumerator: 2,
    scaleDenominator: 45,
    panelWeights: Object.freeze([7, 32, 12, 32, 7])
  })
});

function greatestCommonDivisor(a: number, b: number): number {
  let left = a;
  let right = b;
  while (right !== 0) {
    const remainder = left % right;
    left = right;
    right = remainder;
  }
  return left;
}

function leastCommonMultiple(a: number, b: number): number {
  const result = a / greatestCommonDivisor(a, b) * b;
  if (!Number.isSafeInteger(result)) {
    throw new RangeError("The combined quadrature interval multiple exceeds safe integer precision.");
  }
  return result;
}

export const DEFAULT_QUADRATURE_METHOD: QuadratureMethod = QUADRATURE_METHODS[0];

export function commonQuadratureIntervalMultiple(): number {
  return Object.values(QUADRATURE_RULES).reduce((multiple, rule) => {
    return leastCommonMultiple(
      leastCommonMultiple(multiple, rule.intervalMultiple),
      rule.minimumIntervals
    );
  }, 1);
}

function resolveRule(method: string): QuadratureRule {
  const rule = Object.hasOwn(QUADRATURE_RULES, method) ? QUADRATURE_RULES[method as QuadratureMethod] : undefined;
  if (!rule) {
    throw new RangeError("Unknown quadrature method [" + method + "].");
  }
  return rule;
}

export function quadratureCoefficients(method: QuadratureMethod, intervalCount: number): QuadratureCoefficients {
  const rule = resolveRule(method);
  if (!Number.isSafeInteger(intervalCount) || intervalCount < rule.minimumIntervals) {
    throw new RangeError(
      rule.name + " requires at least " + rule.minimumIntervals + " intervals."
    );
  }
  if (intervalCount % rule.intervalMultiple !== 0) {
    throw new RangeError(
      rule.name + " requires an interval count divisible by " + rule.intervalMultiple + "."
    );
  }
  if (!Number.isSafeInteger(rule.intervalMultiple) || rule.intervalMultiple < 1 ||
      !Number.isSafeInteger(rule.minimumIntervals) || rule.minimumIntervals < 1 ||
      !Number.isFinite(rule.scaleNumerator) || rule.scaleNumerator <= 0 ||
      !Number.isFinite(rule.scaleDenominator) || rule.scaleDenominator <= 0 ||
      !Array.isArray(rule.panelWeights) ||
      rule.panelWeights.length !== rule.intervalMultiple + 1 ||
      rule.panelWeights.some(weight => !Number.isFinite(weight))) {
    throw new TypeError("Quadrature rule [" + method + "] has an invalid panel-weight descriptor.");
  }

  const coefficients = Array(intervalCount + 1).fill(0);
  for (let start = 0; start < intervalCount; start += rule.intervalMultiple) {
    for (let offset = 0; offset < rule.panelWeights.length; offset++) {
      const current = coefficients[start + offset];
      const weight = rule.panelWeights[offset];
      if (current === undefined || weight === undefined) throw new RangeError("Quadrature panel index exceeded its descriptor.");
      coefficients[start + offset] = current + weight;
    }
  }

  return Object.freeze({
    method,
    intervalCount,
    scaleNumerator: rule.scaleNumerator,
    scaleDenominator: rule.scaleDenominator,
    coefficients: Object.freeze(coefficients)
  });
}

/**
 * Build a solver formula using the same composite-rule coefficients as integrateUniform.
 * This keeps authored profile equations and independent numerical ground truth aligned.
 */
export function uniformQuadratureFormula(sampleVariables: readonly string[], spacingVariable: string, method: QuadratureMethod, resultVariable: string): string {
  if (!Array.isArray(sampleVariables) || sampleVariables.length < 2 ||
      sampleVariables.some(value => typeof value !== "string" || !/^[A-Za-z][A-Za-z0-9_]*$/.test(value))) {
    throw new TypeError("Quadrature formula samples must be at least two canonical variable keys.");
  }
  if (typeof spacingVariable !== "string" || !/^[A-Za-z][A-Za-z0-9_]*$/.test(spacingVariable) ||
      typeof resultVariable !== "string" || !/^[A-Za-z][A-Za-z0-9_]*$/.test(resultVariable)) {
    throw new TypeError("Quadrature formula result and spacing must be canonical variable keys.");
  }
  const rule = quadratureCoefficients(method, sampleVariables.length - 1);
  const terms = rule.coefficients
    .map((coefficient, index) => coefficient === 0 ? null :
      (coefficient === 1 ? sampleVariables[index] : coefficient + " * " + sampleVariables[index]))
    .filter((term): term is string => term !== null);
  const numerator = rule.scaleNumerator === 1 ? "" : rule.scaleNumerator + " * ";
  const denominator = rule.scaleDenominator === 1 ? "" : " / " + rule.scaleDenominator;
  return resultVariable + " = " + numerator + spacingVariable + denominator + " * (" + terms.join(" + ") + ")";
}

export function integrateUniform(values: readonly number[], step: number, method: QuadratureMethod): number {
  if (!Array.isArray(values) || values.length < 2) {
    throw new TypeError("Numerical integration requires at least two sample values.");
  }
  if (!Number.isFinite(step) || step <= 0) {
    throw new RangeError("Uniform sample spacing must be a positive finite number.");
  }
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) {
      throw new TypeError("Sample " + i + " must be a finite number.");
    }
  }

  const rule = quadratureCoefficients(method, values.length - 1);
  let weightedSum = 0;
  for (let i = 0; i < values.length; i++) {
    const coefficient = rule.coefficients[i];
    const value = values[i];
    if (coefficient === undefined || value === undefined) throw new RangeError("Quadrature coefficient and sample counts do not match.");
    weightedSum += coefficient * value;
  }
  return step * rule.scaleNumerator / rule.scaleDenominator * weightedSum;
}

/**
 * Bounds the geometric interval-count tail used by generated time-series topics.
 * Two common-multiple blocks preserve limited variation while preventing unbounded
 * relation-graph expansion during problem generation.
 */
export const MAX_PROBLEM_GENERATION_INTERVAL_BLOCKS = 2;

export function sampleBoundedQuadratureIntervalCount(rng: () => number = Math.random): number {
  if (typeof rng !== "function") {
    throw new TypeError("Quadrature interval sampler must be a function.");
  }
  const sample = rng();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError("Quadrature interval sampler must return a finite value in [0, 1).");
  }
  const geometricBlocks = 1 + Math.floor(Math.log1p(-sample) / Math.log(0.5));
  const boundedBlocks = Math.min(MAX_PROBLEM_GENERATION_INTERVAL_BLOCKS, Math.max(1, geometricBlocks));
  const intervalCount = commonQuadratureIntervalMultiple() * boundedBlocks;
  if (!Number.isSafeInteger(intervalCount)) {
    throw new RangeError("The sampled quadrature interval count exceeds safe integer precision.");
  }
  return intervalCount;
}
