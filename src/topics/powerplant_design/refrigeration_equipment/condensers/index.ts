import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// Water cp = 4.186 kJ/(kg*K) (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_equipment_condensers",
  title: "Condensers",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Equipment"]),
  noun: "refrigerant condenser and cooling-water circuit",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Condenser rejects the refrigeration effect plus compressor work input.", "Cooling water specific heat is 4.186 kJ/(kg*K) and the water temperature rise is steady."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
