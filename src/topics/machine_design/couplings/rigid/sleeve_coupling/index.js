/**
 * Rigid sleeve (muff) coupling: annular sleeve torsion and shaft-key interface.
 */
import { SLEEVE_COUPLING_VARS_DB } from "@topics/machine_design/couplings/rigid/sleeve_coupling/schema.js";
import { SLEEVE_COUPLING_RELATIONS } from "@topics/machine_design/couplings/rigid/sleeve_coupling/relations.js";
import { createSleeveCouplingSystem } from "@topics/machine_design/couplings/rigid/sleeve_coupling/system.js";
export const sleeveCouplingTopic = Object.freeze({
    id: "couplings_rigid_sleeve",
    title: "Sleeve (Muff) Couplings",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: Object.freeze(["Couplings", "Rigid"]),
    noun: "keyed sleeve coupling",
    varsDb: SLEEVE_COUPLING_VARS_DB,
    equations: SLEEVE_COUPLING_RELATIONS,
    createSystem: createSleeveCouplingSystem
});
