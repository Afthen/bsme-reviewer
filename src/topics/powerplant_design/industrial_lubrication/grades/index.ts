import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface T { readonly id:string; readonly title:string; readonly subject:string; readonly noun:string; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>; readonly equations:readonly RelationSpec[]; readonly createSystem:(o?: { sys?: string | null; rng?: () => number }) => unknown; readonly category:string; readonly categoryPath:readonly string[]; }

export const topic = Object.freeze({
  id: "industrial_lubrication_grades",
  title: "Lubricant Grades",
  subject: "Industrial Plant Engineering",
  category: "Industrial Lubrication",
  categoryPath: ["Industrial Lubrication"],
  noun: "lubricant grades",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies T);
