import { createProcessFlowSpatialView } from "../../../../../core/spatial/spatial_process_view.js";
import { convertUnitValue } from "../../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../../core/physics/dimensions.js";
import type { ProjectedTopicSystem } from "../../../../../core/knowledge/topic_system_projection.js";

function normalize(system: ProjectedTopicSystem, key: string, unit: string, dimension: string): number {
  const sourceUnit = system?._u?.[key];
  const rawValue = system?.[key];
  if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || typeof sourceUnit !== "string" || !sourceUnit.trim()) {
    throw new RangeError(`Closed-heater field [${key}] requires a finite value and declared unit.`);
  }
  const value = convertUnitValue(rawValue, sourceUnit, unit, dimension);
  if (!Number.isFinite(value)) throw new RangeError(`Closed-heater field [${key}] did not normalize to a finite value.`);
  return value;
}

function close(actual: number, expected: number, path: string): void {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
      Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * 1e-9) {
    throw new RangeError(`Closed-heater oracle failed [${path}]: ${actual} does not close to ${expected}.`);
  }
}

export function deriveClosedFeedwaterHeaterOracle(system: ProjectedTopicSystem) {
  const feedwater = normalize(system, "m_flow", "kg/s", DIMENSIONS.MASS_FLOW);
  const bleed = normalize(system, "m_bleed", "kg/s", DIMENSIONS.MASS_FLOW);
  const drain = normalize(system, "m_drain", "kg/s", DIMENSIONS.MASS_FLOW);
  const hIn = normalize(system, "h_in", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const hOut = normalize(system, "h_out", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const hBleed = normalize(system, "h_bleed", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const hDrain = normalize(system, "h_drain", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const heat = normalize(system, "Q_flow", "kW", DIMENSIONS.POWER);
  if (feedwater <= 0 || bleed <= 0 || hOut <= hIn || hBleed <= hDrain) {
    throw new RangeError("Closed-heater streams require positive flow rates and positive enthalpy drops/rises.");
  }
  const feedwaterHeat = feedwater * (hOut - hIn);
  const steamHeat = bleed * (hBleed - hDrain);
  close(heat, feedwaterHeat, "feedwater-side heat gain");
  close(heat, steamHeat, "steam-side heat release");
  close(drain, bleed, "condensate mass continuity");
  return Object.freeze({ feedwater, bleed, drain, heat, feedwaterHeat, steamHeat, hIn, hOut, hBleed, hDrain });
}

export function createClosedFeedwaterRecursiveSpatialView(system: ProjectedTopicSystem, { configuration = {} }: { configuration?: Readonly<Record<string, unknown>> | undefined } = {}) {
  const oracle = deriveClosedFeedwaterHeaterOracle(system);
  const view = createProcessFlowSpatialView({
    id: "closed-feedwater-heater-flow",
    representationId: "process.closed-feedwater-heater",
    validation: { status: "valid", validatorId: "powerplant.closed-heater.surface-energy-and-mass-balance", version: "1" },
    title: "Closed feedwater-heater process flow",
    description: "Feedwater passes through the tube-side path while extraction steam condenses on the separate shell-side path. Heat crosses the separating surface; the two streams never mix.",
    caption: `Heat transfer closes on both sides: Q = ${oracle.heat.toFixed(1)} kW. Condensate flow equals extraction-steam flow (${oracle.bleed.toFixed(3)} kg/s). Separate stream paths; no mixing.`,
    nodes: [
      { id: "feedwater-in", label: "Feedwater in", kind: "water-stream", order: 10, size: { width: 128, height: 52 }, ports: [{ id: "out", typeId: "water.mass-flow", direction: "out" }] },
      { id: "extraction-steam", label: "Extraction steam in", kind: "steam-stream", order: 11, size: { width: 142, height: 52 }, ports: [{ id: "out", typeId: "steam.mass-flow", direction: "out" }] },
      { id: "heater", label: "Surface heat exchanger", kind: "closed-heater", order: 20, size: { width: 170, height: 82 }, ports: [
        { id: "water-in", typeId: "water.mass-flow", direction: "in" },
        { id: "water-out", typeId: "water.mass-flow", direction: "out" },
        { id: "steam-in", typeId: "steam.mass-flow", direction: "in" },
        { id: "drain-out", typeId: "water.mass-flow", direction: "out" }
      ] },
      { id: "feedwater-out", label: "Heated feedwater out", kind: "water-stream", order: 30, size: { width: 146, height: 52 }, ports: [{ id: "in", typeId: "water.mass-flow", direction: "in" }] },
      { id: "drain-out", label: "Condensate drain out", kind: "water-stream", order: 31, size: { width: 146, height: 52 }, ports: [{ id: "in", typeId: "water.mass-flow", direction: "in" }] }
    ],
    edges: [
      { id: "feedwater-to-heater", from: { instanceId: "feedwater-in", portId: "out" }, to: { instanceId: "heater", portId: "water-in" } },
      { id: "heater-to-feedwater-out", from: { instanceId: "heater", portId: "water-out" }, to: { instanceId: "feedwater-out", portId: "in" } },
      { id: "steam-to-heater", from: { instanceId: "extraction-steam", portId: "out" }, to: { instanceId: "heater", portId: "steam-in" } },
      { id: "heater-to-drain", from: { instanceId: "heater", portId: "drain-out" }, to: { instanceId: "drain-out", portId: "in" } }
    ],
    configuration
  });
  return Object.freeze({ ...view, oracle });
}
