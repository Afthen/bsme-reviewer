import { AIR_PROPERTIES_VARS_DB } from "@topics/hvac/air_properties/schema.js";
import { AIR_PROPERTIES_RELATIONS } from "@topics/hvac/air_properties/relations.js";
import { createAirPropertiesSystem } from "@topics/hvac/air_properties/system.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

interface AirPropertiesTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string | null;
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: { sys?: TopicSystem; rng?: () => number }) => ProjectedTopicSystem;
}

export const airPropertiesTopic = Object.freeze({
  id: "hvac_air_properties",
  title: "Air Properties",
  subject: "Air Conditioning",
  category: null, // Sits directly under Air Conditioning folder alongside Air Handling
  noun: "psychrometric moist air sample",
  varsDb: AIR_PROPERTIES_VARS_DB,
  equations: AIR_PROPERTIES_RELATIONS,
  createSystem: createAirPropertiesSystem
} satisfies AirPropertiesTopicDefinition);
