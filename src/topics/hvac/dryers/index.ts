/**
 * Topic manifest for Industrial / Air Dryers under Air Conditioning.
 */
import { DRYER_VARS_DB } from "@topics/hvac/dryers/schema.js";
import { DRYER_RELATIONS } from "@topics/hvac/dryers/relations.js";
import { createDryerSystem, type DryerSystemOptions } from "@topics/hvac/dryers/system.js";
import type { ProjectedTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface DryerTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string | null;
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: DryerSystemOptions) => ProjectedTopicSystem;
}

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
