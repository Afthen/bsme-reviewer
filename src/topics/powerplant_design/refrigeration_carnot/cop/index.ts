import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "refrigeration_carnot_cop",
  title: "Carnot Refrigeration COP",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Carnot Limits"]),
  noun: "Carnot refrigeration cycle between two reservoirs",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Reservoir temperatures are absolute temperatures.", "The cycle is reversible and runs between constant-temperature reservoirs."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "T_L", operator: "<", rightVariable: "T_H" }])
});
