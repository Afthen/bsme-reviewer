import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// Thermostatic expansion valve maintains superheat at the evaporator outlet (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_equipment_controls",
  title: "Refrigeration Controls",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Equipment"]),
  noun: "thermostatic expansion valve superheat",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Superheat is the outlet temperature minus the saturation temperature at the evaporating pressure.", "Temperatures in the difference are absolute or use a consistent temperature interval."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "T_sat", operator: "<", rightVariable: "T_out" }])
});
