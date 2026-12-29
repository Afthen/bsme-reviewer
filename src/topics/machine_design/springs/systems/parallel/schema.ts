/**
 * Parallel Spring System schema with dynamic indexed variable expansion.
 */
import { SPRING_SYSTEM_BASE_VARS } from "@topics/machine_design/springs/systems/common/schema.js";
import { expandIndexedVarsDb } from "@core/knowledge/relation_builder.js";
import type { VariableDatabase } from "@cas/algebra.js";

export function createParallelVarsDb(count: number = 3): VariableDatabase {
  return expandIndexedVarsDb(SPRING_SYSTEM_BASE_VARS, count);
}

export const PARALLEL_VARS_DB: VariableDatabase = createParallelVarsDb(3);
