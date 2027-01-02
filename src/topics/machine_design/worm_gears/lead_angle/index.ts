import { WORM_GEARS_LEAD_ANGLE_VARS_DB } from "./schema.js";
import { WORM_GEARS_LEAD_ANGLE_RELATIONS } from "./relations.js";
import { createWormGearsLeadAngleSystem } from "./system.js";
export const wormGearsLeadAngleTopic = Object.freeze({
  id: "worm_gears_lead_angle",
  title: "Worm Lead Angle",
  subject: "Machine Design",
  category: "Worm Gears",
  categoryPath: Object.freeze(["Worm Gears"]),
  noun: "worm gear lead angle",
  varsDb: WORM_GEARS_LEAD_ANGLE_VARS_DB,
  equations: WORM_GEARS_LEAD_ANGLE_RELATIONS,
  createSystem: createWormGearsLeadAngleSystem
});
