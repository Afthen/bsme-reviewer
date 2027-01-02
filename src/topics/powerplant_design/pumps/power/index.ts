import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

interface T { readonly id:string; readonly title:string; readonly subject:string; readonly noun:string; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>; readonly equations:readonly RelationSpec[]; readonly createSystem:(o?:any)=>any; readonly category:string; readonly categoryPath:readonly string[]; }

export const topic = Object.freeze({
  id: "pumps_power",
  title: "Pump Power and Efficiency",
  subject: "Fluid Machineries",
  category: "Pumps",
  categoryPath: ["Pumps"],
  noun: "pump power and efficiency",
  varsDb: VARS,
  equations: RELS,
  createSystem
} satisfies T);
