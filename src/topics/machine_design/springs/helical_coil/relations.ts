import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import type { RelationSpec } from "@core/knowledge/relation_builder.js";

export const HELICAL_COIL_RELATIONS: readonly RelationSpec[] = compileRelations([
  defineRelation({ id: "eq_spring_kw", name: "Wahl Factor", canonicalTex: "K_w=\\frac{4C-1}{4C-4}+\\frac{0.615}{C}", formula: "K_w = (4 * C - 1) / (4 * C - 4) + 0.615 / C" }),
  defineRelation({ id: "eq_spring_kb", name: "Bergstrasser Factor", canonicalTex: "K_b=\\frac{4C+2}{4C-3}", formula: "K_b = (4 * C + 2) / (4 * C - 3)" }),
  defineRelation({ id: "eq_spring_ks", name: "Direct Shear Factor", canonicalTex: "K_s=1+\\frac{1}{2C}", formula: "K_s = 1 + 1 / (2 * C)" }),
  defineRelation({ id: "eq_spring_kc", name: "Curvature Factor", canonicalTex: "K_c=\\frac{K_w}{K_s}", formula: "K_c = K_w / K_s" })
]);
