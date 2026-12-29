import type { CompiledRelation, RelationSpec } from "@core/knowledge/relation_builder.js";
import type { ProjectedTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
import { dieselCycleTopic } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/index.js";
import { dieselEngineTopic } from "@topics/powerplant_design/internal_combustion_engines/diesel_engine/index.js";
import { dieselHeatBalanceTopic } from "@topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/index.js";

interface DieselTopicContract {
  readonly id: string;
  readonly title: string;
  readonly categoryPath: readonly string[];
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly (RelationSpec | CompiledRelation)[];
  readonly createSystem: (options?: { readonly sys?: "SI" | "US"; readonly rng?: () => number }) => ProjectedTopicSystem;
  readonly createSpatialView?: (system: Partial<ProjectedTopicSystem> & Readonly<Record<string, unknown>>) => unknown;
}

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
