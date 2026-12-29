/**
 * Canonical leaf for a bounded fuel-fired powerplant first-law energy balance.
 */
import { POWERPLANT_ENERGY_BALANCE_VARS_DB } from "@topics/powerplant_design/plant_operation/energy_balance/schema.js";
import { POWERPLANT_ENERGY_BALANCE_RELATIONS } from "@topics/powerplant_design/plant_operation/energy_balance/relations.js";
import { createPowerplantEnergyBalanceSystem } from "@topics/powerplant_design/plant_operation/energy_balance/system.js";
import { createPowerplantEnergyBalanceRecursiveSpatialView } from "@topics/powerplant_design/plant_operation/energy_balance/spatial_composition.js";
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
