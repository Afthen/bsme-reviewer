import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "conveyors_belt_capacity",
  title: "Belt Conveyor Capacity",
  subject: "Industrial Plant Engineering",
  category: "Conveyors",
  categoryPath: Object.freeze(["Conveyors"]),
  noun: "belt conveyor capacity",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);