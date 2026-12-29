/**
 * Series Spring System schema with dynamic indexed variable expansion.
 */
import { SPRING_SYSTEM_BASE_VARS } from "@topics/machine_design/springs/systems/common/schema.js";
import { expandIndexedVarsDb } from "@core/knowledge/relation_builder.js";
export function createSeriesVarsDb(count = 3) {
    return expandIndexedVarsDb(SPRING_SYSTEM_BASE_VARS, count);
}
export const SERIES_VARS_DB = createSeriesVarsDb(3);
