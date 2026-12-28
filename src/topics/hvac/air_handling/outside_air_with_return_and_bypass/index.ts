import { BYPASS_AIR_VARS_DB } from "./schema.js";
import { BYPASS_AIR_RELATIONS } from "./relations.js";
import { createBypassAirSystem } from "./system.js";

import type { TopicDescriptor } from "../../../../../types/topic.js";
export const bypassAirTopic = Object.freeze({
  id: "hvac_bypass_air",
  title: "Coil with Bypass",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "cooling coil with bypass factor",
  varsDb: BYPASS_AIR_VARS_DB,
  equations: BYPASS_AIR_RELATIONS,
  createSystem: createBypassAirSystem,
}) satisfies TopicDescriptor<ReturnType<typeof createBypassAirSystem>, Parameters<typeof createBypassAirSystem>[0], typeof BYPASS_AIR_RELATIONS>;
