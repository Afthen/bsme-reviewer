/**
 * src/topics/machine_design/springs/systems/series/index.js
 * Series Spring System topic with dynamic variadic n support.
 */

import { SERIES_VARS_DB, createSeriesVarsDb } from "@topics/machine_design/springs/systems/series/schema.js";
import { SERIES_RELATIONS, createSeriesRelations } from "@topics/machine_design/springs/systems/series/relations.js";
import { createSeriesSystem } from "@topics/machine_design/springs/systems/series/system.js";

import type { SpringNetworkTopicDefinition, SpringNetworkTopicInstance, SpringNetworkSystemOptions, SpringSystemGroundTruth } from "@topics/machine_design/springs/types.js";

export const springSeriesTopic = Object.freeze({
  id: "springs_series",
  title: "Springs in Series",
  subject: "Machine Design",
  category: "Springs",
  categoryPath: Object.freeze(["Springs", "Systems"]),
  noun: "series-connected spring system",
  varsDb: SERIES_VARS_DB,
  equations: SERIES_RELATIONS,
  createSystem: (opts?: SpringNetworkSystemOptions): SpringSystemGroundTruth => createSeriesSystem({ ...opts, count: 3 }),
  countRange: [2, 4] as const,
  instantiate: (n: number): SpringNetworkTopicInstance => ({
    varsDb: createSeriesVarsDb(n),
    equations: createSeriesRelations(n),
    createSystem: (opts?: SpringNetworkSystemOptions): SpringSystemGroundTruth => createSeriesSystem({ ...opts, count: n })
  })
} satisfies SpringNetworkTopicDefinition);
