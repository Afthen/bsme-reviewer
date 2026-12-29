import { createProcessFlowSpatialView } from "../../../../core/spatial/spatial_process_view.js";
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import type { ProjectedTopicSystem } from "../../../../core/knowledge/topic_system_projection.js";

function normalize(system: ProjectedTopicSystem, key: string, unit: string, dimension: string): number {
  const sourceUnit = system?._u?.[key];
  const rawValue = system?.[key];
  if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || typeof sourceUnit !== "string" || !sourceUnit.trim()) {
    throw new RangeError(`Chimney process field [${key}] requires a finite value and declared unit.`);
  }
  const value = convertUnitValue(rawValue, sourceUnit, unit, dimension);
  if (!Number.isFinite(value)) throw new RangeError(`Chimney process field [${key}] did not normalize to a finite value.`);
  return value;
}

function close(actual: number, expected: number, path: string): void {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
      Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * 1e-9) {
    throw new RangeError(`Chimney draft oracle failed [${path}]: ${actual} does not close to ${expected}.`);
  }
}

export function deriveChimneyDraftOracle(system: ProjectedTopicSystem) {
  const height = normalize(system, "h_chimney", "m", DIMENSIONS.LENGTH);
  const diameter = normalize(system, "d_chimney", "m", DIMENSIONS.LENGTH);
  const length = normalize(system, "L_chimney", "m", DIMENSIONS.LENGTH);
  const pressure = normalize(system, "P_atm", "Pa", DIMENSIONS.PRESSURE);
  const gasTemperature = normalize(system, "T_gas", "K", DIMENSIONS.TEMPERATURE);
  const airTemperature = normalize(system, "T_air", "K", DIMENSIONS.TEMPERATURE);
  const gasConstant = normalize(system, "R_g", "J/(kg*ΔK)", DIMENSIONS.SPECIFIC_GAS_CONSTANT);
  const airGasConstant = normalize(system, "R_air", "J/(kg*ΔK)", DIMENSIONS.SPECIFIC_GAS_CONSTANT);
  const massFlow = normalize(system, "m_gas", "kg/s", DIMENSIONS.MASS_FLOW);
  const gravity = normalize(system, "g", "m/s^2", DIMENSIONS.ACCELERATION);
  const velocity = normalize(system, "V_gas", "m/s", DIMENSIONS.VELOCITY);
  const draft = normalize(system, "P_draft", "Pa", DIMENSIONS.PRESSURE);
  const loss = normalize(system, "P_loss", "Pa", DIMENSIONS.PRESSURE);
  const available = normalize(system, "P_available", "Pa", DIMENSIONS.PRESSURE);
  const friction = system.f, minorLoss = system.K_total;
  if (typeof friction !== "number" || !Number.isFinite(friction) ||
      typeof minorLoss !== "number" || !Number.isFinite(minorLoss) || friction < 0 || minorLoss < 0 ||
      height <= 0 || diameter <= 0 || length <= 0 || massFlow <= 0) {
    throw new RangeError("Chimney geometry, flow, and resistance inputs must be finite and physically admissible.");
  }
  const rhoAir = pressure / (airGasConstant * airTemperature);
  const rhoGas = pressure / (gasConstant * gasTemperature);
  const area = Math.PI * diameter ** 2 / 4;
  const derivedVelocity = massFlow / (rhoGas * area);
  const derivedDraft = gravity * height * (rhoAir - rhoGas);
  const derivedLoss = (friction * length / diameter + minorLoss) * rhoGas * derivedVelocity ** 2 / 2;
  const derivedAvailable = derivedDraft - derivedLoss;
  close(velocity, derivedVelocity, "flue-gas velocity");
  close(draft, derivedDraft, "density-head draft");
  close(loss, derivedLoss, "friction and minor-loss pressure drop");
  close(available, derivedAvailable, "available natural draft");
  if (derivedAvailable <= 0) throw new RangeError("Natural draft must exceed the modeled flow resistance.");
  return Object.freeze({ rhoAir, rhoGas, area, velocity: derivedVelocity, draft: derivedDraft, loss: derivedLoss, available: derivedAvailable });
}

export function createChimneyRecursiveSpatialView(system: ProjectedTopicSystem, { configuration = {} }: { configuration?: Readonly<Record<string, unknown>> | undefined } = {}) {
  // Problem generation resolves only the selected solution path. The spatial
  // schematic must therefore not demand global closure from every dependent
  // field in that partially recomputed state; the independent oracle remains
  // available for canonical-system validation in domain tests.
  const height = normalize(system, "h_chimney", "m", DIMENSIONS.LENGTH);
  const view = createProcessFlowSpatialView({
    id: "chimney-natural-draft-flow",
    representationId: "process.natural-draft-chimney",
    validation: { status: "valid", validatorId: "powerplant.chimney.natural-draft-balance", version: "1" },
    title: "Natural-draft chimney process flow",
    description: "Hot flue gas leaves the boiler, rises through the chimney stack, and exits to atmosphere. Cooler ambient air outside the stack establishes the density head that drives natural draft.",
    caption: "Conceptual flue-gas path and buoyancy-draft arrangement; stack dimensions are not drawn to scale.",
    nodes: [
      { id: "ambient-air", label: "Ambient air", kind: "ambient-reference", order: 5, size: { width: 124, height: 48 }, ports: [] },
      { id: "boiler", label: "Boiler / hot flue gas", kind: "boiler-source", order: 10, size: { width: 144, height: 58 }, ports: [{ id: "gas-out", typeId: "flue-gas.mass-flow", direction: "out" }] },
      { id: "stack", label: `Chimney stack (H=${height.toFixed(1)} m)`, kind: "chimney-stack", order: 20, size: { width: 166, height: 72 }, ports: [{ id: "gas-in", typeId: "flue-gas.mass-flow", direction: "in" }, { id: "gas-out", typeId: "flue-gas.mass-flow", direction: "out" }] },
      { id: "flue-exit", label: "Flue gas out", kind: "atmospheric-outlet", order: 30, size: { width: 124, height: 48 }, ports: [{ id: "gas-in", typeId: "flue-gas.mass-flow", direction: "in" }] }
    ],
    edges: [
      { id: "boiler-to-stack", from: { instanceId: "boiler", portId: "gas-out" }, to: { instanceId: "stack", portId: "gas-in" } },
      { id: "stack-to-atmosphere", from: { instanceId: "stack", portId: "gas-out" }, to: { instanceId: "flue-exit", portId: "gas-in" } }
    ],
    configuration
  });
  return view;
}
