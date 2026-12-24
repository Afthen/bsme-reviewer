/**
 * src/topics/machine_design/springs/systems/series/system.js
 * Series Spring System ground truth generator.
 */

import { createSpringSystemGroundTruth } from "../common/system_helper.js";
import { createSeriesVarsDb } from "./schema.js";

import type { SpringNetworkSystemOptions, SpringSystemGroundTruth } from "../../types.js";

export function createSeriesSystem({ sys = "SI", count = 3 }: SpringNetworkSystemOptions = {}): SpringSystemGroundTruth {
  return createSpringSystemGroundTruth({
    sys,
    isParallel: false,
    count,
    varsDb: createSeriesVarsDb(count)
  });
}
