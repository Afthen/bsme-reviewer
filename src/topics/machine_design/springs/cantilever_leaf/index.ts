/**
 * src/topics/machine_design/springs/cantilever_leaf/index.js
 * Cantilever Leaf Spring Topic.
 */

import { CANTILEVER_LEAF_VARS_DB } from "@topics/machine_design/springs/cantilever_leaf/schema.js";
import { CANTILEVER_LEAF_RELATIONS } from "@topics/machine_design/springs/cantilever_leaf/relations.js";
import { createCantileverLeafSystem } from "@topics/machine_design/springs/cantilever_leaf/system.js";

import type { SpringTopicDefinition } from "@topics/machine_design/springs/types.js";

export const cantileverLeafTopic = Object.freeze({
  id: "springs_cantilever_leaf",
  title: "Cantilever Leaf Springs",
  subject: "Machine Design",
  category: "Springs",
  noun: "graduated-length cantilever leaf spring",
  varsDb: CANTILEVER_LEAF_VARS_DB,
  equations: CANTILEVER_LEAF_RELATIONS,
  createSystem: createCantileverLeafSystem
} satisfies SpringTopicDefinition);
