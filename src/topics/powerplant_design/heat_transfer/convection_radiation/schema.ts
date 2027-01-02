import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  h: { name: "Convection Coefficient", symbol: "h", dimension: DIMENSIONS.HEAT_TRANSFER_COEFF, unit: "W/(m^2 K)", typical: [5, 50], domain: { min: 0.1, max: 10000 } },
  A: { name: "Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", typical: [0.5, 5], domain: { min: 0.001, max: 1000 } },
  dT: { name: "Temperature Difference", symbol: "dT", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [10, 60], domain: { min: 0.1, max: 10000 } },
  Qconv: { name: "Convection Heat Rate", symbol: "Qconv", dimension: DIMENSIONS.POWER, unit: "W" },
  eps: { name: "Emissivity", symbol: "eps", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.1, 1], domain: { min: 0, max: 1 } },
  sigma: { name: "Stefan-Boltzmann Constant", symbol: "sigma", dimension: DIMENSIONS.STEFAN_BOLTZMANN, unit: "W/(m^2 K^4)", isConstant: true },
  T1: { name: "Surface Temperature", symbol: "T1", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [400, 600], domain: { min: 1, max: 5000 } },
  T2: { name: "Surroundings Temperature", symbol: "T2", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [280, 320], domain: { min: 1, max: 5000 } },
  Qrad: { name: "Radiation Heat Rate", symbol: "Qrad", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);