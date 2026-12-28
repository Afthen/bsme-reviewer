/**
 * src/topics/machine_design/pressure_vessels/thick_walled_cylinders/index.js
 * Thick-Walled Cylinders & Lamé Theory Topic.
 */

import { THICK_WALLED_CYLINDERS_VARS_DB } from "./schema.js";
import { THICK_WALLED_CYLINDERS_RELATIONS } from "./relations.js";
import { createThickWalledCylindersSystem } from "./system.js";
import { createThickWalledCylinderRecursiveSpatialView } from "./spatial_composition.js";

import type { TopicDescriptor } from "../../../../../types/topic.js";
import type { RelationConstraint } from "../../../../core/relation_builder.js";

interface ThickWalledCylindersTopicDescriptor extends TopicDescriptor<
  ReturnType<typeof createThickWalledCylindersSystem>,
  Parameters<typeof createThickWalledCylindersSystem>[0],
  typeof THICK_WALLED_CYLINDERS_RELATIONS
> {
  readonly constraints: readonly RelationConstraint[];
}

export const thickWalledCylindersTopic = Object.freeze({
  id: "pv_thick_walled_cylinders",
  title: "Thick-Walled Cylinders & Lamé Theory",
  subject: "Machine Design",
  category: "Pressure Vessels",
  noun: "thick-walled cylinder under internal pressure",
  varsDb: THICK_WALLED_CYLINDERS_VARS_DB,
  equations: THICK_WALLED_CYLINDERS_RELATIONS,
  constraints: Object.freeze(THICK_WALLED_CYLINDERS_RELATIONS.flatMap(relation => relation.constraints || [])),
  createSystem: createThickWalledCylindersSystem,
  createSpatialView: (system: ReturnType<typeof createThickWalledCylindersSystem>) => ({
    ...createThickWalledCylinderRecursiveSpatialView(system),
    title: "Thick-walled cylinder radial section",
    description: "A concentric inner bore and outer wall derived from the canonical Lamé system, with true radial proportions.",
    caption: "Radial cross-section is to scale: r_o = r_i + t. Vessel length and end closures are not represented."
  })
}) satisfies ThickWalledCylindersTopicDescriptor;
