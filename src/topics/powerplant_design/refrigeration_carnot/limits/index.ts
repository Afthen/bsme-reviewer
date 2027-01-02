import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "refrigeration_carnot_limits",
  title: "Carnot Limits",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Carnot Limits"]),
  noun: "maximum COP and minimum work of a refrigeration cycle",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["The reversible COP is the upper limit for the stated reservoir temperatures.", "Minimum work input is the refrigeration effect divided by the reversible COP."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "T_L", operator: "<", rightVariable: "T_H" }])
});
