import type { CompiledRelation, RelationSpec } from "../../src/core/relation_builder.js";
import type { ProjectedTopicSystem } from "../../src/core/topic_system_projection.js";
import type { TopicDescriptor } from "../../types/topic.js";
import type { TopicVariableDefinition } from "../../types/engineering.js";
import { dieselCycleTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/index.js";
import { dieselEngineTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_engine/index.js";
import { dieselHeatBalanceTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/index.js";

interface DieselTopicContract extends TopicDescriptor<
  ProjectedTopicSystem,
  Parameters<typeof dieselCycleTopic.createSystem>[0],
  typeof dieselCycleTopic.equations | typeof dieselEngineTopic.equations | typeof dieselHeatBalanceTopic.equations
> {}

const dieselTopics = [
  dieselCycleTopic,
  dieselEngineTopic,
  dieselHeatBalanceTopic
] satisfies readonly DieselTopicContract[];

const deterministicOptions = { sys: "SI" as const, rng: () => 0.5 };
const cycleState = dieselCycleTopic.createSystem(deterministicOptions);
const engineState = dieselEngineTopic.createSystem(deterministicOptions);
const heatBalanceState = dieselHeatBalanceTopic.createSystem(deterministicOptions);
const cycleDiagram = dieselCycleTopic.createSpatialView(cycleState);

void dieselTopics;
void engineState;
void heatBalanceState;
void cycleDiagram;
