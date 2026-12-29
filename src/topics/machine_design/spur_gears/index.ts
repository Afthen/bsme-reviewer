import { GEAR_RELATION_GRAPH } from "@topics/machine_design/spur_gears/relations.js";
import { GEAR_VARS_DB } from "@topics/machine_design/spur_gears/schema.js";
import { createGroundTruthSystem } from "@topics/machine_design/spur_gears/system.js";
import { createSpurGearRecursiveSpatialView } from "@topics/machine_design/spur_gears/spatial_composition.js";
import type { TopicDescriptor } from "@contracts/topic.js";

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
}) satisfies TopicDescriptor<SpurGearSystem>;
