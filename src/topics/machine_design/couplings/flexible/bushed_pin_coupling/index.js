/**
 * Bushed-pin flexible coupling: pin-group load, pin stress, and bush bearing.
 */
import { BUSHED_PIN_COUPLING_VARS_DB } from "@topics/machine_design/couplings/flexible/bushed_pin_coupling/schema.js";
import { BUSHED_PIN_COUPLING_RELATIONS } from "@topics/machine_design/couplings/flexible/bushed_pin_coupling/relations.js";
import { createBushedPinCouplingSystem } from "@topics/machine_design/couplings/flexible/bushed_pin_coupling/system.js";
export const bushedPinCouplingTopic = Object.freeze({
    id: "couplings_flexible_bushed_pin",
    title: "Bushed-Pin Flexible Couplings",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: Object.freeze(["Couplings", "Flexible"]),
    noun: "bushed-pin flexible coupling",
    varsDb: BUSHED_PIN_COUPLING_VARS_DB,
    equations: BUSHED_PIN_COUPLING_RELATIONS,
    createSystem: createBushedPinCouplingSystem
});
