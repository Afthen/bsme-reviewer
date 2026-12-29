import { defineRelation } from "../../../../core/knowledge/relation_builder.js";
export const MEASUREMENT_UNCERTAINTY_RELATIONS = Object.freeze([
    defineRelation({ id: "eq_math_measurement_mean", name: "Arithmetic Mean of Three Readings", canonicalTex: "\\bar{x}=\\frac{x_1+x_2+x_3}{3}", formula: "x_mean = (x1 + x2 + x3) / 3" }),
    defineRelation({ id: "eq_math_measurement_sample_std", name: "Sample Standard Deviation", canonicalTex: "s=\\sqrt{\\frac{\\sum_{j=1}^{3}(x_j-\\bar{x})^2}{2}}", formula: "s = sqrt(((x1 - x_mean)^2 + (x2 - x_mean)^2 + (x3 - x_mean)^2) / 2)", solverCapable: false }),
    defineRelation({ id: "eq_math_measurement_bias", name: "Measurement Bias", canonicalTex: "b=\\bar{x}-x_{ref}", formula: "bias = x_mean - x_ref" }),
    defineRelation({ id: "eq_math_measurement_expanded_uncertainty", name: "Expanded Uncertainty", canonicalTex: "U=ks", formula: "U = k * s" }),
    defineRelation({ id: "eq_math_measurement_lower_bound", name: "Lower Expanded-Uncertainty Bound", canonicalTex: "x_L=\\bar{x}-U", formula: "x_lower = x_mean - U" }),
    defineRelation({ id: "eq_math_measurement_upper_bound", name: "Upper Expanded-Uncertainty Bound", canonicalTex: "x_U=\\bar{x}+U", formula: "x_upper = x_mean + U" }),
    defineRelation({ id: "eq_math_measurement_relative_bias", name: "Relative Measurement Bias", canonicalTex: "b_r=\\frac{b}{x_{ref}}", formula: "relative_bias = bias / x_ref" }),
    // The percent unit has a 0.01 base scale; this solver formula is expressed in coherent fractional base units.
    defineRelation({ id: "eq_math_measurement_pct_bias", name: "Percentage Measurement Bias", canonicalTex: "b_\\%=100b_r", formula: "pct_bias = relative_bias" }),
    defineRelation({ id: "eq_math_measurement_cv", name: "Coefficient of Variation", canonicalTex: "CV=\\frac{s}{\\bar{x}}", formula: "CV = s / x_mean" })
]);
