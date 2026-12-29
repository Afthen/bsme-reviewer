/**
 * Domain-validated recursive process view for a steady-flow steam boiler.
 */
import { createProcessFlowSpatialView } from "../../../../core/spatial/spatial_process_view.js";
import type { ProcessFlowSpatialView } from "../../../../core/spatial/spatial_process_view.js";
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";

type BoilerProcessQuantity = "m_flow" | "h_in" | "h_out" | "m_f" | "HV" | "Q_flow" | "Q_f";

interface BoilerProcessSystem {
  readonly m_flow?: number;
  readonly h_in?: number;
  readonly h_out?: number;
  readonly m_f?: number;
  readonly HV?: number;
  readonly Q_flow?: number;
  readonly Q_f?: number;
  readonly _u?: Readonly<Partial<Record<BoilerProcessQuantity, string>>>;
}

interface BoilerProcessOracle {
  readonly heatToSteam: number;
  readonly fuelHeatInput: number;
  readonly efficiency: number;
  readonly steamFlow: number;
  readonly fuelFlow: number;
  readonly inletEnthalpy: number;
  readonly outletEnthalpy: number;
}

interface BoilerSpatialViewOptions {
  readonly configuration?: Readonly<Record<string, unknown>>;
}

function close(actual: number, expected: number, path: string, tolerance = 1e-9): void {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
      Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * tolerance) {
    throw new RangeError(
      `Boiler spatial oracle failed [${path}]: ${actual} does not close to ${expected}.`
    );
  }
}

export function deriveBoilerProcessOracle(system: BoilerProcessSystem): BoilerProcessOracle {
  if (!system || typeof system !== "object") throw new TypeError("Boiler process view requires the canonical system.");
  const normalize = (key: BoilerProcessQuantity, targetUnit: string, dimension: string): number => {
    const unit = system._u?.[key];
    const value = system[key];
    if (typeof unit !== "string" || !unit.trim() || typeof value !== "number" || !Number.isFinite(value)) {
      throw new RangeError(`Boiler system field [${key}] requires a finite value and declared unit.`);
    }
    const normalized = convertUnitValue(value, unit, targetUnit, dimension);
    if (!Number.isFinite(normalized)) throw new RangeError(`Boiler system field [${key}] did not normalize to a finite value.`);
    return normalized;
  };
  const steamFlow = normalize("m_flow", "kg/s", DIMENSIONS.MASS_FLOW);
  const inletEnthalpy = normalize("h_in", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const outletEnthalpy = normalize("h_out", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const fuelFlow = normalize("m_f", "kg/s", DIMENSIONS.MASS_FLOW);
  const heatingValue = normalize("HV", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY);
  const heatToSteam = normalize("Q_flow", "kW", DIMENSIONS.POWER);
  const fuelHeatInput = normalize("Q_f", "kW", DIMENSIONS.POWER);
  if (steamFlow <= 0 || fuelFlow <= 0 || heatingValue <= 0 || outletEnthalpy <= inletEnthalpy) {
    throw new RangeError("Boiler process inputs must describe positive fuel/steam flow and positive enthalpy rise.");
  }
  const expectedSteamHeat = steamFlow * (outletEnthalpy - inletEnthalpy);
  const expectedFuelHeat = fuelFlow * heatingValue;
  close(heatToSteam, expectedSteamHeat, "steam-side heat rate");
  close(fuelHeatInput, expectedFuelHeat, "fuel heat input");
  const efficiency = expectedSteamHeat / expectedFuelHeat;
  if (efficiency <= 0 || efficiency > 1) throw new RangeError("Derived boiler efficiency must be in (0, 1].");
  return Object.freeze({ heatToSteam, fuelHeatInput, efficiency, steamFlow, fuelFlow, inletEnthalpy, outletEnthalpy });
}

export function createBoilerRecursiveSpatialView(
  system: BoilerProcessSystem,
  { configuration = {} }: BoilerSpatialViewOptions = {}
): Readonly<ProcessFlowSpatialView & { readonly oracle: BoilerProcessOracle }> {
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
