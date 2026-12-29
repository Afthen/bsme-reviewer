/**
 * Variable dictionary for a keyed sleeve coupling.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
export const SLEEVE_COUPLING_VARS_DB = Object.freeze({
    ...COUPLING_BASE_VARS,
    D_muff: {
        name: "Sleeve Outside Diameter", symbol: "D_m",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Sleeve Outside Diameter"], symbolAliases: ["D_m"],
        aliases: ["Sleeve Outside Diameter", "Muff Outside Diameter"]
    },
    d_muff: {
        name: "Sleeve Bore Diameter", symbol: "d_m",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Sleeve Bore Diameter"], symbolAliases: ["d_m"],
        aliases: ["Sleeve Bore Diameter", "Muff Bore Diameter"]
    },
    J_muff: {
        name: "Sleeve Polar Moment of Inertia", symbol: "J_m",
        dimension: DIMENSIONS.SECOND_MOMENT_OF_AREA, unit: "mm^4",
        nameAliases: ["Sleeve Polar Moment of Inertia"], symbolAliases: ["J_m"],
        aliases: ["Sleeve Polar Moment of Inertia", "Muff Polar Inertia"]
    },
    tau_muff: {
        name: "Sleeve Torsional Shear Stress", symbol: "\\tau_m",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Sleeve Torsional Shear Stress"], symbolAliases: ["\\tau_m"],
        aliases: ["Sleeve Torsional Shear Stress", "Muff Torsional Stress"]
    },
    F_key_muff: {
        name: "Tangential Key Load in Sleeve Coupling", symbol: "F_{key,m}",
        dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Tangential Key Load in Sleeve Coupling"], symbolAliases: ["F_{key,m}"],
        aliases: ["Tangential Key Load in Sleeve Coupling", "Sleeve Key Tangential Force"]
    }
});
