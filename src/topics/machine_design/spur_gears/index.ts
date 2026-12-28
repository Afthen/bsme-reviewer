import { GEAR_RELATION_GRAPH } from "./relations.js";
import { GEAR_VARS_DB } from "./schema.js";
import { createGroundTruthSystem } from "./system.js";
import { createSpurGearRecursiveSpatialView } from "./spatial_composition.js";
import type { TopicDescriptor } from "../../../../types/topic.js";

type SpurGearSystem = ReturnType<typeof createGroundTruthSystem>;
export const spurGearsTopic = Object.freeze({
  id: "spur_gears",
  title: "Spur Gears",
  subject: "Machine Design",
  noun: "spur gear drive",
  varsDb: GEAR_VARS_DB,
  equations: GEAR_RELATION_GRAPH,
  createSystem: createGroundTruthSystem,
  createSpatialView: (system: SpurGearSystem) => ({
    ...createSpurGearRecursiveSpatialView(system),
    title: "External spur-gear pitch mesh",
    description: "Two physically scaled pitch circles derived from the canonical spur-gear system and independently checked against tooth-count geometry.",
    caption: "Pitch-circle geometry only; involute tooth profiles are not represented."
  })
}) satisfies TopicDescriptor<SpurGearSystem, Parameters<typeof createGroundTruthSystem>[0], typeof GEAR_RELATION_GRAPH>;
