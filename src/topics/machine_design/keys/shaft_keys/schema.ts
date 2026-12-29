/**
 * Shaft-key variables. Key shear and bearing areas follow the uniform-load
 * sunk-key model; standard key proportions remain supplied design inputs.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";

import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
export const SHAFT_KEYS_VARS_DB = Object.freeze({
  "T": { name: "Transmitted Torque", symbol: "T", dimension: DIMENSIONS.TORQUE, unit: "N-m",
    nameAliases: ["Transmitted Torque", "Shaft Torque"], symbolAliases: ["T"], aliases: ["Transmitted Torque", "Shaft Torque"] },
  "F_t": { name: "Tangential Key Force", symbol: "F_t", dimension: DIMENSIONS.FORCE, unit: "N",
    nameAliases: ["Tangential Key Force", "Tangential Shaft Force"], symbolAliases: ["F_t"], aliases: ["Tangential Key Force", "Tangential Shaft Force"] },
  "d_s": { name: "Shaft Diameter", symbol: "d_s", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Shaft Diameter", "Shaft Outside Diameter"], symbolAliases: ["d_s"], aliases: ["Shaft Diameter", "Shaft Outside Diameter"] },
  "b": { name: "Key Width", symbol: "b", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Key Width", "Sunk Key Width"], symbolAliases: ["b"], aliases: ["Key Width", "Sunk Key Width"] },
  "h": { name: "Key Height", symbol: "h", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Key Height", "Key Thickness"], symbolAliases: ["h"], aliases: ["Key Height", "Key Thickness"] },
  "L_k": { name: "Key Length", symbol: "L_k", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Key Length", "Engaged Key Length"], symbolAliases: ["L_k"], aliases: ["Key Length", "Engaged Key Length"] },
  "tau_k": { name: "Key Shear Stress", symbol: "\\tau_k", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Key Shear Stress", "Induced Key Shear"], symbolAliases: ["\\tau_k"], aliases: ["Key Shear Stress", "Induced Key Shear"] },
  "sigma_c": { name: "Key Bearing Stress", symbol: "\\sigma_c", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Key Bearing Stress", "Key Crushing Stress"], symbolAliases: ["\\sigma_c"], aliases: ["Key Bearing Stress", "Key Crushing Stress"] },
  "S_sy": { name: "Key Shear Yield Strength", symbol: "S_{sy}", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Key Shear Yield Strength", "Shear Yield Strength"], symbolAliases: ["S_{sy}"], aliases: ["Key Shear Yield Strength", "Shear Yield Strength"] },
  "S_y": { name: "Key Compressive Yield Strength", symbol: "S_y", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Key Compressive Yield Strength", "Key Yield Strength"], symbolAliases: ["S_y"], aliases: ["Key Compressive Yield Strength", "Key Yield Strength"] },
  "n_d": { name: "Design Factor of Safety", symbol: "n_d", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Design Factor of Safety", "Key Design Safety Factor"], symbolAliases: ["n_d"], aliases: ["Design Factor of Safety", "Key Design Safety Factor"] },
  "tau_allow": { name: "Allowable Key Shear Stress", symbol: "\\tau_{allow}", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Allowable Key Shear Stress"], symbolAliases: ["\\tau_{allow}"], aliases: ["Allowable Key Shear Stress"] },
  "sigma_allow": { name: "Allowable Key Bearing Stress", symbol: "\\sigma_{allow}", dimension: DIMENSIONS.STRESS, unit: "MPa",
    nameAliases: ["Allowable Key Bearing Stress"], symbolAliases: ["\\sigma_{allow}"], aliases: ["Allowable Key Bearing Stress"] },
  "T_shear": { name: "Shear Torque Capacity", symbol: "T_{shear}", dimension: DIMENSIONS.TORQUE, unit: "N-m",
    nameAliases: ["Shear Torque Capacity", "Torque Capacity in Shear"], symbolAliases: ["T_{shear}"], aliases: ["Shear Torque Capacity", "Torque Capacity in Shear"] },
  "T_crush": { name: "Bearing Torque Capacity", symbol: "T_{crush}", dimension: DIMENSIONS.TORQUE, unit: "N-m",
    nameAliases: ["Bearing Torque Capacity", "Crushing Torque Capacity"], symbolAliases: ["T_{crush}"], aliases: ["Bearing Torque Capacity", "Crushing Torque Capacity"] },
  "L_shear": { name: "Required Length in Shear", symbol: "L_{shear}", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Required Length in Shear"], symbolAliases: ["L_{shear}"], aliases: ["Required Length in Shear"] },
  "L_crush": { name: "Required Length in Bearing", symbol: "L_{crush}", dimension: DIMENSIONS.LENGTH, unit: "mm",
    nameAliases: ["Required Length in Bearing", "Required Crushing Length"], symbolAliases: ["L_{crush}"], aliases: ["Required Length in Bearing", "Required Crushing Length"] },
  "n_shear": { name: "Shear Factor of Safety", symbol: "n_{shear}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Shear Factor of Safety"], symbolAliases: ["n_{shear}"], aliases: ["Shear Factor of Safety"] },
  "n_crush": { name: "Bearing Factor of Safety", symbol: "n_{crush}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Bearing Factor of Safety", "Crushing Factor of Safety"], symbolAliases: ["n_{crush}"], aliases: ["Bearing Factor of Safety", "Crushing Factor of Safety"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
