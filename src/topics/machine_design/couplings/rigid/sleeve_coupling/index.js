/**
 * Rigid sleeve (muff) coupling: annular sleeve torsion and shaft-key interface.
 */
import { SLEEVE_COUPLING_VARS_DB } from "./schema.js";
import { SLEEVE_COUPLING_RELATIONS } from "./relations.js";
import { createSleeveCouplingSystem } from "./system.js";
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
