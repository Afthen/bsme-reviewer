import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// One refrigeration ton = 3.517 kW (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_cycles_capacity",
  title: "Refrigeration Capacity and Tonnage",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cycles"]),
  noun: "vapour compression refrigeration capacity",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["One refrigeration ton is 3.517 kW.", "Refrigerant enthalpy change is measured across the evaporator at constant mass flow."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "h4", operator: "<", rightVariable: "h1" }])
});
