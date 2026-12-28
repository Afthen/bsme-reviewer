/**
 * Topic manifest for Industrial / Air Dryers under Air Conditioning.
 */
import { DRYER_VARS_DB } from "./schema.js";
import { DRYER_RELATIONS } from "./relations.js";
import { createDryerSystem } from "./system.js";
import type { TopicDescriptor } from "../../../../types/topic.js";

interface DryerTopicDefinition extends TopicDescriptor<
  ReturnType<typeof createDryerSystem>,
  Parameters<typeof createDryerSystem>[0],
  typeof DRYER_RELATIONS
> {}

export const dryersTopic = Object.freeze({
  id: "hvac_dryers",
  title: "Dryers",
  subject: "Air Conditioning",
  category: null,
  noun: "adiabatic air dryer",
  varsDb: DRYER_VARS_DB,
  equations: DRYER_RELATIONS,
  createSystem: createDryerSystem
} satisfies DryerTopicDefinition);
