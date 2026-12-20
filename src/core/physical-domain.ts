/**
 * Canonical physical-domain evaluator.
 *
 * Input values must already be expressed in the variable's canonical schema
 * unit. Unit conversion is deliberately owned by the caller so this module
 * cannot silently mix measurement-scale or dimensional semantics.
 */
export interface PhysicalDomain {
  readonly min?: number;
  readonly max?: number;
  readonly minInclusive?: boolean;
  readonly maxInclusive?: boolean;
  readonly positive?: boolean;
  readonly nonNegative?: boolean;
  readonly nonzero?: boolean;
  readonly integer?: boolean;
  readonly oneOf?: readonly number[];
}

export type PhysicalDomainViolationReason =
  | "not-finite"
  | "below-minimum"
  | "above-maximum"
  | "must-be-nonzero"
  | "must-be-integer"
  | "not-in-allowed-values";

export type PhysicalDomainViolation = Readonly<Record<string, unknown>> & {
  readonly reason: PhysicalDomainViolationReason;
  readonly value: number;
  readonly domain: PhysicalDomain;
};

function normalizeDomain(domain: PhysicalDomain): PhysicalDomain {
  const normalized: {
    min?: number;
    max?: number;
    minInclusive?: boolean;
    maxInclusive?: boolean;
    positive?: boolean;
    nonNegative?: boolean;
    nonzero?: boolean;
    integer?: boolean;
    oneOf?: readonly number[];
  } = { ...domain };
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
 * Returns null for an admissible value or a structured violation.
 * The returned domain is the original declaration, not the normalized copy.
 */
export function inspectCanonicalPhysicalDomain<TContext extends Record<string, unknown>>(
  value: number,
  domain: PhysicalDomain,
  context: TContext
): (TContext & PhysicalDomainViolation) | null {
  if (!Number.isFinite(value)) {
    return {
      ...context,
      reason: "not-finite",
      value,
      domain
    } as TContext & PhysicalDomainViolation;
  }

  const normalized = normalizeDomain(domain);
  if (Number.isFinite(normalized.min)) {
    const inclusive = normalized.minInclusive !== false;
    const valid = inclusive ? value >= normalized.min! : value > normalized.min!;
    if (!valid) {
      return {
        ...context,
        reason: "below-minimum",
        value,
        bound: normalized.min,
        inclusive,
        domain
      } as TContext & PhysicalDomainViolation;
    }
  }
  if (Number.isFinite(normalized.max)) {
    const inclusive = normalized.maxInclusive !== false;
    const valid = inclusive ? value <= normalized.max! : value < normalized.max!;
    if (!valid) {
      return {
        ...context,
        reason: "above-maximum",
        value,
        bound: normalized.max,
        inclusive,
        domain
      } as TContext & PhysicalDomainViolation;
    }
  }
  if (normalized.nonzero && value === 0) {
    return { ...context, reason: "must-be-nonzero", value, domain } as TContext & PhysicalDomainViolation;
  }
  if (normalized.integer && !Number.isInteger(value)) {
    return { ...context, reason: "must-be-integer", value, domain } as TContext & PhysicalDomainViolation;
  }
  if (Array.isArray(normalized.oneOf) && !normalized.oneOf.includes(value)) {
    return {
      ...context,
      reason: "not-in-allowed-values",
      value,
      allowed: normalized.oneOf,
      domain
    } as TContext & PhysicalDomainViolation;
  }
  return null;
}
