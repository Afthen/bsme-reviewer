import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BRAKES_CLUTCHES_CLUTCH_TORQUE_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_clutch_torque", name: "Clutch Torque", canonicalTex: "T=\\frac{2}{3}\\mu F\\frac{r_o^3-r_i^3}{r_o^2-r_i^2}", formula: "T = (2 / 3) * mu * F * (ro * ro * ro - ri * ri * ri) / (ro * ro - ri * ri)" })
]);
