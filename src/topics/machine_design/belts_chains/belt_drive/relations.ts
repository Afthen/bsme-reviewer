import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BELTS_CHAINS_BELT_DRIVE_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_belt_speed", name: "Belt Speed", canonicalTex: "v=\\frac{\\pi D n}{60}", formula: "v = 3.141592653589793 * D * n / 60", classification: "empirical", requiredUnits: { D: "m", n: "rpm", v: "m/s" } }),
  defineRelation({ id: "eq_belt_tension", name: "Belt Tension Difference", canonicalTex: "dT=\\frac{P \\cdot 1000}{v}", formula: "dT = P * 1000 / v", classification: "empirical", requiredUnits: { P: "kW", v: "m/s", dT: "N" } })
]);
