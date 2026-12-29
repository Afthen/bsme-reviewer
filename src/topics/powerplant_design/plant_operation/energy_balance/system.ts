/**
 * Independent SI-first ground truth for a bounded steady-state fuel-fired plant.
 *
 * Explicit measured inputs are accepted in SI. One unknown boundary energy rate
 * may be solved from the first law; fully specified rates must close independently.
 * The no-input generator uses synthetic exercise ranges, not course data or
 * empirical performance claims. It samples independent operating quantities and
 * solves the unmeasured residual loss rather than normalizing arbitrary energy shares.
 */
import { POWERPLANT_ENERGY_BALANCE_VARS_DB } from "@topics/powerplant_design/plant_operation/energy_balance/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
import { closeEnergyRateBalance } from "@topics/powerplant_design/common/energy_rate_balance.js";

export interface EnergyBalanceInputs {
  readonly m_f: number;
  readonly HV: number;
  readonly P_gross: number;
  readonly P_aux: number;
  readonly Q_cond: number;
  readonly Q_stack: number;
  readonly Q_other: number | null;
}

function createSyntheticInputs(rng: () => number): EnergyBalanceInputs {
  const randomBetween = (min: number, max: number): number => min + rng() * (max - min);
  const m_f = randomBetween(0.25, 0.45);
  const HV = randomBetween(42000, 50000);
  const Q_f = m_f * HV;

  // Synthetic ranges are exercise-generation bounds, not cited plant-performance data.
  const P_gross = Q_f * randomBetween(0.30, 0.38);
  const Q_cond = Q_f * randomBetween(0.42, 0.48);
  const Q_stack = Q_f * randomBetween(0.05, 0.08);
  const P_aux = P_gross * randomBetween(0.03, 0.08);

  return { m_f, HV, P_gross, P_aux, Q_cond, Q_stack, Q_other: null };
}

function requireNonnegativeFinite(value: number, name: string, { positive = false }: { positive?: boolean } = {}): void {
  if (!Number.isFinite(value) || value < 0 || (positive && value === 0)) {
    throw new RangeError(name + " must be a finite " + (positive ? "positive" : "nonnegative") + " SI value.");
  }
}

export function createPowerplantEnergyBalanceSystem({
  sys = "SI",
  inputs,
  rng = Math.random
}: { sys?: TopicSystem | undefined; inputs?: EnergyBalanceInputs | undefined; rng?: (() => number) | undefined } = {}): ProjectedTopicSystem {
  if (sys !== "SI" && sys !== "US") {
    throw new RangeError("Powerplant energy balance supports SI or US output.");
  }

  const source = inputs === undefined ? createSyntheticInputs(rng) : inputs;
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    throw new TypeError("Energy-balance inputs must be an object of SI values.");
  }

  const { m_f, HV, P_aux, P_gross, Q_cond, Q_stack, Q_other } = source;
  requireNonnegativeFinite(m_f, "Fuel mass flow", { positive: true });
  requireNonnegativeFinite(HV, "Fuel heating value", { positive: true });
  requireNonnegativeFinite(P_aux, "Auxiliary power");
  const Q_f = m_f * HV;
  requireNonnegativeFinite(Q_f, "Fuel energy input rate", { positive: true });

  const boundary = closeEnergyRateBalance({
    terms: [
      { id: "fuel", direction: "in", rate: Q_f },
      { id: "grossGeneration", direction: "out", rate: P_gross },
      { id: "condenserRejection", direction: "out", rate: Q_cond },
      { id: "stackLoss", direction: "out", rate: Q_stack },
      { id: "otherLosses", direction: "out", rate: Q_other }
    ]
  });
  const rates: Record<string, number> = Object.fromEntries(boundary.terms.map(term => [term.id, term.rate]));
  const gross = rates.grossGeneration ?? Number.NaN;
  requireNonnegativeFinite(gross, "Gross generator power", { positive: true });
  if (P_aux >= gross) {
    throw new RangeError("Auxiliary power must be less than gross generator power.");
  }

  const P_net = gross - P_aux;
  const values: Record<string, number> = {
    m_f,
    HV,
    Q_f,
    P_gross: gross,
    P_aux,
    P_net,
    Q_cond: rates.condenserRejection ?? Number.NaN,
    Q_stack: rates.stackLoss ?? Number.NaN,
    Q_other: rates.otherLosses ?? Number.NaN,
    eta_gross: gross / Q_f,
    eta_net: P_net / Q_f
  };
  const usUnits: Record<string, string> = {
    m_f: "lb_m/s",
    HV: "Btu/lb_m",
    Q_f: "Btu/s",
    P_gross: "Btu/s",
    P_aux: "Btu/s",
    P_net: "Btu/s",
    Q_cond: "Btu/s",
    Q_stack: "Btu/s",
    Q_other: "Btu/s"
  };
  return projectTopicSystem(POWERPLANT_ENERGY_BALANCE_VARS_DB, values, sys, usUnits);
}
