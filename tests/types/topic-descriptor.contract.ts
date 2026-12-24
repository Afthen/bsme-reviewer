import type { TopicDescriptor } from "../../types/topic.js";
import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";
import { spurGearsTopic } from "../../src/topics/machine_design/spur_gears/index.js";

const topics = [bevelGearsTopic, spurGearsTopic] satisfies readonly TopicDescriptor[];
void topics;
