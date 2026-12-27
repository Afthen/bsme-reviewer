import { SHAFT_POWER_LOADS_VARS_DB } from "./schema.js";
import { SHAFT_POWER_LOADS_RELATIONS } from "./relations.js";
import { createShaftPowerLoadsSystem } from "./system.js";

interface ShaftPowerLoadsTopicDescriptor {
  readonly id: "shafting_power_and_loads";
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly noun: string;
  readonly varsDb: typeof SHAFT_POWER_LOADS_VARS_DB;
  readonly equations: typeof SHAFT_POWER_LOADS_RELATIONS;
  readonly createSystem: typeof createShaftPowerLoadsSystem;
}

export const shaftPowerLoadsTopic = Object.freeze({
  id: "shafting_power_and_loads",
  title: "Power, Transmission Loads & Bearing Reactions",
  subject: "Machine Design",
  category: "Shafting",
  noun: "rotating transmission shaft",
  varsDb: SHAFT_POWER_LOADS_VARS_DB,
  equations: SHAFT_POWER_LOADS_RELATIONS,
  createSystem: createShaftPowerLoadsSystem
}) satisfies ShaftPowerLoadsTopicDescriptor;
