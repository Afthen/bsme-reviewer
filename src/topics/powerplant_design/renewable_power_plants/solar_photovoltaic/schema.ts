/**
 * Variables for photovoltaic conversion, sampled irradiance, clipping, and energy yield.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";

interface SolarVariableDefinition {
  readonly name: string;
  readonly symbol: string;
  readonly dimension: string;
  readonly unit: string;
  readonly isInteger?: boolean;
  readonly statementCollection?: {
    readonly id: string;
    readonly title: string;
    readonly rowLabel: string;
    readonly index: number;
    readonly columnId: string;
    readonly columnLabel: string;
    readonly columnOrder: number;
  };
}

export function createSolarPvVarsDb(count: number = 12): Readonly<Record<string, SolarVariableDefinition>> {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A PV irradiance profile requires a positive safe-integer interval count.");
  }
  const samples: Record<string, SolarVariableDefinition> = {};
  for (let i = 1; i <= count + 1; i++) {
    const collection = (columnId: string, columnLabel: string, columnOrder: number) => ({
      statementCollection: {
        id: "solar-pv-operating-profile",
        title: "Solar photovoltaic operating profile",
        rowLabel: "Sample",
        index: i,
        columnId,
        columnLabel,
        columnOrder
      }
    });
    samples["G_" + i] = { name: "Plane-of-Array Irradiance at Sample " + i, symbol: "G_{" + i + "}", dimension: DIMENSIONS.IRRADIANCE, unit: "kW/m^2", ...collection("irradiance", "Plane-of-array irradiance", 1) };
    samples["P_dc_" + i] = { name: "PV DC Power at Sample " + i, symbol: "P_{DC," + i + "}", dimension: DIMENSIONS.POWER, unit: "kW", ...collection("dc-power", "PV DC power", 2) };
    samples["P_ac_unclipped_" + i] = { name: "Unclipped AC Power at Sample " + i, symbol: "P_{AC,u," + i + "}", dimension: DIMENSIONS.POWER, unit: "kW", ...collection("unclipped-ac-power", "Unclipped AC power", 3) };
    samples["f_clip_" + i] = { name: "Inverter Output Limiting Factor at Sample " + i, symbol: "f_{clip," + i + "}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", ...collection("inverter-limit", "Inverter limiting factor", 4) };
    samples["P_ac_" + i] = { name: "Delivered AC Power at Sample " + i, symbol: "P_{AC," + i + "}", dimension: DIMENSIONS.POWER, unit: "kW", ...collection("delivered-ac-power", "Delivered AC power", 5) };
  }
  const variables: Record<string, SolarVariableDefinition> = {
    ...samples,
    G_solar: { name: "Peak Plane-of-Array Solar Irradiance", symbol: "G_{peak}", dimension: DIMENSIONS.IRRADIANCE, unit: "kW/m^2" },
    A_array: { name: "Photovoltaic Array Collection Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2" },
    eta_module: { name: "PV Module Conversion Efficiency", symbol: "\\eta_{module}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_inverter: { name: "Inverter Efficiency", symbol: "\\eta_{inv}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_derate: { name: "Balance-of-System Derating Factor", symbol: "f_{derate}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_dc: { name: "Peak Photovoltaic DC Power", symbol: "P_{DC}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_ac_unclipped: { name: "Peak Unclipped AC Power", symbol: "P_{AC,u}", dimension: DIMENSIONS.POWER, unit: "kW" },
    f_clip: { name: "Peak Inverter Output Limiting Factor", symbol: "f_{clip}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_ac: { name: "Peak Delivered AC Power", symbol: "P_{AC}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_ac_rated: { name: "Inverter Rated AC Power", symbol: "P_{AC,rated}", dimension: DIMENSIONS.POWER, unit: "kW" },
    dt: { name: "Uniform Irradiance Sample Interval", symbol: "\\Delta t", dimension: DIMENSIONS.TIME, unit: "h" },
    N_intervals: { name: "Number of Irradiance Profile Intervals", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isInteger: true },
    t_sun: { name: "Solar Profile Duration", symbol: "T_{sun}", dimension: DIMENSIONS.TIME, unit: "h" },
    H_solar: { name: "Plane-of-Array Solar Irradiation", symbol: "H_{solar}", dimension: DIMENSIONS.ENERGY_PER_AREA, unit: "kWh/m^2" },
    E_solar_incident: { name: "Solar Energy Incident on Array", symbol: "E_{solar}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    E_gen: { name: "Electrical Energy Generated", symbol: "E_{gen}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    P_avg: { name: "Average AC Power over Profile", symbol: "P_{avg}", dimension: DIMENSIONS.POWER, unit: "kW" },
    E_rated: { name: "Rated-Energy Reference over Profile", symbol: "E_{rated}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    CF: { name: "Photovoltaic Capacity Factor", symbol: "CF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_yield: { name: "Array-to-AC Energy Yield Ratio", symbol: "\\eta_{yield}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
  };
  return Object.freeze(variables);
}
