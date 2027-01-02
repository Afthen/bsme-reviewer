import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// 1 ton = 3.517 kW (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_equipment_evaporators",
  title: "Evaporators",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Equipment"]),
  noun: "refrigerant evaporator energy balance",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Refrigerant absorbs heat in the evaporator at constant mass flow.", "The refrigerant enthalpy rises from saturated or slightly superheated inlet to vapor outlet."]),
  varsDb: VARS,
  equations: RELS,
  createSystem,
  constraints: Object.freeze([{ left: "h_in", operator: "<", rightVariable: "h_out" }])
});
