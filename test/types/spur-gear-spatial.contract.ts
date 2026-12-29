import {
  createSpurGearRecursiveSpatialView,
  deriveSpurGearPitchOracle,
  validateSpurGearComposition
} from "@topics/machine_design/spur_gears/spatial_composition.js";
import { createGroundTruthSystem } from "@topics/machine_design/spur_gears/system.js";

const system = createGroundTruthSystem({ sys: "SI", rng: () => 0.5 });
const oracle = deriveSpurGearPitchOracle(system);
const view = createSpurGearRecursiveSpatialView(system);
validateSpurGearComposition(view.composition, oracle);
void view;
