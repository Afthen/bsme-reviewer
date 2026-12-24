/**
 * Generic steady/transient control-volume energy-rate closure.
 *
 * Each term is a nonnegative rate magnitude with an explicit in/out direction.
 * Exactly one term may omit rate; that term is solved from the first law.
 * accumulationRate uses dE_control-volume/dt = sum(in) - sum(out).
 */

export type EnergyRateDirection = "in" | "out";

export interface EnergyRateTermInput {
  readonly id: string;
  readonly direction: EnergyRateDirection;
  readonly rate?: number | null;
}

export interface EnergyRateBalanceInput {
  readonly terms?: readonly EnergyRateTermInput[];
  readonly accumulationRate?: number;
  readonly relativeTolerance?: number;
}

export interface ResolvedEnergyRateTerm {
  readonly id: string;
  readonly direction: EnergyRateDirection;
  readonly rate: number;
}

export interface EnergyRateBalanceResult {
  readonly terms: readonly ResolvedEnergyRateTerm[];
  readonly inputRate: number;
  readonly outputRate: number;
  readonly accumulationRate: number;
  readonly residual: number;
}

interface PendingEnergyRateTerm {
  id: string;
  direction: EnergyRateDirection;
  rate: number | null;
}

export function closeEnergyRateBalance({
  terms,
  accumulationRate = 0,
  relativeTolerance = 1e-10
}: EnergyRateBalanceInput = {}): EnergyRateBalanceResult {
  if (!Array.isArray(terms) || terms.length < 2) {
    throw new TypeError("An energy balance requires at least two terms.");
  }
  const energyTerms: readonly EnergyRateTermInput[] = terms;
  if (!Number.isFinite(accumulationRate)) {
    throw new TypeError("Energy accumulation rate must be finite.");
  }
  if (!Number.isFinite(relativeTolerance) || relativeTolerance < 0) {
    throw new RangeError("Relative tolerance must be a finite nonnegative number.");
  }

  const ids = new Set<string>();
  let unknownIndex = -1;
  let inputRate = 0;
  let outputRate = 0;

  const resolved = energyTerms.map((term, index): PendingEnergyRateTerm => {
    if (!term || typeof term.id !== "string" || !term.id.trim()) {
      throw new TypeError("Every energy-rate term requires a nonempty id.");
    }
    if (ids.has(term.id)) throw new Error("Duplicate energy-rate term id: " + term.id);
    ids.add(term.id);
    if (term.direction !== "in" && term.direction !== "out") {
      throw new TypeError("Energy-rate term [" + term.id + "] must have direction 'in' or 'out'.");
    }

    const missing = term.rate === null || term.rate === undefined;
    if (missing) {
      if (unknownIndex !== -1) throw new Error("Only one energy-rate term may be unknown.");
      unknownIndex = index;
      return { id: term.id, direction: term.direction, rate: null };
    }
    if (typeof term.rate !== "number" || !Number.isFinite(term.rate) || term.rate < 0) {
      throw new RangeError("Energy-rate term [" + term.id + "] must be finite and nonnegative.");
    }
    if (term.direction === "in") inputRate += term.rate;
    else outputRate += term.rate;
    return { id: term.id, direction: term.direction, rate: term.rate };
  });

  if (unknownIndex !== -1) {
    const unknown = resolved[unknownIndex];
    if (!unknown) throw new Error("The unknown energy-rate term could not be resolved.");
    const rate = unknown.direction === "in"
      ? accumulationRate + outputRate - inputRate
      : inputRate - outputRate - accumulationRate;
    const scale = Math.max(1, inputRate, outputRate, Math.abs(accumulationRate));
    if (rate < -relativeTolerance * scale) {
      throw new RangeError("The supplied energy rates require a negative [" + unknown.id + "] rate.");
    }
    unknown.rate = Math.max(0, rate);
    if (unknown.direction === "in") inputRate += unknown.rate;
    else outputRate += unknown.rate;
  }

  const residual = inputRate - outputRate - accumulationRate;
  const scale = Math.max(1, inputRate, outputRate, Math.abs(accumulationRate));
  if (Math.abs(residual) > relativeTolerance * scale) {
    throw new RangeError("Control-volume energy balance does not close; residual = " + residual + ".");
  }

  const closedTerms = resolved.map((term): ResolvedEnergyRateTerm => {
    if (term.rate === null) {
      throw new Error("An energy-rate term remained unresolved after closure.");
    }
    return Object.freeze({ id: term.id, direction: term.direction, rate: term.rate });
  });

  return Object.freeze({
    terms: Object.freeze(closedTerms),
    inputRate,
    outputRate,
    accumulationRate,
    residual
  });
}
