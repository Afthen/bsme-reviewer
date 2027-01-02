import { WORM_GEARS_RATIO_VARS_DB } from "./schema.js";
import { WORM_GEARS_RATIO_RELATIONS } from "./relations.js";
import { createWormGearsRatioSystem } from "./system.js";
export const wormGearsRatioTopic = Object.freeze({
  id: "worm_gears_ratio",
  title: "Worm Gear Ratio",
  subject: "Machine Design",
  category: "Worm Gears",
  categoryPath: Object.freeze(["Worm Gears"]),
  noun: "worm and worm wheel set",
  varsDb: WORM_GEARS_RATIO_VARS_DB,
  equations: WORM_GEARS_RATIO_RELATIONS,
  createSystem: createWormGearsRatioSystem
});
