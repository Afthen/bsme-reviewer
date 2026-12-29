/**
 * Explicit deterministic sampling primitives for the all-topic SI/US validator.
 * Kept separate from matrix_helpers.withSeededRandom: no global RNG mutation.
 */
export function normalizeValidatorSeed(seed) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
        throw new RangeError("Validator root/derived seed must be an unsigned 32-bit integer.");
    }
    return seed >>> 0;
}
export function deriveValidatorSeed({ rootSeed, topicId, systemMode, sampleIndex }) {
    const root = normalizeValidatorSeed(rootSeed);
    if (typeof topicId !== "string" || topicId.length === 0) {
        throw new TypeError("Validator seed derivation requires a non-empty topicId.");
    }
    if (systemMode !== "SI" && systemMode !== "US") {
        throw new RangeError("Validator systemMode must be SI or US.");
    }
    if (!Number.isSafeInteger(sampleIndex) || sampleIndex < 0) {
        throw new RangeError("Validator sampleIndex must be a non-negative safe integer.");
    }
    const input = `${root}|v1|${topicId}|${systemMode}|${sampleIndex}`;
    let hash = 0x811c9dc5;
    for (let index = 0; index < input.length; index++) {
        hash ^= input.charCodeAt(index);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}
/**
 * Shared Mulberry32 PRNG used by the derivation matrix and the all-topic validator.
 * Matrix callers retain their historical bitwise seed coercion; validator callers
 * apply the stricter unsigned-32-bit contract before reaching this primitive.
 */
export function mulberry32(seed) {
    let state = seed | 0;
    return () => {
        state = (state + 0x6D2B79F5) | 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}
export function createValidatorRng(seed) {
    return mulberry32(normalizeValidatorSeed(seed));
}
export function createCheckedValidatorRng(rng, caseLabel = "validator sample") {
    if (typeof rng !== "function") {
        throw new TypeError(`${caseLabel}: RNG must be a function.`);
    }
    return () => {
        const value = rng();
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 1) {
            throw new RangeError(`${caseLabel}: RNG must return a finite value in [0, 1); received ${String(value)}.`);
        }
        return value;
    };
}
export function createValidatorCase({ rootSeed, topicId, systemMode, sampleIndex = 0 }) {
    const normalizedRootSeed = normalizeValidatorSeed(rootSeed);
    const derivedSeed = deriveValidatorSeed({
        rootSeed: normalizedRootSeed, topicId, systemMode, sampleIndex
    });
    const caseLabel = `topicId=${topicId}, mode=${systemMode}, sampleIndex=${sampleIndex}, derivedSeed=${derivedSeed}`;
    return Object.freeze({
        rootSeed: normalizedRootSeed,
        derivedSeed,
        topicId,
        systemMode,
        sampleIndex,
        rng: createCheckedValidatorRng(createValidatorRng(derivedSeed), caseLabel)
    });
}
function stableValue(value) {
    if (Array.isArray(value))
        return value.map(stableValue);
    if (!value || typeof value !== "object")
        return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableValue(value[key])]));
}
/**
 * Reproducibility projection: physical scalar inputs plus the explicit output
 * unit frame. Excludes display/name metadata and non-finite values are retained
 * as strings so failures remain serializable and diagnosable.
 */
export function projectValidatorInputs(system) {
    if (!system || typeof system !== "object" || Array.isArray(system)) {
        throw new TypeError("Validator input projection requires a system object.");
    }
    const values = {};
    for (const key of Object.keys(system).sort()) {
        if (key === "sys" || key === "_u" || key.startsWith("_"))
            continue;
        const value = system[key];
        if (typeof value === "number" || typeof value === "string" || typeof value === "boolean" || value === null) {
            values[key] = Number.isFinite(value) || typeof value !== "number"
                ? value
                : String(value);
        }
        else if (Array.isArray(value) || (value && typeof value === "object")) {
            values[key] = stableValue(value);
        }
    }
    return {
        sys: system.sys ?? null,
        values,
        units: stableValue(system._u || {})
    };
}
