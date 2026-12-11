/**
 * Shared physical-domain contracts for engineering variables and equations.
 *
 * Bounds are declared in each variable's canonical schema unit. Runtime values
 * may use any compatible sampled/display unit; validation always converts back
 * to the canonical unit before comparing.
 */
import { convertUnitValue } from "../cas/units/definitions.js";

export class PhysicalDomainError extends RangeError {
  constructor(message, details = {}) {
    super(message);
    this.name = "PhysicalDomainError";
    this.code = "PHYSICAL_DOMAIN_VIOLATION";
    this.details = details;
  }
}

function normalizeDomain(domain = {}) {
  const normalized = { ...domain };
  if (normalized.positive) {
    normalized.min = 0;
    normalized.minInclusive = false;
  } else if (normalized.nonNegative) {
    normalized.min = 0;
    normalized.minInclusive = true;
  }
  return normalized;
}

/**
 * Returns null when a value satisfies its declared domain, otherwise a
 * structured violation. Domain bounds use canonical schema units.
 */
export function inspectPhysicalDomain(value, meta = {}, activeUnit = meta.unit, context = {}) {
  const domain = meta.domain;
  if (!domain) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ...context, reason: "not-finite", value, domain };
  }

  const normalized = normalizeDomain(domain);
  let canonicalValue = value;
  if (activeUnit && meta.unit && activeUnit !== meta.unit) {
    try {
      canonicalValue = convertUnitValue(value, activeUnit, meta.unit, meta.dimension);
    } catch (error) {
      return { ...context, reason: "unit-conversion-failed", value, activeUnit, canonicalUnit: meta.unit, cause: error.message };
    }
  }

  if (Number.isFinite(normalized.min)) {
    const valid = normalized.minInclusive === false
      ? canonicalValue > normalized.min
      : canonicalValue >= normalized.min;
    if (!valid) return { ...context, reason: "below-minimum", value: canonicalValue, bound: normalized.min, inclusive: normalized.minInclusive !== false, unit: meta.unit, domain };
  }
  if (Number.isFinite(normalized.max)) {
    const valid = normalized.maxInclusive === false
      ? canonicalValue < normalized.max
      : canonicalValue <= normalized.max;
    if (!valid) return { ...context, reason: "above-maximum", value: canonicalValue, bound: normalized.max, inclusive: normalized.maxInclusive !== false, unit: meta.unit, domain };
  }
  if (normalized.nonzero && canonicalValue === 0) {
    return { ...context, reason: "must-be-nonzero", value: canonicalValue, unit: meta.unit, domain };
  }
  if (normalized.integer && !Number.isInteger(canonicalValue)) {
    return { ...context, reason: "must-be-integer", value: canonicalValue, unit: meta.unit, domain };
  }
  if (Array.isArray(normalized.oneOf) && !normalized.oneOf.includes(canonicalValue)) {
    return { ...context, reason: "not-in-allowed-values", value: canonicalValue, allowed: normalized.oneOf, unit: meta.unit, domain };
  }
  return null;
}

export function validatePhysicalState(state, varsDb = {}, keys = Object.keys(varsDb)) {
  for (const key of keys) {
    const meta = varsDb[key] || {};
    if (meta.isAbstract) continue;

    const value = state?.[key];
    const isPresent = value !== undefined;
    // Partial states are valid at intermediate solver boundaries. A declared
    // domain still requires its variable to exist; otherwise validate every
    // present physical value for numeric finiteness, even without a domain.
    if (!isPresent && !meta.domain) continue;

    const violation = meta.domain
      ? inspectPhysicalDomain(value, meta, state?._u?.[key] || meta.unit, { variable: key, name: meta.name })
      : (typeof value !== "number" || !Number.isFinite(value))
        ? { variable: key, name: meta.name, reason: "not-finite", value }
        : null;

    if (violation) {
      throw new PhysicalDomainError(
        `Physical state violation for ${key}: ${violation.reason} (${String(value)} ${state?._u?.[key] || meta.unit || ""}).`,
        violation
      );
    }
  }
  return true;
}

/**
 * Equation-level constraints use the same canonical variable-domain contract:
 * { variable: "a", domain: { min: 0, minInclusive: false } }.
 */
export function validateRelationConstraints(state, relation, varsDb = {}) {
  for (const constraint of relation?.constraints || []) {
    if (Array.isArray(constraint.terms)) {
      if (constraint.terms.length < 2 || !Number.isFinite(constraint.equals ?? 0)) {
        throw new TypeError(`Relation [${relation.id}] has an invalid linear physical constraint.`);
      }
      let dimension = null;
      let canonicalUnit = null;
      let total = 0;
      let magnitudeScale = Math.abs(constraint.equals ?? 0);
      let scaledMagnitude = magnitudeScale > 0 ? 1 : 0;
      const evaluatedTerms = [];
      for (const term of constraint.terms) {
        const key = term?.variable;
        const coefficient = term?.coefficient;
        const meta = varsDb[key] || {};
        if (!key || !Number.isFinite(coefficient) || !meta.dimension || !meta.unit) {
          throw new TypeError(`Relation [${relation.id}] has an invalid linear term.`);
        }
        if (dimension && dimension !== meta.dimension) {
          throw new TypeError(`Relation [${relation.id}] linear constraint mixes incompatible dimensions.`);
        }
        dimension ||= meta.dimension;
        canonicalUnit ||= meta.unit;
        const activeUnit = state?._u?.[key] || meta.unit;
        const value = state?.[key];
        if (!Number.isFinite(value)) {
          throw new PhysicalDomainError(
            `Equation [${relation.name || relation.id}] linear constraint requires finite ${key}.`,
            { relationId: relation.id, constraintType: "linear", variable: key, value }
          );
        }
        const canonicalValue = activeUnit === canonicalUnit
          ? value
          : convertUnitValue(value, activeUnit, canonicalUnit, dimension);
        const termValue = coefficient * canonicalValue;
        total += termValue;
        const absoluteTerm = Math.abs(termValue);
        // Maintain a normalized sum of magnitudes without overflowing when
        // large terms cancel in the signed residual.
        if (absoluteTerm > magnitudeScale) {
          scaledMagnitude = magnitudeScale === 0
            ? 1
            : scaledMagnitude * (magnitudeScale / absoluteTerm) + 1;
          magnitudeScale = absoluteTerm;
        } else if (magnitudeScale > 0) {
          scaledMagnitude += absoluteTerm / magnitudeScale;
        }
        evaluatedTerms.push({ variable: key, coefficient, value: canonicalValue });
      }
      const expected = constraint.equals ?? 0;
      // Scale tolerance to the actual constraint magnitude. A unit-sized
      // absolute floor would silently accept large relative errors in small
      // geometries (e.g. micrometre-scale or smaller canonical values).
      const tolerance = Number.isFinite(constraint.tolerance) && constraint.tolerance >= 0
        ? constraint.tolerance
        : magnitudeScale * (scaledMagnitude * 1e-10);
      if (!Number.isFinite(total) || Math.abs(total - expected) > tolerance) {
        const details = {
          relationId: relation.id,
          relationName: relation.name,
          constraintType: "linear",
          terms: evaluatedTerms,
          actual: total,
          expected,
          residual: total - expected,
          tolerance,
          unit: canonicalUnit
        };
        throw new PhysicalDomainError(
          `Equation [${relation.name || relation.id}] linear constraint failed: residual ${total - expected} ${canonicalUnit} exceeds tolerance ${tolerance}.`,
          details
        );
      }
      continue;
    }
    if (constraint.variable) {
      const key = constraint.variable;
      const meta = varsDb[key] || {};
      const violation = inspectPhysicalDomain(
        state?.[key],
        { ...meta, domain: constraint.domain || constraint },
        state?._u?.[key] || meta.unit,
        { variable: key, relationId: relation.id, relationName: relation.name }
      );
      if (violation) {
        throw new PhysicalDomainError(
          `Equation [${relation.name || relation.id}] violates the physical domain of ${key}: ${violation.reason}.`,
          violation
        );
      }
      continue;
    }

    // Relational constraints compare two quantities in the left variable's
    // canonical unit: { left: "b", operator: "<", rightVariable: "L" }.
    const { left, operator, rightVariable } = constraint;
    const rightFactor = constraint.rightFactor ?? 1;
    if (!Number.isFinite(rightFactor)) {
      throw new TypeError("Relation [" + relation.id + "] has an invalid relational constraint factor.");
    }
    if (!left || !["<", "<=", ">", ">=", "==", "!="].includes(operator)) {
      throw new TypeError(`Relation [${relation.id}] has an invalid physical constraint.`);
    }
    const leftMeta = varsDb[left] || {};
    const leftValue = state?.[left];
    let rightValue = constraint.right;
    if (rightVariable) {
      const rightMeta = varsDb[rightVariable] || {};
      rightValue = state?.[rightVariable];
      if (leftMeta.dimension && rightMeta.dimension && leftMeta.dimension !== rightMeta.dimension) {
        throw new TypeError(`Relation [${relation.id}] compares incompatible dimensions for ${left} and ${rightVariable}.`);
      }
      const fromUnit = state?._u?.[rightVariable] || rightMeta.unit;
      const toUnit = state?._u?.[left] || leftMeta.unit;
      if (fromUnit && toUnit && fromUnit !== toUnit) {
        rightValue = convertUnitValue(rightValue, fromUnit, toUnit, leftMeta.dimension);
      }
    }
    rightValue *= rightFactor;
    const validNumbers = Number.isFinite(leftValue) && Number.isFinite(rightValue);
    const valid = validNumbers && ({
      "<": leftValue < rightValue,
      "<=": leftValue <= rightValue,
      ">": leftValue > rightValue,
      ">=": leftValue >= rightValue,
      "==": Math.abs(leftValue - rightValue) <= Math.max(1, Math.abs(leftValue), Math.abs(rightValue)) * 1e-12,
      "!=": leftValue !== rightValue
    })[operator];
    if (!valid) {
      const details = {
        relationId: relation.id,
        relationName: relation.name,
        left,
        leftValue,
        operator,
        rightVariable: rightVariable || null,
        rightValue,
        rightFactor,
        unit: state?._u?.[left] || leftMeta.unit
      };
      const rightDescription = rightVariable
        ? (rightFactor === 1 ? rightVariable : String(rightFactor) + " * " + rightVariable)
        : String(constraint.right);
      throw new PhysicalDomainError(
        `Equation [${relation.name || relation.id}] physical constraint failed: ${left} ${operator} ${rightDescription}.`,
        details
      );
    }
  }
  return true;
}

export function validateTopicConstraints(state, topic = {}, varsDb = {}) {
  return validateRelationConstraints(
    state,
    { id: topic.id || "unknown-topic", name: topic.title || topic.id || "topic", constraints: topic.constraints || [] },
    varsDb
  );
}
