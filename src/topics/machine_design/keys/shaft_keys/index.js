/**
 * Shaft-key design: parallel/sunk keys transmitting torque between a shaft and hub.
 */
import { SHAFT_KEYS_VARS_DB } from "./schema.js";
import { SHAFT_KEYS_RELATIONS } from "./relations.js";
import { createShaftKeysSystem } from "./system.js";
export const shaftKeysTopic = Object.freeze({
    id: "keys_shaft_keys",
    title: "Shaft Keys",
    subject: "Machine Design",
    category: "Keys",
    categoryPath: Object.freeze(["Keys"]),
    noun: "shaft-and-hub connection secured by a uniformly loaded sunk key",
    varsDb: SHAFT_KEYS_VARS_DB,
    equations: SHAFT_KEYS_RELATIONS,
    createSystem: createShaftKeysSystem
});
