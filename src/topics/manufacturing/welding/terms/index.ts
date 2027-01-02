import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "welding_terms",
  title: "Welding Positions and Defects",
  subject: "Manufacturing Engineering",
  category: "Manufacturing",
  categoryPath: Object.freeze(['Manufacturing', 'Welding']),
  noun: "welding positions and defects",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "Values and constants follow the public data sheet for #1314."
  ]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
