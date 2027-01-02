import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "heat_transfer_exchangers",
  title: "Heat Exchanger LMTD and NTU",
  subject: "Industrial Plant Engineering",
  category: "Heat Transfer",
  categoryPath: Object.freeze(["Heat Transfer"]),
  noun: "heat exchanger LMTD and NTU",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);