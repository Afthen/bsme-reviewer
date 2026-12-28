import { coolingTowerTopic } from "../../src/topics/hvac/cooling_tower/index.js";
import { dryersTopic } from "../../src/topics/hvac/dryers/index.js";
import type { CoolingTowerSystem } from "../../src/topics/hvac/cooling_tower/system.js";
import type { ProjectedTopicSystem } from "../../src/core/topic_system_projection.js";
import type { TopicDescriptor } from "../../types/topic.js";
import type { TopicVariableDefinition } from "../../types/engineering.js";
import type { RelationSpec } from "../../src/core/relation_builder.js";

interface CoolingTowerTopicContract extends TopicDescriptor<
  CoolingTowerSystem,
  Parameters<typeof coolingTowerTopic.createSystem>[0],
  typeof coolingTowerTopic.equations
> {}

interface DryerTopicContract extends TopicDescriptor<
  ProjectedTopicSystem,
  Parameters<typeof dryersTopic.createSystem>[0],
  typeof dryersTopic.equations
> {}

const coolingTower: CoolingTowerTopicContract = coolingTowerTopic;
const dryers: DryerTopicContract = dryersTopic;

const towerSystem: CoolingTowerSystem = coolingTower.createSystem({ sys: "MIXED", rng: () => 0.5 });
const dryerSystem: ProjectedTopicSystem = dryers.createSystem({ sys: "US", rng: () => 0.5 });

void [coolingTower.id, coolingTower.varsDb, coolingTower.equations, towerSystem];
void [dryers.id, dryers.varsDb, dryers.equations, dryerSystem];
