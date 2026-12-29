import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const MEASUREMENT_UNCERTAINTY_VARS_DB = Object.freeze({
    x1: { name: "First Repeated Measurement", symbol: "x_1", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x2: { name: "Second Repeated Measurement", symbol: "x_2", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x3: { name: "Third Repeated Measurement", symbol: "x_3", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x_ref: { name: "Reference Dimension", symbol: "x_{ref}", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x_mean: { name: "Arithmetic Mean", symbol: "\\bar{x}", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    s: { name: "Sample Standard Deviation", symbol: "s", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    k: { name: "Coverage Factor", symbol: "k", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isConstant: true },
    U: { name: "Expanded Measurement Uncertainty", symbol: "U", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x_lower: { name: "Lower Expanded-Uncertainty Bound", symbol: "x_L", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    x_upper: { name: "Upper Expanded-Uncertainty Bound", symbol: "x_U", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    bias: { name: "Measurement Bias", symbol: "b", dimension: DIMENSIONS.LENGTH, unit: "mm" },
    relative_bias: { name: "Relative Measurement Bias", symbol: "b_r", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    pct_bias: { name: "Percentage Measurement Bias", symbol: "b_\\%", dimension: DIMENSIONS.PERCENTAGE, unit: "%" },
    CV: { name: "Coefficient of Variation", symbol: "CV", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});
