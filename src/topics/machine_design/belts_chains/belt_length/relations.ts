import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BELTS_CHAINS_BELT_LENGTH_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_belt_length", name: "Belt Length", canonicalTex: "L=2C+\\frac{\\pi(D_1+D_2)}{2}+\\frac{(D_2-D_1)^2}{4C}", formula: "L = 2 * C + 3.141592653589793 * (D1 + D2) / 2 + (D2 - D1) * (D2 - D1) / (4 * C)" })
]);
