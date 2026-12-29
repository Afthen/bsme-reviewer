/**
 * src/topics/machine_design/springs/systems/parallel/index.js
 * Parallel Spring System topic with dynamic variadic n support.
 */

import { PARALLEL_VARS_DB, createParallelVarsDb } from "@topics/machine_design/springs/systems/parallel/schema.js";
import { PARALLEL_RELATIONS, createParallelRelations } from "@topics/machine_design/springs/systems/parallel/relations.js";
import { createParallelSystem } from "@topics/machine_design/springs/systems/parallel/system.js";

import type { SpringNetworkTopicDefinition, SpringNetworkTopicInstance, SpringNetworkSystemOptions, SpringSystemGroundTruth } from "@topics/machine_design/springs/types.js";

export const springParallelTopic = Object.freeze({
  id: "springs_parallel",
  title: "Springs in Parallel",
  subject: "Machine Design",
  category: "Springs",
  categoryPath: Object.freeze(["Springs", "Systems"]),
  noun: "parallel-connected spring system",
  varsDb: PARALLEL_VARS_DB,
  equations: PARALLEL_RELATIONS,
  createSystem: (opts?: SpringNetworkSystemOptions): SpringSystemGroundTruth => createParallelSystem({ ...opts, count: 3 }),
  countRange: [2, 4] as const,
  instantiate: (n: number): SpringNetworkTopicInstance => ({
    varsDb: createParallelVarsDb(n),
    equations: createParallelRelations(n),
    createSystem: (opts?: SpringNetworkSystemOptions): SpringSystemGroundTruth => createParallelSystem({ ...opts, count: n })
  })
} satisfies SpringNetworkTopicDefinition);
