import { MIXED_AIR_VARS_DB } from "./schema.js";
import { MIXED_AIR_RELATIONS } from "./relations.js";
import { createMixedAirSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { RelationSpec } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem } from "../../../../core/topic_system_projection.js";
import type { AirHandlingSystemOptions } from "./system.js";

interface AirHandlingTopicDefinition {
  readonly id: string; readonly title: string; readonly subject: string; readonly category: string; readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>; readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: AirHandlingSystemOptions) => ProjectedTopicSystem;
}


export const mixedAirTopic = Object.freeze({
  id: "hvac_mixed_air",
  title: "Outside Air with Return",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "mixed air handling unit",
  varsDb: MIXED_AIR_VARS_DB,
  equations: MIXED_AIR_RELATIONS,
  createSystem: createMixedAirSystem,
} satisfies AirHandlingTopicDefinition);
