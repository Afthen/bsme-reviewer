/**
 * Independent four-state ground truth for the ideal simple Rankine cycle.
 * Water/steam properties come only from the shared IAPWS-IF97 state adapter.
 */
import { querySteamState, IF97_REGIONS } from "@core/physics/steam_properties/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { RANKINE_CYCLE_VARS_DB } from "@topics/powerplant_design/steam_power_plants/rankine_cycle/schema.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const DEFAULT_INPUTS = Object.freeze({
  p_cond: 0.008,
  p_boiler: 8,
  T3: 773.15
});

const US_UNITS = Object.freeze({
  p_cond: "psi",
  p_boiler: "psi",
  T1: "°F",
  T2: "°F",
  T3: "°F",
  T4: "°F",
  h1: "Btu/lb_m",
  h2: "Btu/lb_m",
  h3: "Btu/lb_m",
  h4: "Btu/lb_m",
  s1: "Btu/(lb_m*Δ°R)",
  s2: "Btu/(lb_m*Δ°R)",
  s3: "Btu/(lb_m*Δ°R)",
  s4: "Btu/(lb_m*Δ°R)",
  w_pump: "Btu/lb_m",
  q_boiler: "Btu/lb_m",
  w_turbine: "Btu/lb_m",
  q_condenser: "Btu/lb_m",
  w_net: "Btu/lb_m"
});

function finiteWithin(value: unknown, name: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(name + " must be between " + min + " and " + max + ".");
  }
  return value;
}

function assertNear(actual: number, expected: number, name: string, tolerance: number = 1e-9): void {
  const scale = Math.max(1, Math.abs(actual), Math.abs(expected));
  if (Math.abs(actual - expected) > scale * tolerance) {
    throw new Error("Rankine-cycle invariant failed for " + name + ": " + actual + " versus " + expected + ".");
  }
}

export function createRankineCycleSystem({ sys = "SI", inputs = {} }: { sys?: TopicSystem | undefined; inputs?: Readonly<Record<string, number>> | undefined } = {}): ProjectedTopicSystem {
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) {
    throw new TypeError("Rankine-cycle inputs must be an object of SI values.");
  }

  const p_cond = finiteWithin(inputs.p_cond ?? DEFAULT_INPUTS.p_cond, "Condenser pressure", 0.001, 0.02);
  const p_boiler = finiteWithin(inputs.p_boiler ?? DEFAULT_INPUTS.p_boiler, "Boiler pressure", 2, 10);
  const T3 = finiteWithin(inputs.T3 ?? DEFAULT_INPUTS.T3, "Boiler outlet temperature", 673.15, 773.15);
  if (p_cond >= p_boiler) {
    throw new RangeError("Condenser pressure must be lower than boiler pressure.");
  }

  // State 1: saturated liquid leaving the condenser.
  const state1 = querySteamState({ mode: "Px", p: p_cond, x: 0 });
  if (state1.region !== IF97_REGIONS.REGION_4 || state1.quality !== 0) {
    throw new Error("IF97 did not resolve the condenser outlet as saturated liquid.");
  }

  // State 2: ideal pump outlet, using s2 = s1 rather than the v*Δp approximation.
  const state2 = querySteamState({ mode: "PS", p: p_boiler, s: state1.entropy });

  // State 3: the first increment uses a bounded, explicitly superheated boiler outlet.
  const state3 = querySteamState({ mode: "PT", p: p_boiler, T: T3 });
  if (state3.region !== IF97_REGIONS.REGION_2 || state3.phase !== "superheated-vapor") {
    throw new RangeError("The selected boiler outlet must resolve within the supported IF97 Region 2 superheated-vapor envelope.");
  }

  // State 4: ideal turbine outlet, using s4 = s3. This operating envelope
  // intentionally produces wet steam so the exhaust quality is defined.
  const state4 = querySteamState({ mode: "PS", p: p_cond, s: state3.entropy });
  if (state4.region !== IF97_REGIONS.REGION_4 ||
      state4.quality === null || state4.quality <= 0 || state4.quality >= 1) {
    throw new RangeError("The selected cycle must produce a two-phase turbine exhaust within the supported envelope.");
  }

  const w_pump = state2.enthalpy - state1.enthalpy;
  const q_boiler = state3.enthalpy - state2.enthalpy;
  const w_turbine = state3.enthalpy - state4.enthalpy;
  const q_condenser = state4.enthalpy - state1.enthalpy;
  const w_net = w_turbine - w_pump;
  const eta_th = w_net / q_boiler;

  for (const [name, value] of Object.entries({
    w_pump, q_boiler, w_turbine, q_condenser, w_net, eta_th
  })) {
    if (!Number.isFinite(value)) throw new Error("Rankine-cycle result [" + name + "] is not finite.");
  }
  if (w_pump <= 0 || q_boiler <= 0 || w_turbine <= 0 || q_condenser <= 0 ||
      w_net <= 0 || eta_th <= 0 || eta_th >= 1) {
    throw new RangeError("The selected IF97 states do not form a physically admissible positive-work Rankine cycle.");
  }

  assertNear(state2.entropy, state1.entropy, "ideal pump entropy");
  assertNear(state4.entropy, state3.entropy, "ideal turbine entropy");
  assertNear(q_boiler, w_net + q_condenser, "overall cycle energy closure", 1e-8);

  const values: Record<string, number> = {
    p_cond, p_boiler, T3,
    T1: state1.temperature,
    T2: state2.temperature,
    T4: state4.temperature,
    h1: state1.enthalpy,
    h2: state2.enthalpy,
    h3: state3.enthalpy,
    h4: state4.enthalpy,
    s1: state1.entropy,
    s2: state2.entropy,
    s3: state3.entropy,
    s4: state4.entropy,
    x1: state1.quality,
    x4: state4.quality,
    w_pump,
    q_boiler,
    w_turbine,
    q_condenser,
    w_net,
    eta_p_is: 1,
    eta_t_is: 1,
    eta_th
  };

  return projectTopicSystem(RANKINE_CYCLE_VARS_DB, values, sys, US_UNITS);
}
