import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "pumps_affinity_laws",
  title: "Pump Affinity Laws",
  subject: "Fluid Machineries",
  category: "Pumps",
  categoryPath: Object.freeze(["Pumps"]),
  noun: "pump affinity laws",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);