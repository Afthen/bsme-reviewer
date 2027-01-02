import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// Water specific heat cp = 4.186 kJ/(kg*K); 1 ton = 3.517 kW (briefs/data-1312-refrigeration.md).
export const topic = Object.freeze({
  id: "refrigeration_cooling_load_chill",
  title: "Sensible Cooling Load",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Cooling Load"]),
  noun: "sensible water-chilling load",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Water specific heat is 4.186 kJ/(kg*K) at the states used here.", "The load is steady and only sensible cooling is counted."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
