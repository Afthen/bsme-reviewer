import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "foundations_bearing_pressure",
  title: "Foundation Bearing Pressure",
  subject: "Industrial Plant Engineering",
  category: "Foundations",
  categoryPath: Object.freeze(["Foundations"]),
  noun: "foundation bearing pressure",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);