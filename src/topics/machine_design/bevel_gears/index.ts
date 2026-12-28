import { BEVEL_GEAR_RELATIONS } from "./relations.js";
import { BEVEL_GEAR_VARS_DB } from "./schema.js";
import { createBevelGearSystem } from "./system.js";
import { createBevelGearSpatialView } from "./diagram.js";
import type { TopicDescriptor } from "../../../../types/topic.js";

export const bevelGearsTopic = Object.freeze({
  id: "bevel_gears",
  title: "Bevel Gears",
  subject: "Machine Design",
  noun: "straight bevel gear pair",
  varsDb: BEVEL_GEAR_VARS_DB,
  equations: BEVEL_GEAR_RELATIONS,
  createSystem: createBevelGearSystem,
  createSpatialView: createBevelGearSpatialView
}) satisfies TopicDescriptor<ReturnType<typeof createBevelGearSystem>, Parameters<typeof createBevelGearSystem>[0], typeof BEVEL_GEAR_RELATIONS>;
