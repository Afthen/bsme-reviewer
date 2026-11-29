/**
 * src/mastery/statistics.js
 * Beta evidence summaries and posterior sampling for mastery decisions.
 */

export function betaVariance(alpha, beta) {
  const total = alpha + beta;
  if (!(alpha > 0) || !(beta > 0) || !Number.isFinite(total)) return 0;
  return (alpha * beta) / (total * total * (total + 1));
}

function uniform(rng) {
  const value = Number(rng());
  if (!Number.isFinite(value)) return Math.random();
  return Math.min(1 - Number.EPSILON, Math.max(Number.MIN_VALUE, value));
}

function standardNormal(rng) {
  const u = uniform(rng);
  const v = uniform(rng);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function gammaSample(shape, rng) {
  if (!(shape > 0) || !Number.isFinite(shape)) return 0;

  if (shape < 1) {
    return gammaSample(shape + 1, rng) * Math.pow(uniform(rng), 1 / shape);
  }

  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  for (let attempt = 0; attempt < 256; attempt++) {
    const x = standardNormal(rng);
    const root = 1 + c * x;
    if (root <= 0) continue;

    const v = root * root * root;
    const u = uniform(rng);
    if (u < 1 - 0.0331 * x ** 4 ||
        Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }

  // A bounded fallback protects the picker from a pathological RNG.
  return shape;
}

/** Draw an exact Beta variate using the Gamma-ratio representation. */
export function sampleBetaPosterior(alpha, beta, rng = Math.random) {
  if (!(alpha > 0) || !(beta > 0) ||
      !Number.isFinite(alpha) || !Number.isFinite(beta)) {
    return 0.5;
  }
  const a = gammaSample(alpha, rng);
  const b = gammaSample(beta, rng);
  const total = a + b;
  return total > 0 && Number.isFinite(total)
    ? Math.max(0, Math.min(1, a / total))
    : alpha / (alpha + beta);
}

/**
 * Draw latent mastery from posterior details. Numeric observations remain
 * deterministic for callers/tests that intentionally provide point scores.
 */
export function samplePosteriorMastery(observation, rng = Math.random) {
  if (observation && typeof observation === "object" &&
      Number.isFinite(observation.posteriorAlpha) &&
      Number.isFinite(observation.posteriorBeta)) {
    return sampleBetaPosterior(
      observation.posteriorAlpha,
      observation.posteriorBeta,
      rng
    );
  }

  const raw = typeof observation === "number"
    ? observation
    : observation?.score;
  return Number.isFinite(raw)
    ? Math.max(0, Math.min(1, raw))
    : 0.5;
}
