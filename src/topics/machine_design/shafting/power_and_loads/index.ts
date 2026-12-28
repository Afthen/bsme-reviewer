import type { TopicDescriptor } from "../../../../../types/topic.js";
import { SHAFT_POWER_LOADS_VARS_DB } from "./schema.js";
import { SHAFT_POWER_LOADS_RELATIONS } from "./relations.js";
import { createShaftPowerLoadsSystem } from "./system.js";

interface ShaftPowerLoadsTopicDescriptor extends TopicDescriptor<
  ReturnType<typeof createShaftPowerLoadsSystem>,
  Parameters<typeof createShaftPowerLoadsSystem>[0],
  typeof SHAFT_POWER_LOADS_RELATIONS
> {}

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
