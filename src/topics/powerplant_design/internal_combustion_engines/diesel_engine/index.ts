import type { TopicDescriptor } from "../../../../../types/topic.js";
import { DIESEL_ENGINE_VARS_DB } from "./schema.js";
import { DIESEL_ENGINE_RELATIONS } from "./relations.js";
import { createDieselEngineSystem } from "./system.js";

interface DieselEngineTopicDefinition extends TopicDescriptor<
  ReturnType<typeof createDieselEngineSystem>,
  Parameters<typeof createDieselEngineSystem>[0],
  typeof DIESEL_ENGINE_RELATIONS
> {
  readonly category: string;
  readonly categoryPath: readonly string[];
  readonly modelClassification: "synthetic-teaching-model";
  readonly empiricalValidation: false;
  readonly modelAssumptions: readonly string[];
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
