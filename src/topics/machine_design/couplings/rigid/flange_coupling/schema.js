/**
 * Variable dictionary for rigid flange coupling component loading.
 * Detailed key and threaded-fastener strength methods remain in their own modules.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
export const FLANGE_COUPLING_VARS_DB = Object.freeze({
    ...COUPLING_BASE_VARS,
    N_b: {
        name: "Number of Flange Bolts", symbol: "N_b", dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless", isInteger: true, nameAliases: ["Number of Flange Bolts"],
        symbolAliases: ["N_b"], aliases: ["Number of Flange Bolts", "Flange Bolt Count"]
    },
    D_pc_f: {
        name: "Flange Bolt Pitch-Circle Diameter", symbol: "D_{pc}",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Flange Bolt Pitch-Circle Diameter"], symbolAliases: ["D_{pc}"],
        aliases: ["Flange Bolt Pitch-Circle Diameter", "Flange Bolt Circle Diameter"]
    },
    r_b_f: {
        name: "Flange Bolt Circle Radius", symbol: "r_b",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Flange Bolt Circle Radius"], symbolAliases: ["r_b"],
        aliases: ["Flange Bolt Circle Radius", "Flange Bolt Pitch Radius"]
    },
    F_b: {
        name: "Tangential Load per Flange Bolt", symbol: "F_b",
        dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Tangential Load per Flange Bolt"], symbolAliases: ["F_b"],
        aliases: ["Tangential Load per Flange Bolt", "Load per Flange Bolt"]
    },
    d_b: {
        name: "Flange Bolt Shank Diameter", symbol: "d_b",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Flange Bolt Shank Diameter"], symbolAliases: ["d_b"],
        aliases: ["Flange Bolt Shank Diameter", "Flange Bolt Diameter"]
    },
    A_b: {
        name: "Flange Bolt Shear Area", symbol: "A_b",
        dimension: DIMENSIONS.AREA, unit: "mm^2",
        nameAliases: ["Flange Bolt Shear Area"], symbolAliases: ["A_b"],
        aliases: ["Flange Bolt Shear Area", "Flange Bolt Cross-Section Area"]
    },
    tau_b: {
        name: "Flange Bolt Average Shear Stress", symbol: "\\tau_b",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Flange Bolt Average Shear Stress"], symbolAliases: ["\\tau_b"],
        aliases: ["Flange Bolt Average Shear Stress", "Flange Bolt Shear Stress"]
    },
    D_h: {
        name: "Flange Hub Outside Diameter", symbol: "D_h",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Flange Hub Outside Diameter"], symbolAliases: ["D_h"],
        aliases: ["Flange Hub Outside Diameter", "Flange Hub Diameter"]
    },
    d_sh: {
        name: "Coupling Shaft Bore Diameter", symbol: "d_{sh}",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Coupling Shaft Bore Diameter"], symbolAliases: ["d_{sh}"],
        aliases: ["Coupling Shaft Bore Diameter", "Flange Hub Bore Diameter"]
    },
    J_h: {
        name: "Flange Hub Polar Moment of Inertia", symbol: "J_h",
        dimension: DIMENSIONS.SECOND_MOMENT_OF_AREA, unit: "mm^4",
        nameAliases: ["Flange Hub Polar Moment of Inertia"], symbolAliases: ["J_h"],
        aliases: ["Flange Hub Polar Moment of Inertia", "Flange Hub Polar Inertia"]
    },
    tau_h: {
        name: "Flange Hub Torsional Shear Stress", symbol: "\\tau_h",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Flange Hub Torsional Shear Stress"], symbolAliases: ["\\tau_h"],
        aliases: ["Flange Hub Torsional Shear Stress", "Flange Hub Shear Stress"]
    },
    t_f: {
        name: "Flange Thickness", symbol: "t_f", dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Flange Thickness"], symbolAliases: ["t_f"],
        aliases: ["Flange Thickness", "Coupling Flange Thickness"]
    },
    tau_f: {
        name: "Nominal Flange-Hub Junction Shear Stress", symbol: "\\tau_f",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Nominal Flange-Hub Junction Shear Stress"], symbolAliases: ["\\tau_f"],
        aliases: ["Nominal Flange-Hub Junction Shear Stress", "Flange Junction Shear Stress"]
    },
    F_key: {
        name: "Tangential Key Load at Coupling Hub", symbol: "F_{key}",
        dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Tangential Key Load at Coupling Hub"], symbolAliases: ["F_{key}"],
        aliases: ["Tangential Key Load at Coupling Hub", "Coupling Key Tangential Force"]
    }
});
