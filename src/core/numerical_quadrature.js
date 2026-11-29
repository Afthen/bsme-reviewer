/**
 * src/core/numerical_quadrature.js
 * Reusable composite quadrature rules for uniformly spaced numerical samples.
 */

export const QUADRATURE_RULES = Object.freeze({
  trapezoidal: Object.freeze({
    id: "trapezoidal",
    name: "Composite Trapezoidal Rule",
    minimumIntervals: 1,
    intervalMultiple: 1,
    scaleNumerator: 1,
    scaleDenominator: 1
  }),
  simpson_1_3: Object.freeze({
    id: "simpson_1_3",
    name: "Composite Simpson's 1/3 Rule",
    minimumIntervals: 2,
    intervalMultiple: 2,
    scaleNumerator: 1,
    scaleDenominator: 3
  }),
  simpson_3_8: Object.freeze({
    id: "simpson_3_8",
    name: "Composite Simpson's 3/8 Rule",
    minimumIntervals: 3,
    intervalMultiple: 3,
    scaleNumerator: 3,
    scaleDenominator: 8
  }),
  boole: Object.freeze({
    id: "boole",
    name: "Composite Boole's Rule",
    minimumIntervals: 4,
    intervalMultiple: 4,
    scaleNumerator: 2,
    scaleDenominator: 45
  })
});

function resolveRule(method) {
  const rule = QUADRATURE_RULES[method];
  if (!rule) {
    throw new RangeError("Unknown quadrature method [" + method + "].");
  }
  return rule;
}

export function quadratureCoefficients(method, intervalCount) {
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

  const coefficients = Array(intervalCount + 1).fill(0);
  if (method === "trapezoidal") {
    coefficients[0] = 0.5;
    coefficients[intervalCount] = 0.5;
    for (let i = 1; i < intervalCount; i++) coefficients[i] = 1;
  } else if (method === "simpson_1_3") {
    coefficients[0] = 1;
    coefficients[intervalCount] = 1;
    for (let i = 1; i < intervalCount; i++) {
      coefficients[i] = i % 2 === 0 ? 2 : 4;
    }
  } else if (method === "simpson_3_8") {
    coefficients[0] = 1;
    coefficients[intervalCount] = 1;
    for (let i = 1; i < intervalCount; i++) {
      coefficients[i] = i % 3 === 0 ? 2 : 3;
    }
  } else if (method === "boole") {
    const panel = [7, 32, 12, 32, 7];
    for (let start = 0; start < intervalCount; start += 4) {
      for (let offset = 0; offset < panel.length; offset++) {
        coefficients[start + offset] += panel[offset];
      }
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

export function integrateUniform(values, step, method) {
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
    weightedSum += rule.coefficients[i] * values[i];
  }
  return step * rule.scaleNumerator / rule.scaleDenominator * weightedSum;
}
