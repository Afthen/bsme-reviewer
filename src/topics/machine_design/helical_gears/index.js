import { HELICAL_RELATION_GRAPH } from "@topics/machine_design/helical_gears/relations.js";
import { HELICAL_VARS_DB } from "@topics/machine_design/helical_gears/schema.js";
import { createGroundTruthHelicalSystem } from "@topics/machine_design/helical_gears/system.js";
export const helicalGearsTopic = Object.freeze({
    id: "helical_gears",
    title: "Helical Gears",
    subject: "Machine Design",
    noun: "helical gear drive",
    varsDb: HELICAL_VARS_DB,
    equations: HELICAL_RELATION_GRAPH,
    createSystem: createGroundTruthHelicalSystem
});
