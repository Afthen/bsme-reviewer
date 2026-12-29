import { TOWER_VARS_DB } from "./schema.js";
import { COOLING_TOWER_RELATIONS } from "./relations.js";
import { createCoolingTowerSystem, type CoolingTowerSystem, type CoolingTowerSystemOptions } from "./system.js";
import type { RelationSpec } from "../../../core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "../../../../types/engineering.js";

interface CoolingTowerTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: CoolingTowerSystemOptions) => CoolingTowerSystem;
}

export const coolingTowerTopic = Object.freeze({
  id: "hvac_cooling_tower",
  title: "Cooling Towers",
  subject: "Air Conditioning",
  noun: "induced draft cooling tower",
  varsDb: TOWER_VARS_DB,
  equations: COOLING_TOWER_RELATIONS,
  createSystem: createCoolingTowerSystem
} satisfies CoolingTowerTopicDefinition);
