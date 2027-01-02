import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "refrigeration_cycles_actual",
  title: "Actual Cycle Losses",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cycles"]),
  noun: "actual vapour compression refrigeration cycle",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Compressor isentropic efficiency scales the ideal COP and work.", "Line pressure drops and other losses are grouped into the compressor efficiency at this level."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
