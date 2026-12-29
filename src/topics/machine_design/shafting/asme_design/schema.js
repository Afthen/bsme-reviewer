/**
 * src/topics/machine_design/shafting/asme_design/schema.js
 * Schema for the historical ASA B17C-1927 Code for Design of Transmission Shafting.
 * Withdrawn in 1954 and superseded by ANSI/ASME B106.1M-1985; keep this legacy method distinct from modern fatigue criteria.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { SHAFT_BASE_VARS } from "@topics/machine_design/common/shaft_base_schema.js";
export const SHAFT_ASME_VARS_DB = Object.freeze({
    "n_op": SHAFT_BASE_VARS.n_op,
    "omega": SHAFT_BASE_VARS.omega,
    "P": SHAFT_BASE_VARS.P,
    "T": SHAFT_BASE_VARS.T,
    "M_h": SHAFT_BASE_VARS.M_h,
    "M_v": SHAFT_BASE_VARS.M_v,
    "M": SHAFT_BASE_VARS.M,
    "S_y": { ...SHAFT_BASE_VARS.S_y, name: "Synthetic Exercise Yield Strength", nameAliases: ["Synthetic Exercise Yield Strength", "Yield Strength"], aliases: ["Synthetic Exercise Yield Strength", "Yield Strength"] },
    "S_ut": { ...SHAFT_BASE_VARS.S_ut, name: "Synthetic Exercise Ultimate Tensile Strength", nameAliases: ["Synthetic Exercise Ultimate Tensile Strength", "Ultimate Tensile Strength"], aliases: ["Synthetic Exercise Ultimate Tensile Strength", "Ultimate Tensile Strength"] },
    "S_sy_lim": {
        name: "ASA B17C Yield Shear Bound (30% of Synthetic Sy)",
        symbol: "S_{s,y}",
        dimension: DIMENSIONS.STRESS,
        unit: "MPa",
        nameAliases: ["ASA B17C Yield Shear Bound (30% of Synthetic Sy)", "Code Yield Shear Bound"],
        symbolAliases: ["S_{s,y}"],
        aliases: ["ASA B17C Yield Shear Bound (30% of Synthetic Sy)", "Code Yield Shear Bound"]
    },
    "S_s0": {
        name: "ASA B17C Governing Unkeyed Allowable Shear Stress (Minimum Branch)",
        symbol: "S_{s0}",
        dimension: DIMENSIONS.STRESS,
        unit: "MPa",
        nameAliases: ["ASA B17C Governing Unkeyed Allowable Shear Stress", "Unkeyed Code Shear Stress"],
        symbolAliases: ["S_{s0}"],
        aliases: ["ASA B17C Governing Unkeyed Allowable Shear Stress", "Unkeyed Code Shear Stress"]
    },
    "k_key": {
        name: "Synthetic ASA B17C Keyway Reduction Factor (Illustrative 0.75)",
        symbol: "k_{key}",
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        nameAliases: ["Synthetic ASA B17C Keyway Reduction Factor", "Keyway Stress Derating Factor"],
        symbolAliases: ["k_{key}"],
        aliases: ["Synthetic ASA B17C Keyway Reduction Factor", "Keyway Stress Derating Factor"]
    },
    "S_s": {
        name: "ASA B17C Design Allowable Shear Stress",
        symbol: "S_s",
        dimension: DIMENSIONS.STRESS,
        unit: "MPa",
        nameAliases: ["ASA B17C Design Allowable Shear Stress", "Code Allowable Shear Stress"],
        symbolAliases: ["S_s", "\\tau_{allow}"],
        aliases: ["ASA B17C Design Allowable Shear Stress", "Code Allowable Shear Stress"]
    },
    "C_m": {
        name: "Synthetic ASA B17C Bending Shock Factor",
        symbol: "K_m",
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        nameAliases: ["Synthetic ASA B17C Bending Shock Factor", "Bending Shock Factor"],
        symbolAliases: ["K_m", "C_m"],
        aliases: ["Synthetic ASA B17C Bending Shock Factor", "Bending Shock Factor"]
    },
    "C_t": {
        name: "Synthetic ASA B17C Torsional Shock Factor",
        symbol: "K_t",
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        nameAliases: ["Synthetic ASA B17C Torsional Shock Factor", "Torsion Shock Factor"],
        symbolAliases: ["K_t", "C_t"],
        aliases: ["Synthetic ASA B17C Torsional Shock Factor", "Torsion Shock Factor"]
    },
    "M_f": {
        name: "Shock-Factored Bending Moment",
        symbol: "M_f",
        dimension: DIMENSIONS.TORQUE,
        unit: "N-m",
        nameAliases: ["Shock-Factored Bending Moment", "Weighted Bending Moment"],
        symbolAliases: ["M_f", "K_m M"],
        aliases: ["Shock-Factored Bending Moment", "Weighted Bending Moment"]
    },
    "T_f": {
        name: "Shock-Factored Torque",
        symbol: "T_f",
        dimension: DIMENSIONS.TORQUE,
        unit: "N-m",
        nameAliases: ["Shock-Factored Torque", "Weighted Twisting Moment"],
        symbolAliases: ["T_f", "K_t T"],
        aliases: ["Shock-Factored Torque", "Weighted Twisting Moment"]
    },
    "T_e": {
        name: "ASA B17C Equivalent Twisting Moment",
        symbol: "T_e",
        dimension: DIMENSIONS.TORQUE,
        unit: "N-m",
        nameAliases: ["ASA B17C Equivalent Twisting Moment", "Code Equivalent Torque"],
        symbolAliases: ["T_e"],
        aliases: ["ASA B17C Equivalent Twisting Moment", "Code Equivalent Torque"]
    },
    "M_e": {
        name: "ASA B17C Equivalent Bending Moment",
        symbol: "M_e",
        dimension: DIMENSIONS.TORQUE,
        unit: "N-m",
        nameAliases: ["ASA B17C Equivalent Bending Moment", "Code Equivalent Moment"],
        symbolAliases: ["M_e"],
        aliases: ["ASA B17C Equivalent Bending Moment", "Code Equivalent Moment"]
    },
    "Z_p": SHAFT_BASE_VARS.Z_p,
    "d": SHAFT_BASE_VARS.d,
    "d_o": SHAFT_BASE_VARS.d_o,
    "d_i": SHAFT_BASE_VARS.d_i,
    "k_d": SHAFT_BASE_VARS.k_d,
    "tau_nom": {
        name: "Nominal Torsional Shear Stress",
        symbol: "\\tau_{nom}",
        dimension: DIMENSIONS.STRESS,
        unit: "MPa",
        nameAliases: ["Nominal Torsional Shear Stress", "Unfactored Shear Stress"],
        symbolAliases: ["\\tau_{nom}"],
        aliases: ["Nominal Torsional Shear Stress", "Unfactored Shear Stress"]
    },
    "sigma_nom": {
        name: "Nominal Bending Stress",
        symbol: "\\sigma_{nom}",
        dimension: DIMENSIONS.STRESS,
        unit: "MPa",
        nameAliases: ["Nominal Bending Stress", "Unfactored Flexure Stress"],
        symbolAliases: ["\\sigma_{nom}"],
        aliases: ["Nominal Bending Stress", "Unfactored Flexure Stress"]
    }
});
