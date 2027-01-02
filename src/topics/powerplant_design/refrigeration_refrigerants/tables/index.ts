import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// R-134a table values: at -10 °C, P_sat = 2.006 bar = 200.6 kPa; at 40 °C, P_sat = 10.166 bar = 1016.6 kPa; temperatures 263.15 K and 313.15 K. Source: FluidProps R-134a saturation table, https://fluidprops.com/refrigerants/r134a/saturation-table/ (CoolProp 8.0.0; Tillner-Roth & Baehr 1994), rows -10 °C and 40 °C.
export const topic = Object.freeze({
  id: "refrigeration_refrigerants_tables",
  title: "Saturation Tables",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Refrigerants"]),
  noun: "R-134a saturation pressure-temperature lookup",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Saturation table values are read at the stated temperatures from a public R-134a table.", "Pressure ratio compares two saturation states."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "T_low", operator: "<", rightVariable: "T_high" }])
});
