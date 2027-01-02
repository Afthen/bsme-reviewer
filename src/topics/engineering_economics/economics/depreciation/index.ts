import { ECONOMICSDEPRECIATION_VARS_DB } from "./schema.js";
import { ECONOMICSDEPRECIATION_RELATIONS } from "./relations.js";
import { createEconomicsDepreciationSystem } from "./system.js";
export const economics_depreciationTopic = Object.freeze({
  id: "economics_depreciation",
  title: "Depreciation",
  subject: "Engineering Economics",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ECONOMICSDEPRECIATION_VARS_DB,
  equations: ECONOMICSDEPRECIATION_RELATIONS,
  createSystem: createEconomicsDepreciationSystem
});
