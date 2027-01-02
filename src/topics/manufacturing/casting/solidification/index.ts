import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "casting_solidification",
  title: "Chvorinov Solidification Time",
  subject: "Manufacturing Engineering",
  category: "Manufacturing",
  categoryPath: Object.freeze(['Manufacturing', 'Casting']),
  noun: "Chvorinov solidification time ratio",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "Values and constants follow the public data sheet for #1314."
  ]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
