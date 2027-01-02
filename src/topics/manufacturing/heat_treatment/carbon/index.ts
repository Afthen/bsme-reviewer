import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "heat_treatment_carbon",
  title: "Plain Carbon Steel Classes",
  subject: "Manufacturing Engineering",
  category: "Manufacturing",
  categoryPath: Object.freeze(['Manufacturing', 'Heat Treatment']),
  noun: "plain carbon steel classes",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "Values and constants follow the public data sheet for #1314."
  ]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
