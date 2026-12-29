/**
 * src/topics/machine_design/springs/helical_coil/index.js
 * Round-wire Helical Coil Spring Topic.
 */

import { HELICAL_COIL_VARS_DB } from "@topics/machine_design/springs/helical_coil/schema.js";
import { HELICAL_COIL_RELATIONS } from "@topics/machine_design/springs/helical_coil/relations.js";
import { createHelicalCoilSystem } from "@topics/machine_design/springs/helical_coil/system.js";

import type { SpringTopicDefinition } from "@topics/machine_design/springs/types.js";

export const helicalCoilTopic = Object.freeze({
  id: "springs_helical_coil",
  title: "Helical Coil Springs",
  subject: "Machine Design",
  category: "Springs",
  noun: "helical coil spring (round wire)",
  varsDb: HELICAL_COIL_VARS_DB,
  equations: HELICAL_COIL_RELATIONS,
  createSystem: createHelicalCoilSystem
} satisfies SpringTopicDefinition);
