import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BRAKES_CLUTCHES_BRAKE_TORQUE_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_brake_torque", name: "Brake Torque", canonicalTex: "T=\\mu F \\frac{r_o+r_i}{2000}", formula: "T = mu * F * (ro + ri) / 2 / 1000", classification: "empirical", requiredUnits: { mu: "dimless", F: "N", ro: "mm", ri: "mm", T: "N-m" } })
]);
