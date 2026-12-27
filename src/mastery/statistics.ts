/**
 * src/mastery/statistics.js
 * Beta evidence summaries and posterior sampling for mastery decisions.
 */

/** Injected source contract: every draw is a numeric finite value in [0, 1). */
export type RandomSource = () => number;

export function betaVariance(alpha: number, beta: number): number {
  const total = alpha + beta;
  if (!(alpha > 0) || !(beta > 0) || !Number.isFinite(total)) return 0;
  return (alpha * beta) / (total * total * (total + 1));
}

function drawUnitInterval(rng: RandomSource): number {
  const value = rng();
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("Mastery random source must return a finite number in [0, 1).");
  }
  return value;
}

function uniform(rng: RandomSource): number {
  return Math.max(Number.MIN_VALUE, drawUnitInterval(rng));
}

function standardNormal(rng: RandomSource): number {
  const u = uniform(rng);
  const v = uniform(rng);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function gammaSample(shape: number, rng: RandomSource): number {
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
export function sampleBetaPosterior(alpha: number, beta: number, rng: RandomSource = Math.random): number {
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
export interface PosteriorObservation {
  readonly posteriorAlpha?: number;
  readonly posteriorBeta?: number;
  readonly score?: number;
}
export type MasteryObservation = number | PosteriorObservation | null | undefined;

export function samplePosteriorMastery(observation: MasteryObservation, rng: RandomSource = Math.random): number {
  if (observation && typeof observation === "object") {
    const alpha = observation.posteriorAlpha;
    const beta = observation.posteriorBeta;
    if (typeof alpha === "number" && Number.isFinite(alpha) &&
        typeof beta === "number" && Number.isFinite(beta)) {
      return sampleBetaPosterior(alpha, beta, rng);
    }
  }

  const raw = typeof observation === "number"
    ? observation
    : observation?.score;
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 0.5;
  return Math.max(0, Math.min(1, raw));
}


/**
 * Normalize nonnegative extensive selection masses into a categorical
 * distribution. Normalization changes only scale, not relative spread.
 *
 * If every weakness mass is zero (all items fully mastered), preserve
 * maintenance coverage through material-proportional fallback. Uniform is
 * reserved for the fully degenerate case where no material mass is available.
 */
export function normalizeSelectionMasses(masses: readonly unknown[] = [], fallbackMasses: readonly unknown[] = []): number[] {
  const normalize = (values: readonly unknown[]): number[] | null => {
    const safe = values.map(value =>
      Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0
    );
    const scale = safe.reduce((maximum, value) => Math.max(maximum, value), 0);
    if (!(scale > 0)) return null;
    const scaled = safe.map(value => value / scale);
    const total = scaled.reduce((sum, value) => sum + value, 0);
    return total > 0 ? scaled.map(value => value / total) : null;
  };

  const primary = Array.isArray(masses) ? masses : [];
  const direct = normalize(primary);
  if (direct) return direct;

  const fallback = Array.isArray(fallbackMasses) ? fallbackMasses : [];
  const material = normalize(fallback);
  if (material) return material;

  return primary.length > 0 ? Array(primary.length).fill(1 / primary.length) : [];
}

/** Sample an index from a categorical distribution. */
export function sampleCategoricalIndex(probabilities: readonly number[] = [], rng: RandomSource = Math.random): number {
  if (!Array.isArray(probabilities) || probabilities.length === 0) return -1;
  const safe = probabilities.map(value =>
    Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0
  );
  const total = safe.reduce((sum, value) => sum + value, 0);
  if (!(total > 0)) return -1;
  const draw = drawUnitInterval(rng);
  const threshold = draw * total;
  let cumulative = 0;
  let lastPositive = -1;
  for (let index = 0; index < safe.length; index++) {
    const weight = safe[index] ?? 0;
    if (!(weight > 0)) continue;
    lastPositive = index;
    cumulative += weight;
    if (threshold < cumulative) return index;
  }
  return lastPositive;
}

/** Produce a Plackett-Luce ordering from normalized remaining masses. */
export function weightedSampleOrder<T>(
  items: readonly T[] = [],
  getMass: (item: T) => number = () => 0,
  getFallbackMass: (item: T) => number = () => 0,
  rng: RandomSource = Math.random
): T[] {
  const remaining = Array.isArray(items) ? items.slice() : [];
  const ordered: T[] = [];
  while (remaining.length > 0) {
    const probabilities = normalizeSelectionMasses(
      remaining.map(getMass),
      remaining.map(getFallbackMass)
    );
    const index = sampleCategoricalIndex(probabilities, rng);
    if (index < 0) break;
    const selected = remaining.splice(index, 1)[0];
    if (selected !== undefined) ordered.push(selected);
  }
  return ordered.concat(remaining);
}