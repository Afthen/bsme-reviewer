/**
 * src/topics/machine_design/springs/systems/series/system.js
 * Series Spring System ground truth generator.
 */
import { createSpringSystemGroundTruth } from "@topics/machine_design/springs/systems/common/system_helper.js";
import { createSeriesVarsDb } from "@topics/machine_design/springs/systems/series/schema.js";
export function createSeriesSystem({ sys = "SI", count = 3 } = {}) {
    return createSpringSystemGroundTruth({
        sys,
        isParallel: false,
        count,
        varsDb: createSeriesVarsDb(count)
    });
}
