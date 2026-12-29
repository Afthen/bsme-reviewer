/**
 * Canonical leaf for actual Brayton performance with equipment efficiencies and combustor pressure loss.
 */
import { ACTUAL_BRAYTON_VARS_DB } from "@topics/powerplant_design/gas_turbine_power_plants/actual_brayton/schema.js";
import { ACTUAL_BRAYTON_RELATIONS } from "@topics/powerplant_design/gas_turbine_power_plants/actual_brayton/relations.js";
import { createActualBraytonSystem } from "@topics/powerplant_design/gas_turbine_power_plants/actual_brayton/system.js";
import { createBraytonRecursiveSpatialView } from "@topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/spatial_composition.js";
export const actualBraytonTopic = Object.freeze({
    id: "powerplant_design_actual_brayton",
    title: "Actual Brayton Cycle",
    subject: "Powerplant Design",
    category: "Gas Turbine Power Plants",
    categoryPath: Object.freeze(["Gas Turbine Power Plants"]),
    noun: "gas-turbine cycle with non-isentropic compressor and turbine behavior",
    varsDb: ACTUAL_BRAYTON_VARS_DB,
    equations: ACTUAL_BRAYTON_RELATIONS,
    createSystem: createActualBraytonSystem,
    createSpatialView: createBraytonRecursiveSpatialView
});
