/**
 * Parallel Spring System schema with dynamic indexed variable expansion.
 */
import { SPRING_SYSTEM_BASE_VARS } from "@topics/machine_design/springs/systems/common/schema.js";
import { expandIndexedVarsDb } from "@core/knowledge/relation_builder.js";
export function createParallelVarsDb(count = 3) {
    return expandIndexedVarsDb(SPRING_SYSTEM_BASE_VARS, count);
}
export const PARALLEL_VARS_DB = createParallelVarsDb(3);
