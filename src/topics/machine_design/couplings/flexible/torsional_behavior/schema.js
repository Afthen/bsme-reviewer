/**
 * Variables for measured/catalog torsional stiffness of a flexible element.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
export const FLEXIBLE_TORSION_VARS_DB = Object.freeze({
    ...COUPLING_BASE_VARS,
    k_tc: {
        name: "Flexible Coupling Torsional Stiffness", symbol: "k_{tc}",
        dimension: DIMENSIONS.TORSIONAL_STIFFNESS, unit: "N-m/rad",
        nameAliases: ["Flexible Coupling Torsional Stiffness"], symbolAliases: ["k_{tc}"],
        aliases: ["Flexible Coupling Torsional Stiffness", "Coupling Torsional Rate"]
    },
    theta_twist: {
        name: "Relative Coupling Twist Angle", symbol: "\\theta_c",
        dimension: DIMENSIONS.ANGLE, unit: "rad",
        nameAliases: ["Relative Coupling Twist Angle"], symbolAliases: ["\\theta_c"],
        aliases: ["Relative Coupling Twist Angle", "Coupling Angular Deflection"]
    },
    U_cpl: {
        name: "Elastic Energy Stored in Coupling", symbol: "U_c",
        dimension: DIMENSIONS.ENERGY, unit: "J",
        nameAliases: ["Elastic Energy Stored in Coupling"], symbolAliases: ["U_c"],
        aliases: ["Elastic Energy Stored in Coupling", "Coupling Strain Energy"]
    }
});
