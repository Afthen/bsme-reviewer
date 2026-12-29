/**
 * Preloaded joint stiffness, load sharing, separation, and proof-strength data.
 * A_t is supplied from the selected thread standard's tensile-stress-area table.
 */
import { DIMENSIONS } from "../../../../../core/physics/dimensions.js";
export const PRELOADED_JOINT_VARS_DB = Object.freeze({
    "k_b": { name: "Bolt Axial Stiffness", symbol: "k_b", dimension: DIMENSIONS.STIFFNESS, unit: "N/mm",
        nameAliases: ["Bolt Axial Stiffness", "Fastener Stiffness"], symbolAliases: ["k_b"], aliases: ["Bolt Axial Stiffness", "Fastener Stiffness"] },
    "k_m": { name: "Clamped-Member Stiffness", symbol: "k_m", dimension: DIMENSIONS.STIFFNESS, unit: "N/mm",
        nameAliases: ["Clamped-Member Stiffness", "Member Stiffness"], symbolAliases: ["k_m"], aliases: ["Clamped-Member Stiffness", "Member Stiffness"] },
    "C": { name: "Joint Stiffness Constant", symbol: "C", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Joint Stiffness Constant", "Bolt Load Fraction"], symbolAliases: ["C"], aliases: ["Joint Stiffness Constant", "Bolt Load Fraction"] },
    "F_i": { name: "Initial Bolt Preload", symbol: "F_i", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Initial Bolt Preload", "Fastener Preload"], symbolAliases: ["F_i"], aliases: ["Initial Bolt Preload", "Fastener Preload"] },
    "P": { name: "External Tensile Load per Bolt", symbol: "P", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["External Tensile Load per Bolt", "Applied Axial Load per Bolt"], symbolAliases: ["P"], aliases: ["External Tensile Load per Bolt", "Applied Axial Load per Bolt"] },
    "F_b": { name: "Resultant Bolt Tensile Load", symbol: "F_b", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Resultant Bolt Tensile Load", "Bolt Axial Force"], symbolAliases: ["F_b"], aliases: ["Resultant Bolt Tensile Load", "Bolt Axial Force"] },
    "F_m": { name: "Remaining Member Clamp Force", symbol: "F_m", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Remaining Member Clamp Force", "Residual Clamping Force"], symbolAliases: ["F_m"], aliases: ["Remaining Member Clamp Force", "Residual Clamping Force"] },
    "P_sep": { name: "Joint Separation Load", symbol: "P_{sep}", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Joint Separation Load", "Separation Load"], symbolAliases: ["P_{sep}"], aliases: ["Joint Separation Load", "Separation Load"] },
    "A_t": { name: "Thread Tensile-Stress Area", symbol: "A_t", dimension: DIMENSIONS.AREA, unit: "mm^2",
        nameAliases: ["Thread Tensile-Stress Area", "Tensile Stress Area"], symbolAliases: ["A_t"], aliases: ["Thread Tensile-Stress Area", "Tensile Stress Area"] },
    "S_p": { name: "Bolt Proof Strength", symbol: "S_p", dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Bolt Proof Strength", "Fastener Proof Stress"], symbolAliases: ["S_p"], aliases: ["Bolt Proof Strength", "Fastener Proof Stress"] },
    "F_p": { name: "Bolt Proof Load", symbol: "F_p", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Bolt Proof Load", "Fastener Proof Load"], symbolAliases: ["F_p"], aliases: ["Bolt Proof Load", "Fastener Proof Load"] },
    "sigma_b": { name: "Bolt Tensile Stress", symbol: "\\sigma_b", dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Bolt Tensile Stress", "Fastener Axial Stress"], symbolAliases: ["\\sigma_b"], aliases: ["Bolt Tensile Stress", "Fastener Axial Stress"] },
    "n_p": { name: "Proof Load Factor", symbol: "n_p", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Proof Load Factor", "Proof Safety Factor"], symbolAliases: ["n_p"], aliases: ["Proof Load Factor", "Proof Safety Factor"] },
    "n_sep": { name: "Separation Factor", symbol: "n_{sep}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Separation Factor", "Factor Against Joint Separation"], symbolAliases: ["n_{sep}"], aliases: ["Separation Factor", "Factor Against Joint Separation"] }
});
