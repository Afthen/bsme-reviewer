import { defineRelation, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
export const MACHINING_PARAMETERS_RELATIONS = Object.freeze([
    defineRelation({ id: "eq_mfg_machining_time", name: "Ideal Cutting Time", canonicalTex: "t_m=\\frac{L_c}{v_f}", formula: "t_m = L_cut / v_f", ...systemUnitVariants("t_m = L_cut / v_f", { L_cut: "m", v_f: "m/s", t_m: "s" }, { L_cut: "ft", v_f: "ft/s", t_m: "s" }) }),
    defineRelation({ id: "eq_mfg_material_removal_rate", name: "Material Removal Rate for Constant Rectangular Chip Section", canonicalTex: "MRR=v_f d w", formula: "MRR = v_f * d_cut * w_cut", ...systemUnitVariants("MRR = v_f * d_cut * w_cut", { v_f: "m/s", d_cut: "m", w_cut: "m", MRR: "m^3/s" }, { v_f: "ft/s", d_cut: "ft", w_cut: "ft", MRR: "ft^3/s" }) }),
    defineRelation({ id: "eq_mfg_removed_volume", name: "Removed Material Volume for a Straight Pass", canonicalTex: "V_{removed}=L_c d w", formula: "V_removed = L_cut * d_cut * w_cut", ...systemUnitVariants("V_removed = L_cut * d_cut * w_cut", { L_cut: "m", d_cut: "m", w_cut: "m", V_removed: "m^3" }, { L_cut: "ft", d_cut: "ft", w_cut: "ft", V_removed: "ft^3" }) })
]);
