import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// One day = 86,400 s; h_fg = 334 kJ/kg; 1 ton = 3.517 kW (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_cooling_load_ice",
  title: "Ice Plant Capacity",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cooling Load"]),
  noun: "ice plant freezing load",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Water freezes at 0 \u00b0C and the latent heat of fusion is 334 kJ/kg.", "The plant freezes the stated mass evenly over the operating day."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
