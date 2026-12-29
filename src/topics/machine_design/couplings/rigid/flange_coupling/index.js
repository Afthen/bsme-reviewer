/**
 * Rigid flange coupling: bolt-group, flange, hub, and shaft-key interfaces.
 */
import { FLANGE_COUPLING_VARS_DB } from "@topics/machine_design/couplings/rigid/flange_coupling/schema.js";
import { FLANGE_COUPLING_RELATIONS } from "@topics/machine_design/couplings/rigid/flange_coupling/relations.js";
import { createFlangeCouplingSystem } from "@topics/machine_design/couplings/rigid/flange_coupling/system.js";
export const flangeCouplingTopic = Object.freeze({
    id: "couplings_rigid_flange",
    title: "Flange Couplings",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: Object.freeze(["Couplings", "Rigid"]),
    noun: "rigid flange coupling",
    varsDb: FLANGE_COUPLING_VARS_DB,
    equations: FLANGE_COUPLING_RELATIONS,
    createSystem: createFlangeCouplingSystem
});
