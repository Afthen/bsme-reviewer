/**
 * Reusable proportionality templates for conceptual MCQs and numerical problems.
 *
 * One exponent model drives both outputs, preventing MCQ keys and worked
 * numerical solutions from drifting into separate formula implementations.
 */
export type ProportionalityFactor = Readonly<{
  variable: string;
  change: number;
  exponent: number;
}>;

export type ProportionalityTemplate = Readonly<{
  id: string;
  title: string;
  expression: string;
  factors: readonly ProportionalityFactor[];
}>;

export type ProportionalityProblem = Readonly<{
  template: ProportionalityTemplate;
  originalDependentValue: number;
  dependentMultiplier: number;
  finalDependentValue: number;
  solution: readonly string[];
}>;

export type ProportionalityMcq = Readonly<{
  id: string;
  q: string;
  options: readonly string[];
  answer: string;
  explanation: string;
}>;

function assertFinitePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + " must be a finite positive number.");
  }
}

function formatMultiplier(value: number): string {
  if (Math.abs(value - 1) < 1e-10) return "1";
  return Number(value.toPrecision(5)).toString();
}

function describeChange(value: number): string {
  if (Math.abs(value - 1) < 1e-10) return "unchanged";
  if (value > 1) return "increases to " + formatMultiplier(value) + " times its original value";
  return "decreases to " + formatMultiplier(value) + " times its original value";
}

function validateTemplate(template: ProportionalityTemplate): void {
  if (!template.id.trim() || !template.title.trim() || !template.expression.trim()) {
    throw new TypeError("A proportionality template requires an id, title and expression.");
  }
  if (template.factors.length === 0) throw new TypeError("A proportionality template requires at least one factor.");
  const names = new Set<string>();
  for (const factor of template.factors) {
    if (!factor.variable.trim() || names.has(factor.variable)) {
      throw new TypeError("Proportionality factor variable names must be non-empty and unique.");
    }
    names.add(factor.variable);
    assertFinitePositive(factor.change, "Change factor for " + factor.variable);
    if (!Number.isFinite(factor.exponent)) throw new RangeError("Exponent for " + factor.variable + " must be finite.");
  }
}

/** Direct, inverse, joint and combined proportionality all use the same model. */
export function solveProportionality(
  template: ProportionalityTemplate,
  originalDependentValue: number
): ProportionalityProblem {
  validateTemplate(template);
  assertFinitePositive(originalDependentValue, "Original dependent value");
  let multiplier = 1;
  const steps: string[] = [];
  for (const factor of template.factors) {
    const contribution = factor.change ** factor.exponent;
    if (!Number.isFinite(contribution) || contribution <= 0) {
      throw new RangeError("A proportionality factor produced an invalid contribution.");
    }
    multiplier *= contribution;
    steps.push(
      factor.variable + ": " + formatMultiplier(factor.change) +
      "^" + formatMultiplier(factor.exponent) + " = " + formatMultiplier(contribution)
    );
  }
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    throw new RangeError("The combined proportionality multiplier is invalid.");
  }
  const finalValue = originalDependentValue * multiplier;
  steps.push("Combined multiplier = " + formatMultiplier(multiplier));
  steps.push("Final value = " + formatMultiplier(originalDependentValue) +
    " × " + formatMultiplier(multiplier) + " = " + formatMultiplier(finalValue));
  return Object.freeze({
    template,
    originalDependentValue,
    dependentMultiplier: multiplier,
    finalDependentValue: finalValue,
    solution: Object.freeze(steps)
  });
}

/**
 * Generate an MCQ from the same model used by numerical problem generation.
 * Distractors encode common errors: treating every relation as direct,
 * reversing the complete result, or applying only the first changed variable.
 */
export function createProportionalityMcq(
  template: ProportionalityTemplate,
  originalDependentValue = 100
): ProportionalityMcq {
  const problem = solveProportionality(template, originalDependentValue);
  const correct = problem.dependentMultiplier;
  const first = template.factors[0];
  if (!first) throw new TypeError("A proportionality template requires a factor.");
  const candidates = [
    correct,
    template.factors.reduce((product, factor) => product * factor.change, 1),
    1 / correct,
    first.change ** first.exponent
  ];
  const unique = [...new Set(candidates.map(formatMultiplier))];
  let fallback = 0.5;
  while (unique.length < 4) {
    const candidate = formatMultiplier(fallback);
    if (!unique.includes(candidate)) unique.push(candidate);
    fallback /= 2;
  }
  const options = unique.slice(0, 4).map(value => value + "× the original value");
  const answer = formatMultiplier(correct) + "× the original value";
  const q = "For " + template.expression + ", the changed quantities are " +
    template.factors.map(factor => factor.variable + " × " + formatMultiplier(factor.change)).join(" and ") +
    ". By " + template.title.toLowerCase() + ", what is the new dependent quantity relative to its original value?";
  const explanation = template.factors.map(factor =>
    factor.variable + " contributes " + formatMultiplier(factor.change) + "^" +
    formatMultiplier(factor.exponent)
  ).join("; ") + ". Therefore the combined multiplier is " + formatMultiplier(correct) + ".";
  return Object.freeze({
    id: "proportionality_" + template.id,
    q,
    options: Object.freeze(options),
    answer,
    explanation
  });
}

export const PROPORTIONALITY_TEMPLATES = Object.freeze({
  direct: (variable = "x", change = 2): ProportionalityTemplate => Object.freeze({
    id: "direct_" + variable, title: "direct proportionality",
    expression: "y ∝ " + variable,
    factors: Object.freeze([{ variable, change, exponent: 1 }])
  }),
  inverse: (variable = "x", change = 2): ProportionalityTemplate => Object.freeze({
    id: "inverse_" + variable, title: "inverse proportionality",
    expression: "y ∝ 1/" + variable,
    factors: Object.freeze([{ variable, change, exponent: -1 }])
  }),
  joint: (first = "x", second = "z", firstChange = 2, secondChange = 3): ProportionalityTemplate => Object.freeze({
    id: "joint_" + first + "_" + second, title: "joint proportionality",
    expression: "y ∝ " + first + second,
    factors: Object.freeze([{ variable: first, change: firstChange, exponent: 1 }, { variable: second, change: secondChange, exponent: 1 }])
  }),
  powerLaw: (variable = "x", exponent = 2, change = 2): ProportionalityTemplate => Object.freeze({
    id: "power_" + variable + "_" + formatMultiplier(exponent),
    title: "power-law proportionality",
    expression: "y ∝ " + variable + "^" + formatMultiplier(exponent),
    factors: Object.freeze([{ variable, change, exponent }])
  }),
  combined: (first = "x", second = "z", firstChange = 2, secondChange = 3): ProportionalityTemplate => Object.freeze({
    id: "combined_" + first + "_" + second, title: "combined proportionality",
    expression: "y ∝ " + first + "/" + second,
    factors: Object.freeze([{ variable: first, change: firstChange, exponent: 1 }, { variable: second, change: secondChange, exponent: -1 }])
  })
});
