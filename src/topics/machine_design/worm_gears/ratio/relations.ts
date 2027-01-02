import { defineRelation } from "@core/knowledge/relation_builder.js";
export const WORM_GEARS_RATIO_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_worm_gear_ratio", name: "Worm Gear Ratio", canonicalTex: "m=\\frac{N_g}{N_w}", formula: "m = N_g / N_w" })
]);
