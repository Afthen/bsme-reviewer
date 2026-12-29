import { createBevelGearSpatialView } from "@topics/machine_design/bevel_gears/diagram.js";
import { createBevelGearSystem } from "@topics/machine_design/bevel_gears/system.js";

const view = createBevelGearSpatialView(createBevelGearSystem({ sys: "SI", rng: () => 0.5 }));
void view;
