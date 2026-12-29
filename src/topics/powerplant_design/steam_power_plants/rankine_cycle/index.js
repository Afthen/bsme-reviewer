/**
 * Canonical Powerplant Design leaf for the ideal simple steam Rankine cycle.
 */
import { RANKINE_CYCLE_VARS_DB } from "@topics/powerplant_design/steam_power_plants/rankine_cycle/schema.js";
import { RANKINE_CYCLE_RELATIONS } from "@topics/powerplant_design/steam_power_plants/rankine_cycle/relations.js";
import { createRankineCycleSystem } from "@topics/powerplant_design/steam_power_plants/rankine_cycle/system.js";
export const rankineCycleTopic = Object.freeze({
    id: "powerplant_design_rankine_cycle",
    title: "Ideal Simple Rankine Cycle",
    subject: "Powerplant Design",
    category: "Steam Power Plants",
    categoryPath: Object.freeze(["Steam Power Plants"]),
    noun: "ideal simple steam Rankine cycle",
    varsDb: RANKINE_CYCLE_VARS_DB,
    equations: RANKINE_CYCLE_RELATIONS,
    createSystem: createRankineCycleSystem,
    constraints: Object.freeze([
        { left: "p_cond", operator: "<", rightVariable: "p_boiler" }
    ])
});
