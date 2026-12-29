/**
 * Rigid flange coupling: bolt-group, flange, hub, and shaft-key interfaces.
 */
import { FLANGE_COUPLING_VARS_DB } from "./schema.js";
import { FLANGE_COUPLING_RELATIONS } from "./relations.js";
import { createFlangeCouplingSystem } from "./system.js";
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
