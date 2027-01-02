import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface T { readonly id:string; readonly title:string; readonly subject:string; readonly noun:string; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>; readonly equations:readonly RelationSpec[]; readonly createSystem:(o?:any)=>any; readonly category:string; readonly categoryPath:readonly string[]; }

export const topic = Object.freeze({
  id: "foundations_bearing_pressure",
  title: "Foundation Bearing Pressure",
  subject: "Industrial Plant Engineering",
  category: "Foundations",
  categoryPath: ["Foundations"],
  noun: "foundation bearing pressure",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies T);
