/**
 * src/topics/machine_design/stress/fatigue/index.js
 * Fatigue Strength, Marin Equation & Fluctuating Stress Criteria Topic.
 */
import { FATIGUE_VARS_DB } from "@topics/machine_design/stress/fatigue/schema.js";
import { FATIGUE_RELATIONS } from "@topics/machine_design/stress/fatigue/relations.js";
import { createFatigueSystem } from "@topics/machine_design/stress/fatigue/system.js";
export const fatigueTopic = Object.freeze({
    id: "stress_fatigue",
    title: "Fatigue, Marin & Fluctuating Stress",
    subject: "Machine Design",
    category: "Stress",
    noun: "cyclically loaded notched rotating steel bar",
    varsDb: FATIGUE_VARS_DB,
    equations: FATIGUE_RELATIONS,
    createSystem: createFatigueSystem
});
