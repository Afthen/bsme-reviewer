import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
/**
 * src/topics/powerplant/diesel_engine/schema.js
 * Scoped schema extending the powerplant base with physical engine machinery.
 */
import { POWERPLANT_BASE_VARS } from "../../common/powerplant_base_schema.js";

export const DIESEL_ENGINE_VARS_DB = Object.freeze({
  ...POWERPLANT_BASE_VARS
}) satisfies Readonly<Record<string, TopicVariableDefinition>>;