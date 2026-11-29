/**
 * Variables for arbitrary-length piecewise-constant load curves and plant factors.
 */
import { DIMENSIONS } from "../../../../core/dimensions.js";

export function createVariableLoadsVarsDb(count = 3) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A load curve requires a positive safe-integer interval count.");
  }
  const vars = {};
  for (let i = 1; i <= count; i++) {
    vars["P_" + i] = {
      name: "Load in Period " + i, symbol: "P_" + i,
      dimension: DIMENSIONS.POWER, unit: "kW"
    };
    vars["t_" + i] = {
      name: "Duration of Period " + i, symbol: "t_" + i,
      dimension: DIMENSIONS.TIME, unit: "h"
    };
    vars["E_" + i] = {
      name: "Energy Generated in Period " + i, symbol: "E_" + i,
      dimension: DIMENSIONS.ENERGY, unit: "kWh"
    };
  }
  return Object.freeze({
    ...vars,
    E_total: { name: "Total Energy Generated", symbol: "E_{total}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    t_total: { name: "Total Operating Period", symbol: "t_{total}", dimension: DIMENSIONS.TIME, unit: "h" },
    P_avg: { name: "Average Load", symbol: "P_{avg}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_max: { name: "Maximum Demand", symbol: "P_{max}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_rated: { name: "Rated Plant Capacity", symbol: "P_{rated}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_connected: { name: "Connected Load", symbol: "P_{connected}", dimension: DIMENSIONS.POWER, unit: "kW" },
    sum_individual_max: { name: "Sum of Individual Maximum Demands", symbol: "\\sum P_{max,i}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_reserve: { name: "Reserve Capacity", symbol: "P_{reserve}", dimension: DIMENSIONS.POWER, unit: "kW" },
    LF: { name: "Load Factor", symbol: "LF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    CF: { name: "Capacity Factor", symbol: "CF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    reserve_margin: { name: "Reserve Margin Relative to Peak", symbol: "RM", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    demand_factor: { name: "Demand Factor", symbol: "DF_{demand}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    diversity_factor: { name: "Diversity Factor", symbol: "DF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
  });
}
export const VARIABLE_LOADS_VARS_DB = createVariableLoadsVarsDb(3);
