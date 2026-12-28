import type { TopicDescriptor } from "../../../../../types/topic.js";
import { DIESEL_HEAT_BALANCE_VARS_DB } from "./schema.js";
import { DIESEL_HEAT_BALANCE_RELATIONS } from "./relations.js";
import { createDieselHeatBalanceSystem } from "./system.js";

interface DieselHeatBalanceTopicDefinition extends TopicDescriptor<
  ReturnType<typeof createDieselHeatBalanceSystem>,
  Parameters<typeof createDieselHeatBalanceSystem>[0],
  typeof DIESEL_HEAT_BALANCE_RELATIONS
> {
  readonly category: string;
  readonly categoryPath: readonly string[];
  readonly modelClassification: "synthetic-teaching-model";
  readonly empiricalValidation: false;
  readonly modelAssumptions: readonly string[];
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
