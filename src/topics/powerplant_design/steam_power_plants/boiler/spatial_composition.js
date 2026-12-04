/**
 * Domain-validated recursive process view for a steady-flow steam boiler.
 */
import { createProcessFlowSpatialView } from "../../../../core/spatial_process_view.js";

function close(actual, expected, path, tolerance = 1e-9) {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
      Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * tolerance) {
    throw new RangeError(`Boiler spatial oracle failed [${path}]: ${actual} does not close to ${expected}.`);
  }
}

export function deriveBoilerProcessOracle(system) {
  if (!system || typeof system !== "object") throw new TypeError("Boiler process view requires the canonical system.");
  const required = ["m_flow", "h_in", "h_out", "m_f", "HV", "Q_flow", "Q_f", "eta_B"];
  for (const key of required) {
    if (!Number.isFinite(system[key])) throw new RangeError(`Boiler system field [${key}] must be finite.`);
  }
  if (system.m_flow <= 0 || system.m_f <= 0 || system.HV <= 0 || system.h_out <= system.h_in) {
    throw new RangeError("Boiler process inputs must describe positive fuel/steam flow and positive enthalpy rise.");
  }
  const heatToSteam = system.m_flow * (system.h_out - system.h_in);
  const fuelHeatInput = system.m_f * system.HV;
  const efficiency = heatToSteam / fuelHeatInput;
  close(system.Q_flow, heatToSteam, "steam-side heat rate");
  close(system.Q_f, fuelHeatInput, "fuel heat input");
  close(system.eta_B, efficiency, "boiler efficiency");
  if (efficiency <= 0 || efficiency > 1) throw new RangeError("Boiler efficiency must be in (0, 1].");
  return Object.freeze({ heatToSteam, fuelHeatInput, efficiency, steamFlow: system.m_flow, fuelFlow: system.m_f });
}

export function createBoilerRecursiveSpatialView(system, { configuration = {} } = {}) {
  const oracle = deriveBoilerProcessOracle(system);
  const view = createProcessFlowSpatialView({
    id: "boiler-process-flow",
    representationId: "process.steam-boiler",
    validation: {
      status: "valid",
      validatorId: "powerplant.boiler.steady-flow-energy-balance",
      version: "1"
    },
    title: "Steam boiler process flow",
    description: "Fuel heat and feedwater enter the boiler; steam leaves as the useful working-fluid output.",
    caption: "Schematic topology only; equipment size and node position are not physical dimensions.",
    nodes: [
      {
        id: "fuel",
        label: "Fuel input",
        kind: "fuel-stream",
        order: 10,
        size: { width: 112, height: 48 },
        ports: [{ id: "out", typeId: "fuel.mass-flow", direction: "out" }]
      },
      {
        id: "feedwater",
        label: "Feedwater",
        kind: "water-stream",
        order: 20,
        size: { width: 112, height: 48 },
        ports: [{ id: "out", typeId: "water.mass-flow", direction: "out" }]
      },
      {
        id: "boiler",
        label: "Boiler",
        kind: "steam-generator",
        order: 30,
        size: { width: 136, height: 72 },
        ports: [
          { id: "fuel-in", typeId: "fuel.mass-flow", direction: "in" },
          { id: "water-in", typeId: "water.mass-flow", direction: "in" },
          { id: "steam-out", typeId: "steam.mass-flow", direction: "out" }
        ]
      },
      {
        id: "steam",
        label: "Steam output",
        kind: "steam-stream",
        order: 40,
        size: { width: 112, height: 48 },
        ports: [{ id: "in", typeId: "steam.mass-flow", direction: "in" }]
      }
    ],
    edges: [
      { id: "fuel-to-boiler", from: { instanceId: "fuel", portId: "out" }, to: { instanceId: "boiler", portId: "fuel-in" } },
      { id: "feedwater-to-boiler", from: { instanceId: "feedwater", portId: "out" }, to: { instanceId: "boiler", portId: "water-in" } },
      { id: "boiler-to-steam", from: { instanceId: "boiler", portId: "steam-out" }, to: { instanceId: "steam", portId: "in" } }
    ],
    configuration
  });
  return Object.freeze({ ...view, oracle });
}
