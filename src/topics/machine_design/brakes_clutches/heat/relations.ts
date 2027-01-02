import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BRAKES_CLUTCHES_HEAT_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_brake_heat_energy", name: "Brake Heat Energy", canonicalTex: "E=\\frac{I\\omega^2}{2000}", formula: "E = 0.5 * I * (2 * 3.141592653589793 * n / 60) * (2 * 3.141592653589793 * n / 60) / 1000", classification: "empirical", requiredUnits: { I: "kg*m^2", n: "rpm", E: "kJ" } }),
  defineRelation({ id: "eq_brake_heat_rate", name: "Brake Heat Rate", canonicalTex: "rate=\\frac{E}{t}", formula: "rate = E / t", classification: "empirical", requiredUnits: { E: "kJ", t: "s", rate: "kW" } })
]);
