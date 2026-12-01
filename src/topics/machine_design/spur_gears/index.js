import { GEAR_RELATION_GRAPH } from "./relations.js";
import { GEAR_VARS_DB } from "./schema.js";
import { createGroundTruthSystem } from "./system.js";
import { createSpurGearMeshSpatialModel } from "./diagram.js";

export const spurGearsTopic = Object.freeze({
  id: "spur_gears",
  title: "Spur Gears",
  subject: "Machine Design",
  noun: "spur gear drive",
  varsDb: GEAR_VARS_DB,
  equations: GEAR_RELATION_GRAPH,
  createSystem: createGroundTruthSystem,
  createSpatialModel: createSpurGearMeshSpatialModel
});
