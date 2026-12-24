import { GEAR_RELATION_GRAPH } from "./relations.js";
import { GEAR_VARS_DB } from "./schema.js";
import { createGroundTruthSystem } from "./system.js";
import { createSpurGearRecursiveSpatialView } from "./spatial_composition.js";

type SpurGearSystem = ReturnType<typeof createGroundTruthSystem>;
type SpurGearSpatialView = ReturnType<typeof createSpurGearRecursiveSpatialView> & {
  readonly title: string;
  readonly description: string;
  readonly caption: string;
};

interface SpurGearTopicDescriptor {
  readonly id: "spur_gears";
  readonly title: string;
  readonly subject: string;
  readonly noun: string;
  readonly varsDb: typeof GEAR_VARS_DB;
  readonly equations: typeof GEAR_RELATION_GRAPH;
  readonly createSystem: typeof createGroundTruthSystem;
  readonly createSpatialView: (system: SpurGearSystem) => SpurGearSpatialView;
}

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
}) satisfies SpurGearTopicDescriptor;
