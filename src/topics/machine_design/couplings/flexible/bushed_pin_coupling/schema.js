/**
 * Variable dictionary for pin-group and elastomer-bush loading.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
export const BUSHED_PIN_COUPLING_VARS_DB = Object.freeze({
    ...COUPLING_BASE_VARS,
    N_pin: {
        name: "Number of Bushed Pins", symbol: "N_p",
        dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isInteger: true,
        nameAliases: ["Number of Bushed Pins"], symbolAliases: ["N_p"],
        aliases: ["Number of Bushed Pins", "Bushed Pin Count"]
    },
    D_pc_pin: {
        name: "Bushed-Pin Pitch-Circle Diameter", symbol: "D_{pc,p}",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Bushed-Pin Pitch-Circle Diameter"], symbolAliases: ["D_{pc,p}"],
        aliases: ["Bushed-Pin Pitch-Circle Diameter", "Pin Pitch-Circle Diameter"]
    },
    r_pin: {
        name: "Bushed-Pin Circle Radius", symbol: "r_p",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Bushed-Pin Circle Radius"], symbolAliases: ["r_p"],
        aliases: ["Bushed-Pin Circle Radius", "Pin Pitch Radius"]
    },
    F_pin: {
        name: "Tangential Load per Bushed Pin", symbol: "F_p",
        dimension: DIMENSIONS.FORCE, unit: "N",
        nameAliases: ["Tangential Load per Bushed Pin"], symbolAliases: ["F_p"],
        aliases: ["Tangential Load per Bushed Pin", "Load per Bushed Pin"]
    },
    d_pin: {
        name: "Bushed-Pin Diameter", symbol: "d_p",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Bushed-Pin Diameter"], symbolAliases: ["d_p"],
        aliases: ["Bushed-Pin Diameter", "Flexible Coupling Pin Diameter"]
    },
    A_pin: {
        name: "Bushed-Pin Shear Area", symbol: "A_p",
        dimension: DIMENSIONS.AREA, unit: "mm^2",
        nameAliases: ["Bushed-Pin Shear Area"], symbolAliases: ["A_p"],
        aliases: ["Bushed-Pin Shear Area", "Pin Cross-Sectional Area"]
    },
    tau_pin: {
        name: "Average Bushed-Pin Shear Stress", symbol: "\\tau_p",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Average Bushed-Pin Shear Stress"], symbolAliases: ["\\tau_p"],
        aliases: ["Average Bushed-Pin Shear Stress", "Bushed-Pin Shear Stress"]
    },
    e_pin: {
        name: "Bushed-Pin Bending Offset", symbol: "e_p",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Bushed-Pin Bending Offset"], symbolAliases: ["e_p"],
        aliases: ["Bushed-Pin Bending Offset", "Pin Cantilever Offset"]
    },
    M_pin: {
        name: "Bushed-Pin Bending Moment", symbol: "M_p",
        dimension: DIMENSIONS.TORQUE, unit: "N-m",
        nameAliases: ["Bushed-Pin Bending Moment"], symbolAliases: ["M_p"],
        aliases: ["Bushed-Pin Bending Moment", "Pin Flexural Moment"]
    },
    Z_pin: {
        name: "Bushed-Pin Flexural Section Modulus", symbol: "Z_p",
        dimension: DIMENSIONS.SECTION_MODULUS, unit: "mm^3",
        nameAliases: ["Bushed-Pin Flexural Section Modulus"], symbolAliases: ["Z_p"],
        aliases: ["Bushed-Pin Flexural Section Modulus", "Pin Bending Section Modulus"]
    },
    sigma_pin: {
        name: "Bushed-Pin Bending Stress", symbol: "\\sigma_p",
        dimension: DIMENSIONS.STRESS, unit: "MPa",
        nameAliases: ["Bushed-Pin Bending Stress"], symbolAliases: ["\\sigma_p"],
        aliases: ["Bushed-Pin Bending Stress", "Pin Flexural Stress"]
    },
    L_bush: {
        name: "Effective Bush Bearing Length", symbol: "L_b",
        dimension: DIMENSIONS.LENGTH, unit: "mm",
        nameAliases: ["Effective Bush Bearing Length"], symbolAliases: ["L_b"],
        aliases: ["Effective Bush Bearing Length", "Bushing Contact Length"]
    },
    p_bush: {
        name: "Bush Projected Bearing Pressure", symbol: "p_b",
        dimension: DIMENSIONS.PRESSURE, unit: "MPa",
        nameAliases: ["Bush Projected Bearing Pressure"], symbolAliases: ["p_b"],
        aliases: ["Bush Projected Bearing Pressure", "Bushed-Pin Bearing Pressure"]
    }
});
