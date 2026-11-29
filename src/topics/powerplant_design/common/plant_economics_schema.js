/**
 * Shared plant-performance quantities: load, operating time, capacity, and reserves.
 */
import { DIMENSIONS } from "../../../core/dimensions.js";

export const PLANT_ECONOMICS_VARS = Object.freeze({
  Avg_Load: { name: "Average Load", symbol: "P_{avg}", dimension: DIMENSIONS.POWER, unit: "kW" },
  Max_Load: { name: "Peak / Maximum Load", symbol: "P_{max}", dimension: DIMENSIONS.POWER, unit: "kW" },
  Rated_Cap: { name: "Rated Plant Capacity", symbol: "C_{rated}", dimension: DIMENSIONS.POWER, unit: "kW" },
  E_total: { name: "Total Energy Generated", symbol: "E_{total}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
  Hours_Op: { name: "Plant Operating Hours", symbol: "t_{op}", dimension: DIMENSIONS.TIME, unit: "h" },
  Hours_Period: { name: "Total Calendar Period", symbol: "t_{period}", dimension: DIMENSIONS.TIME, unit: "h" },
  Sum_Max_Loads: { name: "Sum of Individual Maximum Demands", symbol: "\\sum P_{max,i}", dimension: DIMENSIONS.POWER, unit: "kW" },
  P_total_max: { name: "Coincident Maximum System Demand", symbol: "P_{total,max}", dimension: DIMENSIONS.POWER, unit: "kW" },
  P_connected: { name: "Total Connected Load", symbol: "P_{connected}", dimension: DIMENSIONS.POWER, unit: "kW" },
  Reserve_Cap: { name: "Reserve Capacity", symbol: "P_{reserve}", dimension: DIMENSIONS.POWER, unit: "kW" },
  LF: { name: "Load Factor", symbol: "LF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  CF: { name: "Capacity Factor", symbol: "CF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  Use_Factor: { name: "Use Factor", symbol: "UF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  Reserve_Factor: { name: "Reserve Factor", symbol: "RF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  Reserve_Margin: { name: "Reserve Margin", symbol: "RM", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  Demand_Factor: { name: "Demand Factor", symbol: "DF_{demand}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  DF: { name: "Diversity Factor", symbol: "DF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});
