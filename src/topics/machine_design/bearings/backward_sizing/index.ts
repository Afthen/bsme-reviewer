import { BEARINGS_BACKWARD_SIZING_VARS_DB } from "./schema.js";
import { BEARINGS_BACKWARD_SIZING_RELATIONS } from "./relations.js";
import { createBearingsBackwardSizingSystem } from "./system.js";
export const bearingsBackwardSizingTopic = Object.freeze({
  id: "bearings_backward_sizing",
  title: "Bearing Selection from Target Life",
  subject: "Machine Design",
  category: "Bearings",
  categoryPath: Object.freeze(["Bearings"]),
  noun: "bearing selected from a target life and load",
  varsDb: BEARINGS_BACKWARD_SIZING_VARS_DB,
  equations: BEARINGS_BACKWARD_SIZING_RELATIONS,
  createSystem: createBearingsBackwardSizingSystem
});
