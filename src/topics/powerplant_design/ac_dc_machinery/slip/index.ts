import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface T { readonly id:string; readonly title:string; readonly subject:string; readonly noun:string; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>; readonly equations:readonly RelationSpec[]; readonly createSystem:(o?:any)=>any; readonly category:string; readonly categoryPath:readonly string[]; }

export const topic = Object.freeze({
  id: "ac_dc_machinery_slip",
  title: "Induction Motor Slip",
  subject: "DC/AC Machinery",
  category: "Ac Dc Machinery",
  categoryPath: ["Ac Dc Machinery"],
  noun: "induction motor slip",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies T);
