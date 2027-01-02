import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BEARINGS_JOURNAL_PRESSURE_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_journal_pressure", name: "Journal Bearing Pressure", canonicalTex: "p_b=\\frac{W}{L d}", formula: "pb = W / (L * d)", classification: "empirical", requiredUnits: { W: "N", L: "mm", d: "mm", pb: "MPa" } })
]);
