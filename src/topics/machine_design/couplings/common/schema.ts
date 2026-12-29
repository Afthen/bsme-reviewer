/**
 * Shared coupling operating variables.
 * Shaft power, speed, and torque retain the Machine Design shafting contracts.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import { SHAFT_BASE_VARS } from "../../common/shaft_base_schema.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
export const COUPLING_BASE_VARS = Object.freeze({
  n_op: SHAFT_BASE_VARS.n_op,
  omega: SHAFT_BASE_VARS.omega,
  P: SHAFT_BASE_VARS.P,
  T: SHAFT_BASE_VARS.T,
  K_s: {
    name: "Coupling Application Service Factor", symbol: "K_s",
    dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Coupling Application Service Factor"], symbolAliases: ["K_s"],
    aliases: ["Coupling Application Service Factor", "Coupling Service Factor"]
  },
  T_des: {
    name: "Coupling Design Torque", symbol: "T_{des}",
    dimension: DIMENSIONS.TORQUE, unit: "N-m",
    nameAliases: ["Coupling Design Torque"], symbolAliases: ["T_{des}"],
    aliases: ["Coupling Design Torque", "Factored Coupling Torque"]
  }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
