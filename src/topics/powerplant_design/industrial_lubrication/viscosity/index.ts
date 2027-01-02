import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "industrial_lubrication_viscosity",
  title: "Oil Viscosity",
  subject: "Industrial Plant Engineering",
  category: "Industrial Lubrication",
  categoryPath: Object.freeze(["Industrial Lubrication"]),
  noun: "oil viscosity",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);