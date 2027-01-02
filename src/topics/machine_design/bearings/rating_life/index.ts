import { BEARINGS_RATING_LIFE_VARS_DB } from "./schema.js";
import { BEARINGS_RATING_LIFE_RELATIONS } from "./relations.js";
import { createBearingsRatingLifeSystem } from "./system.js";
export const bearingsRatingLifeTopic = Object.freeze({
  id: "bearings_rating_life",
  title: "Bearing Rating Life",
  subject: "Machine Design",
  category: "Bearings",
  categoryPath: Object.freeze(["Bearings"]),
  noun: "deep-groove ball bearing under a steady equivalent load",
  varsDb: BEARINGS_RATING_LIFE_VARS_DB,
  equations: BEARINGS_RATING_LIFE_RELATIONS,
  createSystem: createBearingsRatingLifeSystem
});
