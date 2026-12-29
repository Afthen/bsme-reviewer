import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
import { DIESEL_HEAT_BALANCE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/schema.js";
import { DIESEL_HEAT_BALANCE_RELATIONS } from "@topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/relations.js";
import { createDieselHeatBalanceSystem } from "@topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/system.js";

interface DieselHeatBalanceTopicDefinition {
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
  readonly equations: readonly RelationSpec[];
  readonly createSystem: typeof createDieselHeatBalanceSystem;
}
export const dieselHeatBalanceTopic = Object.freeze({
  id: "powerplant_design_diesel_heat_balance",
  title: "Diesel Heat Balance",
  subject: "Powerplant Design",
  category: "Internal Combustion Engines",
  categoryPath: Object.freeze(["Internal Combustion Engines"]),
  noun: "Diesel engine heat balance and thermal distribution",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["Fuel-energy fractions and cooling-water temperature rise are synthetic exercise inputs.","Water specific heat is held constant at 4.187 kJ/(kg·K); generated heat partitions are exercises, not measured engine test data."]),
  varsDb: DIESEL_HEAT_BALANCE_VARS_DB,
  equations: DIESEL_HEAT_BALANCE_RELATIONS,
  createSystem: createDieselHeatBalanceSystem,
}) satisfies DieselHeatBalanceTopicDefinition;
