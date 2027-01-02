import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "heat_transfer_conduction",
  title: "Conduction Heat Transfer",
  subject: "Industrial Plant Engineering",
  category: "Heat Transfer",
  categoryPath: Object.freeze(["Heat Transfer"]),
  noun: "conduction heat transfer",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);