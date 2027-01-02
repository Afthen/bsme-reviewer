import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// 12 h = 43,200 s; 1 ton = 3.517 kW (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_cooling_load_storage",
  title: "Cold Storage Product Load",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cooling Load"]),
  noun: "cold-storage product cooling load",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Product specific heat is constant over the stated cooling range.", "The load is spread evenly over the storage time."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
