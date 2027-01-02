import { ECONOMICSDEFERREDANNUITY_VARS_DB } from "./schema.js";
import { ECONOMICSDEFERREDANNUITY_RELATIONS } from "./relations.js";
import { createEconomicsDeferredAnnuitySystem } from "./system.js";
export const economics_deferred_annuityTopic = Object.freeze({
  id: "economics_deferred_annuity",
  title: "Deferred Annuity",
  subject: "Engineering Economics",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ECONOMICSDEFERREDANNUITY_VARS_DB,
  equations: ECONOMICSDEFERREDANNUITY_RELATIONS,
  createSystem: createEconomicsDeferredAnnuitySystem
});
