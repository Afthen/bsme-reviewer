import { coolingTowerTopic } from "../../src/topics/hvac/cooling_tower/index.js";
import { dryersTopic } from "../../src/topics/hvac/dryers/index.js";
import type { CoolingTowerSystem } from "../../src/topics/hvac/cooling_tower/system.js";
import type { ProjectedTopicSystem } from "../../src/core/knowledge/topic_system_projection.js";
import type { TopicVariableDefinition } from "../../types/engineering.js";
import type { RelationSpec } from "../../src/core/knowledge/relation_builder.js";

interface CoolingTowerTopicContract {
  readonly id: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: { readonly sys?: "SI" | "US" | "MIXED" | null; readonly rng?: () => number }) => CoolingTowerSystem;
}

interface DryerTopicContract {
  readonly id: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: { readonly sys?: "SI" | "US"; readonly rng?: () => number }) => ProjectedTopicSystem;
}

const coolingTower: CoolingTowerTopicContract = coolingTowerTopic;
const dryers: DryerTopicContract = dryersTopic;

const towerSystem: CoolingTowerSystem = coolingTower.createSystem({ sys: "MIXED", rng: () => 0.5 });
const dryerSystem: ProjectedTopicSystem = dryers.createSystem({ sys: "US", rng: () => 0.5 });

void [coolingTower.id, coolingTower.varsDb, coolingTower.equations, towerSystem];
void [dryers.id, dryers.varsDb, dryers.equations, dryerSystem];
