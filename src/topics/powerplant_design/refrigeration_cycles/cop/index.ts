import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "refrigeration_cycles_cop",
  title: "Vapour Compression COP",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cycles"]),
  noun: "vapour compression refrigeration cycle",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Ideal vapour compression cycle with steady flow and no pressure drops.", "Heat rejected at the condenser equals the refrigeration effect plus compressor work input."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
