import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";
import type { TopicDescriptor } from "../../types/topic.js";

const system = bevelGearsTopic.createSystem({ sys: "SI", rng: () => 0.5 });
const view = bevelGearsTopic.createSpatialView(system);
const representation: unknown = view.representationId;
void representation;

// @ts-expect-error Unsupported unit-system identifiers must be rejected at compile time.
bevelGearsTopic.createSystem({ sys: "CGS", rng: () => 0.5 });

const bevelDescriptor: TopicDescriptor<ReturnType<typeof bevelGearsTopic.createSystem>> = bevelGearsTopic;
void bevelDescriptor;
