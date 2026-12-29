/**
 * Canonical leaf for a bounded fuel-fired powerplant first-law energy balance.
 */
import { POWERPLANT_ENERGY_BALANCE_VARS_DB } from "./schema.js";
import { POWERPLANT_ENERGY_BALANCE_RELATIONS } from "./relations.js";
import { createPowerplantEnergyBalanceSystem } from "./system.js";
import { createPowerplantEnergyBalanceRecursiveSpatialView } from "./spatial_composition.js";
export const powerplantEnergyBalanceTopic = Object.freeze({
    id: "powerplant_design_energy_balance",
    title: "Powerplant Energy Balance",
    subject: "Powerplant Design",
    category: "Plant Operation",
    categoryPath: Object.freeze(["Plant Operation"]),
    noun: "fuel-fired thermal powerplant control volume",
    varsDb: POWERPLANT_ENERGY_BALANCE_VARS_DB,
    equations: POWERPLANT_ENERGY_BALANCE_RELATIONS,
    createSystem: createPowerplantEnergyBalanceSystem,
    createSpatialView: createPowerplantEnergyBalanceRecursiveSpatialView
});
