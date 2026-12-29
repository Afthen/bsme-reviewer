import type { CompiledRelation, RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
import { DIESEL_ENGINE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_engine/schema.js";
import { DIESEL_ENGINE_RELATIONS } from "@topics/powerplant_design/internal_combustion_engines/diesel_engine/relations.js";
import { createDieselEngineSystem } from "@topics/powerplant_design/internal_combustion_engines/diesel_engine/system.js";

interface DieselEngineTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly categoryPath: readonly string[];
  readonly noun: string;
  readonly modelClassification: "synthetic-teaching-model";
  readonly empiricalValidation: false;
  readonly modelAssumptions: readonly string[];
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly (RelationSpec | CompiledRelation)[];
  readonly createSystem: typeof createDieselEngineSystem;
}
export const dieselEngineTopic = Object.freeze({
  id: "powerplant_design_diesel_engine",
  title: "Diesel Engine Machinery",
  subject: "Powerplant Design",
  category: "Internal Combustion Engines",
  categoryPath: Object.freeze(["Internal Combustion Engines"]),
  noun: "stationary Diesel engine powerplant",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Brake power, mechanical efficiency, heating value, brake thermal efficiency, and generator efficiency are sampled synthetic exercise inputs.","Generated power, fuel-flow, and efficiency balances are internally consistent scenarios, not measured or representative engine data."]),
  varsDb: DIESEL_ENGINE_VARS_DB,
  equations: DIESEL_ENGINE_RELATIONS,
  createSystem: createDieselEngineSystem,
}) satisfies DieselEngineTopicDefinition;
