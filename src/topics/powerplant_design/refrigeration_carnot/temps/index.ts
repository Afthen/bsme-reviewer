import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "refrigeration_carnot_temps",
  title: "Temperature Effect on COP",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Carnot Limits"]),
  noun: "Carnot COP with changing temperature lift",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Temperature lift is the difference between absolute hot and cold reservoir temperatures.", "The reversible COP falls as the temperature lift rises at fixed cold-space temperature."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "T_L", operator: "<", rightVariable: "T_H" }])
});
