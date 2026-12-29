/**
 * src/topics/machine_design/springs/period_frequency/index.js
 * Period and Frequency Topic.
 */

import { PERIOD_FREQUENCY_VARS_DB } from "@topics/machine_design/springs/period_frequency/schema.js";
import { PERIOD_FREQUENCY_RELATIONS } from "@topics/machine_design/springs/period_frequency/relations.js";
import { createPeriodFrequencySystem } from "@topics/machine_design/springs/period_frequency/system.js";

import type { SpringTopicDefinition } from "@topics/machine_design/springs/types.js";

export const periodFrequencyTopic = Object.freeze({
  id: "springs_period_frequency",
  title: "Spring Period & Frequency",
  subject: "Machine Design",
  category: "Springs",
  noun: "mass-spring oscillatory system",
  varsDb: PERIOD_FREQUENCY_VARS_DB,
  equations: PERIOD_FREQUENCY_RELATIONS,
  createSystem: createPeriodFrequencySystem
} satisfies SpringTopicDefinition);
