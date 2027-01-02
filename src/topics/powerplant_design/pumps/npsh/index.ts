import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "pumps_npsh",
  title: "Net Positive Suction Head",
  subject: "Fluid Machineries",
  category: "Pumps",
  categoryPath: Object.freeze(["Pumps"]),
  noun: "net positive suction head",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);