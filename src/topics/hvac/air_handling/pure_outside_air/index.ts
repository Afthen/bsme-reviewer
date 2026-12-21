import { PURE_AIR_VARS_DB } from "./schema.js";
import { PURE_AIR_RELATIONS } from "./relations.js";
import { createPureAirSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { RelationSpec } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem } from "../../../../core/topic_system_projection.js";
import type { AirHandlingSystemOptions } from "./system.js";

interface AirHandlingTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: AirHandlingSystemOptions) => ProjectedTopicSystem;
}


export const pureOutsideAirTopic = Object.freeze({
  id: "hvac_pure_outside_air",
  title: "Pure Outside Air",
  subject: "Air Conditioning",
  category: "Air Handling",
  noun: "100% outside air conditioning system",
  varsDb: PURE_AIR_VARS_DB,
  equations: PURE_AIR_RELATIONS,
  createSystem: createPureAirSystem,
} satisfies AirHandlingTopicDefinition);
