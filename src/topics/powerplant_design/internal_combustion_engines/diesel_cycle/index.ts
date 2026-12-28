import type { TopicDescriptor } from "../../../../../types/topic.js";
/**
 * src/topics/powerplant_design/diesel_cycle/index.js
 * Ideal air-standard Diesel cycle with full state point chain and cognitive fading.
 */

import { DIESEL_CYCLE_VARS_DB } from "./schema.js";
import { DIESEL_CYCLE_RELATIONS } from "./relations.js";
import { createDieselCycleSystem } from "./system.js";
import { createDieselCycleTvSpatialView } from "./diagram.js";

interface DieselCycleTopicDefinition extends TopicDescriptor<
  ReturnType<typeof createDieselCycleSystem>,
  Parameters<typeof createDieselCycleSystem>[0],
  typeof DIESEL_CYCLE_RELATIONS
> {
  readonly modelClassification: "idealized-teaching-model";
  readonly empiricalValidation: false;
  readonly modelAssumptions: readonly string[];
  readonly createSpatialView: typeof createDieselCycleTvSpatialView;
}
export const dieselCycleTopic = Object.freeze({
  id: "powerplant_design_diesel_cycle",
  title: "Diesel Cycle (Ideal)",
  subject: "Powerplant Design",
  category: "Internal Combustion Engines",
  categoryPath: Object.freeze(["Internal Combustion Engines"]),
  noun: "ideal air-standard Diesel cycle",
  modelClassification: "idealized-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Air-standard ideal Diesel cycle with constant specific heats.","k = 1.4, cp = 1.0062 kJ/(kg·K), and cv = 0.7186 kJ/(kg·K) are synthetic fixed exercise assumptions.","Compression and cutoff ratios are sampled exercise inputs; results are not empirical engine-performance predictions."]),
  varsDb: DIESEL_CYCLE_VARS_DB,
  equations: DIESEL_CYCLE_RELATIONS,
  createSystem: createDieselCycleSystem,
  createSpatialView: createDieselCycleTvSpatialView
}) satisfies DieselCycleTopicDefinition;
