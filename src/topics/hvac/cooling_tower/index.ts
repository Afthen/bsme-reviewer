import { TOWER_VARS_DB } from "./schema.js";
import { COOLING_TOWER_RELATIONS } from "./relations.js";
import { createCoolingTowerSystem } from "./system.js";
import type { TopicDescriptor } from "../../../../types/topic.js";

interface CoolingTowerTopicDefinition extends TopicDescriptor<
  ReturnType<typeof createCoolingTowerSystem>,
  Parameters<typeof createCoolingTowerSystem>[0],
  typeof COOLING_TOWER_RELATIONS
> {}

export const coolingTowerTopic = Object.freeze({
  id: "hvac_cooling_tower",
  title: "Cooling Towers",
  subject: "Air Conditioning",
  noun: "induced draft cooling tower",
  varsDb: TOWER_VARS_DB,
  equations: COOLING_TOWER_RELATIONS,
  createSystem: createCoolingTowerSystem
} satisfies CoolingTowerTopicDefinition);
