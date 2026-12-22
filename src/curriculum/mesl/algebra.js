/**
 * MESL mathematical-foundation knowledge: Algebra.
 *
 * Canonical typed fact inputs for runtime knowledge discovery. Each relation
 * gets its own model scope so a reused symbol (for example, "a") cannot
 * silently merge an addend with a polynomial coefficient.
 */
import { DIMENSIONS } from "../../core/dimensions.js";
const OPENSTAX_ALGEBRA = Object.freeze({
    citation: "OpenStax, Algebra and Trigonometry 2e, real numbers, equations, inequalities, polynomials, and rational expressions",
    url: "https://openstax.org/details/books/algebra-and-trigonometry-2e"
});
function scalar(name, symbol, aliases = []) {
    return Object.freeze({
        name,
        symbol,
        aliases,
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        engineeringConceptId: "mathematics.real-scalar",
        semanticRole: "real-scalar",
        provenance: OPENSTAX_ALGEBRA
    });
}
function algebraModel(input) {
    return Object.freeze({
        subject: "Mathematical Foundations",
        category: "MESL",
        ...input
    });
}
/**
 * These are independent scoped models, not one shared symbol table. A local
 * symbol is meaningful only inside its source model; discovery may propose
 * correspondences but does not assert equivalence between them.
 */
export const MESL_ALGEBRA_TOPICS = Object.freeze([
    algebraModel({
        id: "mesl-algebra-addition",
        title: "MESL — Additive Composition",
        varsDb: {
            a: scalar("First addend", "a", ["first addend"]),
            b: scalar("Second addend", "b", ["second addend"]),
            sum: scalar("Sum", "c", ["sum", "total"])
        },
        equations: [{
                id: "additive-composition",
                name: "Additive composition",
                baseFormula: "a + b = sum",
                kind: "algebraic-identity",
                provenance: OPENSTAX_ALGEBRA
            }]
    }),
    algebraModel({
        id: "mesl-algebra-ratio",
        title: "MESL — Ratios and Division",
        varsDb: {
            numerator: scalar("Ratio numerator", "n", ["numerator"]),
            denominator: scalar("Ratio denominator", "d", ["denominator"]),
            ratio: scalar("Ratio value", "r", ["ratio", "quotient"])
        },
        equations: [{
                id: "ratio-definition",
                name: "Ratio definition",
                baseFormula: "numerator / denominator = ratio",
                kind: "algebraic-definition",
                assumptions: ["The divisor must be nonzero."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "denominator", nonzero: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-linear-function",
        title: "MESL — Linear Functions",
        varsDb: {
            x: scalar("Independent variable", "x", ["independent variable", "input"]),
            m: scalar("Slope or rate of change", "m", ["slope", "rate of change"]),
            intercept: scalar("Vertical intercept", "b", ["intercept", "constant term"]),
            y: scalar("Dependent variable", "y", ["dependent variable", "output"])
        },
        equations: [{
                id: "linear-function",
                name: "Linear function",
                baseFormula: "y = m * x + intercept",
                kind: "function-model",
                provenance: OPENSTAX_ALGEBRA
            }]
    }),
    algebraModel({
        id: "mesl-algebra-quadratic-equation",
        title: "MESL — Quadratic Equations",
        varsDb: {
            a: scalar("Quadratic leading coefficient", "a", ["leading coefficient"]),
            b: scalar("Linear coefficient", "b", ["linear coefficient"]),
            c: scalar("Constant coefficient", "c", ["constant coefficient"]),
            x: scalar("Polynomial variable", "x", ["unknown", "root"])
        },
        equations: [{
                id: "quadratic-polynomial",
                name: "Quadratic polynomial equation",
                baseFormula: "a * x^2 + b * x + c = 0",
                kind: "polynomial-equation",
                assumptions: ["The leading coefficient must be nonzero for the polynomial to be quadratic."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "a", nonzero: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-percentage",
        title: "MESL — Percentages and Fractions",
        varsDb: {
            percentage: scalar("Percentage value", "p", ["percent value", "percentage"]),
            fraction: scalar("Fractional value", "r", ["fraction", "decimal equivalent"])
        },
        equations: [{
                id: "percentage-as-fraction",
                name: "Percentage to fractional value",
                baseFormula: "percentage / 100 = fraction",
                kind: "ratio-definition",
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { left: "percentage", operator: ">=", right: 0, provenance: OPENSTAX_ALGEBRA },
            { left: "percentage", operator: "<=", right: 100, provenance: OPENSTAX_ALGEBRA }
        ]
    })
]);
