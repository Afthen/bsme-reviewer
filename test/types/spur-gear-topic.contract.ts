import { spurGearsTopic } from "@topics/machine_design/spur_gears/index.js";
import type { TopicDescriptor } from "@contracts/topic.js";

const system = spurGearsTopic.createSystem({ sys: "SI", rng: () => 0.5 });
const view = spurGearsTopic.createSpatialView(system);
const caption: string = view.caption;
void caption;

// @ts-expect-error Unsupported unit-system identifiers must be rejected at compile time.
spurGearsTopic.createSystem({ sys: "CGS", rng: () => 0.5 });

const spurDescriptor: TopicDescriptor<ReturnType<typeof spurGearsTopic.createSystem>> = spurGearsTopic;
void spurDescriptor;
