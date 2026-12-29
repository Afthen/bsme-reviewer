/**
 * src/topics/machine_design/springs/systems/parallel/system.js
 * Parallel Spring System ground truth generator (mirrors Video Problem 3).
 */

import { createSpringSystemGroundTruth } from "@topics/machine_design/springs/systems/common/system_helper.js";
import { createParallelVarsDb } from "@topics/machine_design/springs/systems/parallel/schema.js";

import type { SpringNetworkSystemOptions, SpringSystemGroundTruth } from "@topics/machine_design/springs/types.js";

export function createParallelSystem({ sys = "SI", count = 3 }: SpringNetworkSystemOptions = {}): SpringSystemGroundTruth {
  return createSpringSystemGroundTruth({
    sys,
    isParallel: true,
    count,
    varsDb: createParallelVarsDb(count)
  });
}
