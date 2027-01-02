import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "plant_safety_law",
  title: "Plant Safety Rules",
  subject: "Industrial Plant Engineering",
  category: "Plant Safety",
  categoryPath: Object.freeze(["Plant Safety", "BOSH"]),
  noun: "plant safety rules",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "Numeric values are code limits from DOLE OSHS Rule 1064 and Rule 1413, RA 11058 section 16, and DO 198-18 section 16.",
    "Constants that assume a unit carry requiredUnits; balances without constants do not."
  ]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
