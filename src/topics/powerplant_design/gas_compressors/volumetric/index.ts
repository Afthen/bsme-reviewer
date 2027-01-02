import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const topic = Object.freeze({
  id: "gas_compressors_volumetric",
  title: "Compressor Volumetric Efficiency",
  subject: "Fluid Machineries",
  category: "Gas Compressors",
  categoryPath: Object.freeze(["Gas Compressors"]),
  noun: "compressor volumetric efficiency",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies TopicDescriptor<ReturnType<typeof createSystem>>);