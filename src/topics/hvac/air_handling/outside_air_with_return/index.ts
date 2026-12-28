import { MIXED_AIR_VARS_DB } from "./schema.js";
import { MIXED_AIR_RELATIONS } from "./relations.js";
import { createMixedAirSystem } from "./system.js";

import type { TopicDescriptor } from "../../../../../types/topic.js";
export const mixedAirTopic = Object.freeze({
  id: "hvac_mixed_air",
  title: "Outside Air with Return",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "mixed air handling unit",
  varsDb: MIXED_AIR_VARS_DB,
  equations: MIXED_AIR_RELATIONS,
  createSystem: createMixedAirSystem,
}) satisfies TopicDescriptor<ReturnType<typeof createMixedAirSystem>, Parameters<typeof createMixedAirSystem>[0], typeof MIXED_AIR_RELATIONS>;
