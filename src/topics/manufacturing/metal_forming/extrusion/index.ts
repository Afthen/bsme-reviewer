import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

export const topic = Object.freeze({
  id: "metal_forming_extrusion",
  title: "Extrusion Ratio and Force",
  subject: "Manufacturing Engineering",
  category: "Manufacturing",
  categoryPath: Object.freeze(['Manufacturing', 'Metal Forming']),
  noun: "extrusion ratio and force",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "Values and constants follow the public data sheet for #1314."
  ]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
