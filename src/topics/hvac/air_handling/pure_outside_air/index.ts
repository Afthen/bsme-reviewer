import { PURE_AIR_VARS_DB } from "./schema.js";
import { PURE_AIR_RELATIONS } from "./relations.js";
import { createPureAirSystem } from "./system.js";

import type { TopicDescriptor } from "../../../../../types/topic.js";
export const pureOutsideAirTopic = Object.freeze({
  id: "hvac_pure_outside_air",
  title: "Pure Outside Air",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "100% outside air conditioning system",
  varsDb: PURE_AIR_VARS_DB,
  equations: PURE_AIR_RELATIONS,
  createSystem: createPureAirSystem,
}) satisfies TopicDescriptor<ReturnType<typeof createPureAirSystem>, Parameters<typeof createPureAirSystem>[0], typeof PURE_AIR_RELATIONS>;
