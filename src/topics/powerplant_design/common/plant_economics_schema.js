/**
 * Shared powerplant load, capacity, energy, reserve, and diversity quantities.
 */
import { DIMENSIONS } from "../../../core/physics/dimensions.js";
export const PLANT_ECONOMICS_VARS = Object.freeze({
    Avg_Load: { name: "Average Load", symbol: "P_{avg}", dimension: DIMENSIONS.POWER, unit: "kW" },
    Max_Load: { name: "Coincident Peak Load", symbol: "P_{max}", dimension: DIMENSIONS.POWER, unit: "kW" },
    Rated_Cap: { name: "Plant Rated Capacity", symbol: "P_{capacity}", dimension: DIMENSIONS.POWER, unit: "kW" },
    E_total: { name: "Actual Energy Produced", symbol: "E_{actual}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    E_max: { name: "Maximum Possible Energy for the Period", symbol: "E_{max}", dimension: DIMENSIONS.ENERGY, unit: "kWh" },
    Hours_Period: { name: "Total Load-Profile Period", symbol: "T", dimension: DIMENSIONS.TIME, unit: "h" },
    Sum_Max_Loads: { name: "Sum of Individual Child Maximum Demands", symbol: "P_{sum,max}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_total_max: { name: "Coincident Maximum System Demand", symbol: "P_{total,max}", dimension: DIMENSIONS.POWER, unit: "kW" },
    ROP: { name: "Reserve Over Peak (Capacity Minus Peak Load)", symbol: "ROP", dimension: DIMENSIONS.POWER, unit: "kW" },
    Reserve_Margin: { name: "Reserve-to-Peak Ratio", symbol: "RM", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    LF: { name: "Load Factor", symbol: "LF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    CF: { name: "Capacity Factor", symbol: "CF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    DF: { name: "Diversity Factor at the Root Demand System", symbol: "DF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});
