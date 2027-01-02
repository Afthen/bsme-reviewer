import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "fans_blowers_fan_laws",
  title: "Fan Laws",
  subject: "Fluid Machineries",
  category: "Fans and Blowers",
  categoryPath: Object.freeze(["Fans and Blowers"]),
  noun: "fan laws",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);