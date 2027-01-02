import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface T { readonly id:string; readonly title:string; readonly subject:string; readonly noun:string; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>; readonly equations:readonly RelationSpec[]; readonly createSystem:(o?:any)=>any; readonly category:string; readonly categoryPath:readonly string[]; }

export const topic = Object.freeze({
  id: "industrial_lubrication_viscosity",
  title: "Oil Viscosity",
  subject: "Industrial Plant Engineering",
  category: "Industrial Lubrication",
  categoryPath: ["Industrial Lubrication"],
  noun: "oil viscosity",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies T);
