import { BYPASS_AIR_VARS_DB } from "./schema.js";
import { BYPASS_AIR_RELATIONS } from "./relations.js";
import { createBypassAirSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { RelationSpec } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem } from "../../../../core/topic_system_projection.js";
import type { AirHandlingSystemOptions } from "./system.js";

interface AirHandlingTopicDefinition {
  readonly id: string; readonly title: string; readonly subject: string; readonly category: string; readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>; readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: AirHandlingSystemOptions) => ProjectedTopicSystem;
}


export const bypassAirTopic = Object.freeze({
  id: "hvac_bypass_air",
  title: "Coil with Bypass",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "cooling coil with bypass factor",
  varsDb: BYPASS_AIR_VARS_DB,
  equations: BYPASS_AIR_RELATIONS,
  createSystem: createBypassAirSystem,
} satisfies AirHandlingTopicDefinition);
