/** Stable local RNG utilities for reproducible engineering topic validation. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deriveValidatorSeed(rootSeed, topicId, system, sampleIndex) {
  const input = [rootSeed, topicId, system, sampleIndex].join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createValidatorRng(rootSeed, topicId, system, sampleIndex) {
  return mulberry32(deriveValidatorSeed(rootSeed, topicId, system, sampleIndex));
}
