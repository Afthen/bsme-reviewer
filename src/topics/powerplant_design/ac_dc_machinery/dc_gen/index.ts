import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "ac_dc_machinery_dc_gen",
  title: "DC Generator EMF",
  subject: "DC/AC Machinery",
  category: "Ac Dc Machinery",
  categoryPath: Object.freeze(["Ac Dc Machinery"]),
  noun: "dc generator emf",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);