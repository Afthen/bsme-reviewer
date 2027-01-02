import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// R-134a saturated table at -10 °C: T = 263.15 K, h_f = 186.70 kJ/kg, h_g = 392.66 kJ/kg, rho_f = 1327.13 kg/m^3, rho_g = 10.04 kg/m^3. Source: FluidProps R-134a saturation table, https://fluidprops.com/refrigerants/r134a/saturation-table/ (CoolProp 8.0.0; Tillner-Roth & Baehr 1994), row -10 °C. The table prints h_fg = 205.97 kJ/kg after rounding; the stored difference is h_g - h_f = 205.96 kJ/kg.
export const topic = Object.freeze({
  id: "refrigeration_refrigerants_properties",
  title: "Refrigerant Properties",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Refrigerants"]),
  noun: "R-134a saturation properties",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Properties come from the saturated R-134a table at -10 \u00b0C.", "Enthalpy difference is independent of the reference state."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "h_f", operator: "<", rightVariable: "h_g" }])
});
