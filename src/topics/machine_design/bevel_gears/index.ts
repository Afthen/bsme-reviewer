import { BEVEL_GEAR_RELATIONS } from "./relations.js";
import { BEVEL_GEAR_VARS_DB } from "./schema.js";
import { createBevelGearSystem } from "./system.js";
import { createBevelGearSpatialView } from "./diagram.js";

interface BevelGearTopicDescriptor {
  readonly id: "bevel_gears";
  readonly title: string;
  readonly subject: string;
  readonly noun: string;
  readonly varsDb: typeof BEVEL_GEAR_VARS_DB;
  readonly equations: typeof BEVEL_GEAR_RELATIONS;
  readonly createSystem: typeof createBevelGearSystem;
  readonly createSpatialView: typeof createBevelGearSpatialView;
}

export const bevelGearsTopic = Object.freeze({
  id: "bevel_gears",
  title: "Bevel Gears",
  subject: "Machine Design",
  noun: "straight bevel gear pair",
  varsDb: BEVEL_GEAR_VARS_DB,
  equations: BEVEL_GEAR_RELATIONS,
  createSystem: createBevelGearSystem,
  createSpatialView: createBevelGearSpatialView
}) satisfies BevelGearTopicDescriptor;
