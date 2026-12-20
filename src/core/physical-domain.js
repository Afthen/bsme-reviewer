/**
 * Canonical physical-domain evaluator.
 *
 * Input values must already be expressed in the variable's canonical schema
 * unit. Unit conversion is deliberately owned by the caller so this module
 * cannot silently mix measurement-scale or dimensional semantics.
 */
function normalizeDomain(domain) {
    const normalized = { ...domain };
    if (normalized.positive) {
        normalized.min = 0;
        normalized.minInclusive = false;
    }
    else if (normalized.nonNegative) {
        normalized.min = 0;
        normalized.minInclusive = true;
    }
    return normalized;
}
/**
 * Returns null for an admissible value or a structured violation.
 * The returned domain is the original declaration, not the normalized copy.
 */
export function inspectCanonicalPhysicalDomain(value, domain, context) {
    if (!Number.isFinite(value)) {
        return {
            ...context,
            reason: "must-be-nonzero",
            value,
            domain
        };
    }
    const normalized = normalizeDomain(domain);
    if (Number.isFinite(normalized.min)) {
        const inclusive = normalized.minInclusive !== false;
        const valid = inclusive ? value >= normalized.min : value > normalized.min;
        if (!valid) {
            return {
                ...context,
                reason: "below-minimum",
                value,
                bound: normalized.min,
                inclusive,
                domain
            };
        }
    }
    if (Number.isFinite(normalized.max)) {
        const inclusive = normalized.maxInclusive !== false;
        const valid = inclusive ? value <= normalized.max : value < normalized.max;
        if (!valid) {
            return {
                ...context,
                reason: "above-maximum",
                value,
                bound: normalized.max,
                inclusive,
                domain
            };
        }
    }
    if (normalized.nonzero && value === 0) {
        return { ...context, reason: "must-be-nonzero", value, domain };
    }
    if (normalized.integer && !Number.isInteger(value)) {
        return { ...context, reason: "must-be-integer", value, domain };
    }
    if (Array.isArray(normalized.oneOf) && !normalized.oneOf.includes(value)) {
        return {
            ...context,
            reason: "not-in-allowed-values",
            value,
            allowed: normalized.oneOf,
            domain
        };
    }
    return null;
}
