/**
 * Typed physical-domain and cross-variable constraint validation.
 *
 * Variable domains use canonical schema units. Runtime state may carry sampled
 * display units in state._u; conversion is performed before domain/constraint
 * comparisons. The unit-conversion implementation remains JavaScript until its
 * own migration slice and is described by definitions.d.ts.
 */
import { convertUnitValue } from "@cas/units/definitions.js";
import {
  inspectCanonicalPhysicalDomain
} from "@core/physics/physical-domain.js";
import type {
  PhysicalDomain,
  PhysicalDomainViolationReason
} from "@core/physics/physical-domain.js";

export type { PhysicalDomain, PhysicalDomainViolationReason };

export interface PhysicalVariableMetadata {
  readonly name?: string;
  readonly unit?: string;
  readonly dimension?: string;
  readonly domain?: PhysicalDomain;
  readonly isAbstract?: boolean;
}

export type PhysicalVariableDatabase = Readonly<
  Record<string, PhysicalVariableMetadata | undefined>
>;

export interface PhysicalState {
  readonly [variable: string]: unknown;
  readonly _u?: Readonly<Record<string, string | undefined>>;
}

export type PhysicalViolationContext = Readonly<Record<string, unknown>>;

export type PhysicalViolation = Readonly<Record<string, unknown>> & {
  readonly reason: PhysicalDomainViolationReason | "unit-conversion-failed";
  readonly value: unknown;
  readonly domain?: PhysicalDomain;
};

export interface LinearConstraintTerm {
  readonly variable: string;
  readonly coefficient: number;
}

export interface LinearPhysicalConstraint {
  readonly type?: "linear";
  readonly terms: readonly LinearConstraintTerm[];
  readonly equals?: number;
  readonly tolerance?: number;
}

export interface VariableDomainConstraint extends PhysicalDomain {
  readonly type?: "variable";
  readonly variable: string;
  readonly domain?: PhysicalDomain;
}

export type RelationOperator = "<" | "<=" | ">" | ">=" | "==" | "!=";

export interface RelationalPhysicalConstraint {
  readonly type?: "relational";
  readonly left: string;
  readonly operator: RelationOperator;
  readonly right?: number;
  readonly rightVariable?: string;
  readonly rightFactor?: number;
}

export type PhysicalConstraint =
  | LinearPhysicalConstraint
  | VariableDomainConstraint
  | RelationalPhysicalConstraint;

export interface PhysicalRelation {
  readonly id: string;
  readonly name?: string;
  readonly constraints?: readonly PhysicalConstraint[];
}

export interface PhysicalTopic {
  readonly id?: string;
  readonly title?: string;
  readonly constraints?: readonly PhysicalConstraint[];
}

const RELATION_OPERATORS: readonly RelationOperator[] = [
  "<", "<=", ">", ">=", "==", "!="
];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRelationOperator(value: unknown): value is RelationOperator {
  return typeof value === "string" &&
    RELATION_OPERATORS.some(operator => operator === value);
}

export class PhysicalDomainError extends RangeError {
  override readonly name = "PhysicalDomainError";
  readonly code = "PHYSICAL_DOMAIN_VIOLATION";
  readonly details: Readonly<Record<string, unknown>>;

  constructor(
    message: string,
    details: Readonly<Record<string, unknown>> = {}
  ) {
    super(message);
    this.details = details;
  }
}

/**
 * Returns null when a value satisfies its declared domain, otherwise a
 * structured violation. Domain bounds use canonical schema units.
 */
export function inspectPhysicalDomain(
  value: unknown,
  meta: PhysicalVariableMetadata = {},
  activeUnit: string | undefined = meta.unit,
  context: PhysicalViolationContext = {}
): PhysicalViolation | null {
  const domain = meta.domain;
  if (!domain) return null;
  if (!isFiniteNumber(value)) {
    return { ...context, reason: "not-finite", value, domain };
  }

  let canonicalValue = value;
  if (activeUnit && meta.unit && activeUnit !== meta.unit) {
    try {
      canonicalValue = convertUnitValue(
        value,
        activeUnit,
        meta.unit,
        meta.dimension
      );
    } catch (error: unknown) {
      return {
        ...context,
        reason: "unit-conversion-failed",
        value,
        activeUnit,
        canonicalUnit: meta.unit,
        cause: error instanceof Error ? error.message : String(error)
      };
    }
  }

  return inspectCanonicalPhysicalDomain(canonicalValue, domain, {
    ...context,
    unit: meta.unit
  });
}

export function validatePhysicalState(
  state: PhysicalState | null | undefined,
  varsDb: PhysicalVariableDatabase = {},
  keys: readonly string[] = Object.keys(varsDb)
): true {
  for (const key of keys) {
    const meta = varsDb[key] ?? {};
    if (meta.isAbstract) continue;

    const value = state?.[key];
    const isPresent = value !== undefined;
    // Partial states are valid at intermediate solver boundaries. A declared
    // domain still requires its variable to exist; otherwise validate every
    // present physical value for numeric finiteness, even without a domain.
    if (!isPresent && !meta.domain) continue;

    const activeUnit = state?._u?.[key] || meta.unit;
    const violation: PhysicalViolation | null = meta.domain
      ? inspectPhysicalDomain(value, meta, activeUnit, {
          variable: key,
          name: meta.name
        })
      : !isFiniteNumber(value)
        ? { variable: key, name: meta.name, reason: "not-finite", value }
        : null;

    if (violation) {
      throw new PhysicalDomainError(
        "Physical state violation for " + key + ": " + violation.reason +
          " (" + String(value) + " " + (activeUnit || "") + ").",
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
export function validateRelationConstraints(
  state: PhysicalState | null | undefined,
  relation: PhysicalRelation | null | undefined,
  varsDb: PhysicalVariableDatabase = {}
): true {
  if (!relation) return true;

  for (const constraint of relation.constraints ?? []) {
    if ("terms" in constraint) {
      const expected = constraint.equals ?? 0;
      if (constraint.terms.length < 2 || !Number.isFinite(expected)) {
        throw new TypeError(
          "Relation [" + relation.id + "] has an invalid linear physical constraint."
        );
      }

      let dimension: string | undefined;
      let canonicalUnit: string | undefined;
      let total = 0;
      let magnitudeScale = Math.abs(expected);
      let scaledMagnitude = magnitudeScale > 0 ? 1 : 0;
      const evaluatedTerms: Array<{
        variable: string;
        coefficient: number;
        value: number;
      }> = [];

      for (const term of constraint.terms) {
        const key = term.variable;
        const coefficient = term.coefficient;
        const meta = varsDb[key] ?? {};
        if (!key || !Number.isFinite(coefficient) || !meta.dimension || !meta.unit) {
          throw new TypeError(
            "Relation [" + relation.id + "] has an invalid linear term."
          );
        }
        if (dimension && dimension !== meta.dimension) {
          throw new TypeError(
            "Relation [" + relation.id + "] linear constraint mixes incompatible dimensions."
          );
        }

        dimension ??= meta.dimension;
        canonicalUnit ??= meta.unit;
        const activeUnit = state?._u?.[key] || meta.unit;
        const value = state?.[key];
        if (!isFiniteNumber(value)) {
          throw new PhysicalDomainError(
            "Equation [" + (relation.name || relation.id) +
              "] linear constraint requires finite " + key + ".",
            {
              relationId: relation.id,
              constraintType: "linear",
              variable: key,
              value
            }
          );
        }

        const targetUnit = canonicalUnit ?? meta.unit;
        const targetDimension = dimension ?? meta.dimension;
        const canonicalValue = activeUnit === targetUnit
          ? value
          : convertUnitValue(value, activeUnit, targetUnit, targetDimension);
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
        evaluatedTerms.push({
          variable: key,
          coefficient,
          value: canonicalValue
        });
      }

      const declaredTolerance = constraint.tolerance;
      const tolerance =
        typeof declaredTolerance === "number" &&
        Number.isFinite(declaredTolerance) &&
        declaredTolerance >= 0
          ? declaredTolerance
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
          "Equation [" + (relation.name || relation.id) +
            "] linear constraint failed: residual " + (total - expected) +
            " " + canonicalUnit + " exceeds tolerance " + tolerance + ".",
          details
        );
      }
      continue;
    }

    if ("variable" in constraint) {
      const key = constraint.variable;
      const meta = varsDb[key] ?? {};
      const violation = inspectPhysicalDomain(
        state?.[key],
        { ...meta, domain: constraint.domain || constraint },
        state?._u?.[key] || meta.unit,
        {
          variable: key,
          relationId: relation.id,
          relationName: relation.name
        }
      );
      if (violation) {
        throw new PhysicalDomainError(
          "Equation [" + (relation.name || relation.id) +
            "] violates the physical domain of " + key + ": " +
            violation.reason + ".",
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
      throw new TypeError(
        "Relation [" + relation.id + "] has an invalid relational constraint factor."
      );
    }
    if (!left || !isRelationOperator(operator)) {
      throw new TypeError(
        "Relation [" + relation.id + "] has an invalid physical constraint."
      );
    }

    const leftMeta = varsDb[left] ?? {};
    const leftValue = state?.[left];
    let rightValue = Number(constraint.right);

    if (rightVariable) {
      const rightMeta = varsDb[rightVariable] ?? {};
      const rawRightValue = state?.[rightVariable];
      if (
        leftMeta.dimension &&
        rightMeta.dimension &&
        leftMeta.dimension !== rightMeta.dimension
      ) {
        throw new TypeError(
          "Relation [" + relation.id + "] compares incompatible dimensions for " +
            left + " and " + rightVariable + "."
        );
      }
      const fromUnit = state?._u?.[rightVariable] || rightMeta.unit;
      const toUnit = state?._u?.[left] || leftMeta.unit;
      const numericRightValue = Number(rawRightValue);
      rightValue = fromUnit && toUnit && fromUnit !== toUnit
        ? convertUnitValue(
            numericRightValue,
            fromUnit,
            toUnit,
            leftMeta.dimension
          )
        : numericRightValue;
    }

    rightValue *= rightFactor;
    const numericLeftValue = isFiniteNumber(leftValue)
      ? leftValue
      : Number.NaN;
    const validNumbers =
      Number.isFinite(numericLeftValue) && Number.isFinite(rightValue);
    let valid = false;

    if (validNumbers) {
      switch (operator) {
        case "<":
          valid = numericLeftValue < rightValue;
          break;
        case "<=":
          valid = numericLeftValue <= rightValue;
          break;
        case ">":
          valid = numericLeftValue > rightValue;
          break;
        case ">=":
          valid = numericLeftValue >= rightValue;
          break;
        case "==":
          valid =
            Math.abs(numericLeftValue - rightValue) <=
            Math.max(1, Math.abs(numericLeftValue), Math.abs(rightValue)) * 1e-12;
          break;
        case "!=":
          valid = numericLeftValue !== rightValue;
          break;
      }
    }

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
        ? (rightFactor === 1
            ? rightVariable
            : String(rightFactor) + " * " + rightVariable)
        : String(constraint.right);
      throw new PhysicalDomainError(
        "Equation [" + (relation.name || relation.id) +
          "] physical constraint failed: " + left + " " + operator +
          " " + rightDescription + ".",
        details
      );
    }
  }
  return true;
}

export function validateTopicConstraints(
  state: PhysicalState | null | undefined,
  topic: PhysicalTopic = {},
  varsDb: PhysicalVariableDatabase = {}
): true {
  return validateRelationConstraints(
    state,
    {
      id: topic.id || "unknown-topic",
      name: topic.title || topic.id || "topic",
      constraints: topic.constraints || []
    },
    varsDb
  );
}
