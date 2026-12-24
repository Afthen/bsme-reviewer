import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";

const system = bevelGearsTopic.createSystem({ sys: "SI", rng: () => 0.5 });
const view = bevelGearsTopic.createSpatialView(system);
const representation: string = view.representationId ?? "";
void representation;

// @ts-expect-error Unsupported unit-system identifiers must be rejected at compile time.
bevelGearsTopic.createSystem({ sys: "CGS", rng: () => 0.5 });
