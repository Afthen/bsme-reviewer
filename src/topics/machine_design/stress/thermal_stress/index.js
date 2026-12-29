/**
 * src/topics/machine_design/stress/thermal_stress/index.js
 * Thermal Stress & Combined Thermal-Mechanical Loading Topic.
 */
import { THERMAL_STRESS_VARS_DB } from "@topics/machine_design/stress/thermal_stress/schema.js";
import { THERMAL_STRESS_RELATIONS } from "@topics/machine_design/stress/thermal_stress/relations.js";
import { createThermalStressSystem } from "@topics/machine_design/stress/thermal_stress/system.js";
export const thermalStressTopic = Object.freeze({
    id: "stress_thermal_stress",
    title: "Thermal Stress & Restrained Expansion",
    subject: "Machine Design",
    category: "Stress",
    noun: "thermally loaded structural bar assembly",
    varsDb: THERMAL_STRESS_VARS_DB,
    equations: THERMAL_STRESS_RELATIONS,
    createSystem: createThermalStressSystem
});
