/**
 * src/topics/machine_design/pressure_vessels/thin_walled_cylinders/index.js
 * Thin-Walled Cylindrical Pressure Vessels Topic.
 */

import { THIN_WALLED_CYLINDERS_VARS_DB } from "./schema.js";
import { THIN_WALLED_CYLINDERS_RELATIONS } from "./relations.js";
import { createThinWalledCylindersSystem } from "./system.js";

import type { TopicDescriptor } from "../../../../../types/topic.js";
import type { PhysicalConstraint } from "../../../../core/physical_constraints.js";

interface ThinWalledCylindersTopicDescriptor extends TopicDescriptor<
  ReturnType<typeof createThinWalledCylindersSystem>,
  Parameters<typeof createThinWalledCylindersSystem>[0],
  typeof THIN_WALLED_CYLINDERS_RELATIONS
> {
  readonly constraints: readonly PhysicalConstraint[];
}

export const thinWalledCylindersTopic = Object.freeze({
  id: "pv_thin_walled_cylinders",
  title: "Thin-Walled Cylindrical Vessels",
  subject: "Machine Design",
  category: "Pressure Vessels",
  noun: "thin-walled cylindrical pressure vessel",
  varsDb: THIN_WALLED_CYLINDERS_VARS_DB,
  equations: THIN_WALLED_CYLINDERS_RELATIONS,
  // Conservative educational membrane-theory applicability: t/r_i < 0.1 (r_i/t > 10).
  // This is not a pressure-vessel code-design acceptance criterion.
  constraints: [{ left: "t", operator: "<" as const, rightVariable: "r_i", rightFactor: 0.1 }],
  createSystem: createThinWalledCylindersSystem
}) satisfies ThinWalledCylindersTopicDescriptor;
