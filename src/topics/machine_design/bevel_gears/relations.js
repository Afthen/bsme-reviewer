/**
 * Straight bevel gear relations for right-angle shafts.
 * Outer and mean pitch-cone geometry are kept distinct.
 */
export const BEVEL_GEAR_RELATIONS = Object.freeze([
    { id: "eq_bevel_speed_ratio_teeth", name: "Bevel Gear Speed Ratio", canonicalTex: "VR = \\frac{T_2}{T_1}", baseFormula: "VR = T_2 / T_1", nodes: ["VR", "T_1", "T_2"] },
    { id: "eq_bevel_speed_ratio_speed", name: "Bevel Gear Speed Ratio from Speeds", canonicalTex: "VR = \\frac{n_1}{n_2}", baseFormula: "VR = n_1 / n_2", nodes: ["VR", "n_1", "n_2"] },
    {
        id: "eq_bevel_pitch_diameter_1", name: "Pinion Outer Pitch Diameter",
        variants: {
            SI: { canonicalTex: "D_1 = m T_1", baseFormula: "D_P1 = m * T_1", nodes: ["D_P1", "m", "T_1"] },
            US: { canonicalTex: "D_1 = \\frac{T_1}{P_d}", baseFormula: "D_P1 = T_1 / P_d", nodes: ["D_P1", "T_1", "P_d"] }
        },
        canonicalTex: "D_1 = m T_1", baseFormula: "D_P1 = m * T_1", nodes: ["D_P1", "m", "P_d", "T_1"]
    },
    {
        id: "eq_bevel_pitch_diameter_2", name: "Gear Outer Pitch Diameter",
        variants: {
            SI: { canonicalTex: "D_2 = m T_2", baseFormula: "D_P2 = m * T_2", nodes: ["D_P2", "m", "T_2"] },
            US: { canonicalTex: "D_2 = \\frac{T_2}{P_d}", baseFormula: "D_P2 = T_2 / P_d", nodes: ["D_P2", "T_2", "P_d"] }
        },
        canonicalTex: "D_2 = m T_2", baseFormula: "D_P2 = m * T_2", nodes: ["D_P2", "m", "P_d", "T_2"]
    },
    { id: "eq_bevel_pitch_angle_1", name: "Pinion Pitch Cone Angle (90° Shafts)", canonicalTex: "\\tan \\delta_1 = \\frac{T_1}{T_2}", baseFormula: "delta1 = atan(T_1 / T_2)", nodes: ["delta1", "T_1", "T_2"] },
    { id: "eq_bevel_pitch_angle_2", name: "Gear Pitch Cone Angle", canonicalTex: "\\delta_2 = \\Sigma - \\delta_1", baseFormula: "delta2 = Sigma - delta1", nodes: ["delta2", "delta1", "Sigma"] },
    { id: "eq_bevel_cone_distance_1", name: "Outer Cone Distance from Pinion", canonicalTex: "R = \\frac{D_1}{2 \\sin \\delta_1}", baseFormula: "R = D_P1 / (2 * sin(delta1))", nodes: ["R", "D_P1", "delta1"] },
    { id: "eq_bevel_cone_distance_2", name: "Outer Cone Distance from Gear", canonicalTex: "R = \\frac{D_2}{2 \\sin \\delta_2}", baseFormula: "R = D_P2 / (2 * sin(delta2))", nodes: ["R", "D_P2", "delta2"] },
    { id: "eq_bevel_mean_diameter_1", name: "Pinion Mean Pitch Diameter", canonicalTex: "D_{m1} = D_1 - b \\sin \\delta_1", baseFormula: "D_m1 = D_P1 - b * sin(delta1)", nodes: ["D_m1", "D_P1", "b", "delta1"] },
    { id: "eq_bevel_mean_diameter_2", name: "Gear Mean Pitch Diameter", canonicalTex: "D_{m2} = D_2 - b \\sin \\delta_2", baseFormula: "D_m2 = D_P2 - b * sin(delta2)", nodes: ["D_m2", "D_P2", "b", "delta2"] },
    {
        id: "eq_bevel_tangential_load",
        name: "Tangential Load from Pinion Torque",
        variants: {
            SI: { canonicalTex: "M_t = \\frac{W_t D_{m1}}{2}", baseFormula: "M_t = W_t * D_m1 / 2", nodes: ["M_t", "W_t", "D_m1"], requiredUnits: { M_t: "N*m", W_t: "N", D_m1: "m" } },
            US: { canonicalTex: "M_t = \\frac{W_t D_{m1}}{2}", baseFormula: "M_t = W_t * D_m1 / 2", nodes: ["M_t", "W_t", "D_m1"], requiredUnits: { M_t: "lb-in", W_t: "lb", D_m1: "in" } }
        },
        canonicalTex: "M_t = \\frac{W_t D_{m1}}{2}", baseFormula: "M_t = W_t * D_m1 / 2", nodes: ["M_t", "W_t", "D_m1"]
    },
    { id: "eq_bevel_radial_load", name: "Radial Load on Pinion", canonicalTex: "W_r = W_t \\tan\\phi \\cos\\delta_1", baseFormula: "W_r = W_t * tan(phi) * cos(delta1)", nodes: ["W_r", "W_t", "phi", "delta1"] },
    { id: "eq_bevel_axial_load", name: "Axial Thrust on Pinion", canonicalTex: "W_a = W_t \\tan\\phi \\sin\\delta_1", baseFormula: "W_a = W_t * tan(phi) * sin(delta1)", nodes: ["W_a", "W_t", "phi", "delta1"] },
]);
