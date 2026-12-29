/**
 * Sleeve coupling component relations.
 * Shaft/key strength is intentionally delegated to the shared Keys module.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { COUPLING_BASE_RELATIONS } from "@topics/machine_design/couplings/common/relations.js";
export const SLEEVE_COUPLING_RELATIONS = compileRelations([
    ...COUPLING_BASE_RELATIONS,
    defineRelation({
        id: "eq_coupling_sleeve_polar", name: "Annular Sleeve Polar Moment of Inertia",
        canonicalTex: "J_m = \\frac{\\pi(D_m^4-d_m^4)}{32}",
        formula: "J_muff = (pi * ((D_muff^4) - (d_muff^4))) / 32"
    }),
    defineRelation({
        id: "eq_coupling_sleeve_stress", name: "Nominal Sleeve Torsional Shear Stress",
        canonicalTex: "\\tau_m = \\frac{T_{des}(D_m/2)}{J_m}",
        formula: "tau_muff = (T_des * (D_muff / 2)) / J_muff"
    }),
    defineRelation({
        id: "eq_coupling_sleeve_key_force", name: "Tangential Force Transmitted Through Sleeve Key",
        canonicalTex: "F_{key,m} = \\frac{2T_{des}}{d_m}",
        formula: "F_key_muff = (2 * T_des) / d_muff"
    })
]);
