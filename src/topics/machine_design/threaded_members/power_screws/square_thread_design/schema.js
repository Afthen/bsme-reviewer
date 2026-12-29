/**
 * Square-thread power-screw geometry, friction, torque, and efficiency.
 */
import { DIMENSIONS } from "../../../../../core/physics/dimensions.js";
export const SQUARE_POWER_SCREW_VARS_DB = Object.freeze({
    "W": { name: "Axial Load", symbol: "W", dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Axial Load", "Screw Load"], symbolAliases: ["W"], aliases: ["Axial Load", "Screw Load"] },
    "d_o": { name: "Screw Major Diameter", symbol: "d_o", dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Screw Major Diameter", "Nominal Screw Diameter"], symbolAliases: ["d_o"], aliases: ["Screw Major Diameter", "Nominal Screw Diameter"] },
    "d_m": { name: "Mean Thread Diameter", symbol: "d_m", dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Mean Thread Diameter", "Pitch Diameter of Power Screw"], symbolAliases: ["d_m"], aliases: ["Mean Thread Diameter", "Pitch Diameter of Power Screw"] },
    "p": { name: "Thread Pitch", symbol: "p", dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Thread Pitch", "Axial Thread Pitch"], symbolAliases: ["p"], aliases: ["Thread Pitch", "Axial Thread Pitch"] },
    "theta_cycle": { name: "Angular Displacement per Screw Revolution", symbol: "\\theta_c", dimension: DIMENSIONS.ANGLE, unit: "rad",
        nameAliases: ["Angular Displacement per Screw Revolution"], symbolAliases: ["\\theta_c"], aliases: ["Angular Displacement per Screw Revolution", "theta_cycle"] },
    "n_starts": { name: "Number of Thread Starts", symbol: "n_s", dimension: DIMENSIONS.COUNT, unit: "dimless", isInteger: true,
        nameAliases: ["Number of Thread Starts", "Thread Starts"], symbolAliases: ["n_s"], aliases: ["Number of Thread Starts", "Thread Starts"] },
    "lead": { name: "Screw Lead", symbol: "l", dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Screw Lead", "Lead per Revolution"], symbolAliases: ["l"], aliases: ["Screw Lead", "Lead per Revolution"] },
    "lambda": { name: "Lead Angle", symbol: "\\lambda", dimension: DIMENSIONS.ANGLE, unit: "°",
        nameAliases: ["Lead Angle", "Helix Angle of Thread"], symbolAliases: ["\\lambda"], aliases: ["Lead Angle", "Helix Angle of Thread"] },
    "mu": { name: "Thread Friction Coefficient", symbol: "\\mu", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Thread Friction Coefficient", "Coefficient of Thread Friction"], symbolAliases: ["\\mu"], aliases: ["Thread Friction Coefficient", "Coefficient of Thread Friction"] },
    "phi_f": { name: "Thread Friction Angle", symbol: "\\phi", dimension: DIMENSIONS.ANGLE, unit: "°",
        nameAliases: ["Thread Friction Angle", "Friction Angle"], symbolAliases: ["\\phi"], aliases: ["Thread Friction Angle", "Friction Angle"] },
    "alpha_raise": { name: "Raising Resultant Angle", symbol: "\\alpha_R", dimension: DIMENSIONS.ANGLE, unit: "°",
        nameAliases: ["Raising Resultant Angle", "Raising Helix-Friction Angle"], symbolAliases: ["\\alpha_R"], aliases: ["Raising Resultant Angle", "Raising Helix-Friction Angle"] },
    "alpha_lower": { name: "Lowering Resultant Angle", symbol: "\\alpha_L", dimension: DIMENSIONS.ANGLE, unit: "°",
        nameAliases: ["Lowering Resultant Angle", "Lowering Friction-Helix Angle"], symbolAliases: ["\\alpha_L"], aliases: ["Lowering Resultant Angle", "Lowering Friction-Helix Angle"] },
    "T_raise": { name: "Torque to Raise Load", symbol: "T_R", dimension: DIMENSIONS.TORQUE, unit: "N-m",
        nameAliases: ["Torque to Raise Load", "Raising Torque"], symbolAliases: ["T_R"], aliases: ["Torque to Raise Load", "Raising Torque"] },
    "T_lower": { name: "Torque to Lower Load", symbol: "T_L", dimension: DIMENSIONS.TORQUE, unit: "N-m",
        nameAliases: ["Torque to Lower Load", "Lowering Torque"], symbolAliases: ["T_L"], aliases: ["Torque to Lower Load", "Lowering Torque"] },
    "eta": { name: "Raising Efficiency", symbol: "\\eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Raising Efficiency", "Power Screw Efficiency"], symbolAliases: ["\\eta"], aliases: ["Raising Efficiency", "Power Screw Efficiency"] },
    "m_lock": { name: "Self-Locking Margin", symbol: "m_{lock}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Self-Locking Margin", "Locking Margin"], symbolAliases: ["m_{lock}"], aliases: ["Self-Locking Margin", "Locking Margin"] }
});
