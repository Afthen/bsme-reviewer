import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_sync_speed", name: "Synchronous Speed", canonicalTex: "ns = 120 f / P", formula: "ns = 120 * f / P" }),
  defineRelation({ id: "eq_slip", name: "Slip", canonicalTex: "s = (ns - n)/ns", formula: "s = (ns - n) / ns" })
]);