import { WORM_GEARS_EFFICIENCY_VARS_DB } from "./schema.js";
import { WORM_GEARS_EFFICIENCY_RELATIONS } from "./relations.js";
import { createWormGearsEfficiencySystem } from "./system.js";
export const wormGearsEfficiencyTopic = Object.freeze({
  id: "worm_gears_efficiency",
  title: "Worm Gear Efficiency",
  subject: "Machine Design",
  category: "Worm Gears",
  categoryPath: Object.freeze(["Worm Gears"]),
  noun: "worm gear drive efficiency",
  varsDb: WORM_GEARS_EFFICIENCY_VARS_DB,
  equations: WORM_GEARS_EFFICIENCY_RELATIONS,
  createSystem: createWormGearsEfficiencySystem
});
