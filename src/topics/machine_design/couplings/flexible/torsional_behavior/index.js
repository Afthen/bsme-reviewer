/**
 * General torsional response of a flexible coupling element.
 */
import { FLEXIBLE_TORSION_VARS_DB } from "@topics/machine_design/couplings/flexible/torsional_behavior/schema.js";
import { FLEXIBLE_TORSION_RELATIONS } from "@topics/machine_design/couplings/flexible/torsional_behavior/relations.js";
import { createFlexibleTorsionSystem } from "@topics/machine_design/couplings/flexible/torsional_behavior/system.js";
export const flexibleCouplingTorsionTopic = Object.freeze({
    id: "couplings_flexible_torsional_behavior",
    title: "Flexible Coupling Torsional Behavior",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: Object.freeze(["Couplings", "Flexible"]),
    noun: "torsionally compliant shaft coupling",
    varsDb: FLEXIBLE_TORSION_VARS_DB,
    equations: FLEXIBLE_TORSION_RELATIONS,
    createSystem: createFlexibleTorsionSystem
});
