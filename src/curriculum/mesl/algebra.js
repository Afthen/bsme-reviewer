/**
 * MESL mathematical-foundation knowledge: Algebra.
 *
 * This is canonical, typed fact input for runtime engineering-knowledge
 * discovery, not a duplicate lesson outline or a manually authored graph.
 * The accompanying curriculum catalog remains the source for study sequencing
 * and course grouping; relationships here come only from equations and domains.
 */
import { DIMENSIONS } from "../../core/dimensions.js";
const OPENSTAX_ALGEBRA = Object.freeze({
    citation: "OpenStax, Algebra and Trigonometry 2e, real numbers, equations, inequalities, polynomials, and rational expressions",
    url: "https://openstax.org/details/books/algebra-and-trigonometry-2e"
});
const DIMENSIONLESS = Object.freeze({
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    engineeringConceptId: "mathematics.real-scalar",
    semanticRole: "real-scalar",
    provenance: OPENSTAX_ALGEBRA
});
/**
 * Algebraic identities and model forms are represented as relations among
 * scoped scalar occurrences. No topic/prerequisite edges are authored here.
 */
export const MESL_ALGEBRA_TOPIC = Object.freeze({
    id: "mesl-algebra-foundations",
    title: "MESL — Algebraic Foundations",
    subject: "Mathematical Foundations",
    category: "MESL",
    assumptions: [
        {
            id: "real-domain",
            kind: "number-system",
            statement: "Unless a relation states otherwise, scalar variables range over the real numbers."
        },
        {
            id: "equivalence-preserving-operations",
            kind: "algebraic-validity",
            statement: "An equation transformation must preserve its solution set; division requires a proven nonzero divisor."
        }
    ],
    varsDb: {
        a: { ...DIMENSIONLESS, name: "First coefficient or addend", symbol: "a", aliases: ["first coefficient", "first addend"] },
        b: { ...DIMENSIONLESS, name: "Second coefficient or divisor", symbol: "b", aliases: ["second coefficient", "second addend", "divisor"] },
        c: { ...DIMENSIONLESS, name: "Constant or sum", symbol: "c", aliases: ["constant term", "sum"] },
        x: { ...DIMENSIONLESS, name: "Independent scalar", symbol: "x", aliases: ["independent variable"] },
        y: { ...DIMENSIONLESS, name: "Dependent scalar", symbol: "y", aliases: ["dependent variable"] },
        m: { ...DIMENSIONLESS, name: "Linear coefficient", symbol: "m", aliases: ["slope", "rate of change"] },
        p: { ...DIMENSIONLESS, name: "Percentage value", symbol: "p", aliases: ["percent value", "percentage"] },
        r: { ...DIMENSIONLESS, name: "Ratio or fractional value", symbol: "r", aliases: ["ratio", "fraction"] }
    },
    equations: [
        {
            id: "additive-composition",
            name: "Additive composition",
            baseFormula: "a + b = c",
            kind: "algebraic-identity",
            provenance: OPENSTAX_ALGEBRA
        },
        {
            id: "ratio-definition",
            name: "Ratio definition",
            baseFormula: "a / b = r",
            kind: "algebraic-definition",
            assumptions: ["The divisor b must be nonzero."],
            provenance: OPENSTAX_ALGEBRA
        },
        {
            id: "linear-function",
            name: "Linear function",
            baseFormula: "y = m * x + c",
            kind: "function-model",
            provenance: OPENSTAX_ALGEBRA
        },
        {
            id: "quadratic-polynomial",
            name: "Quadratic polynomial equation",
            baseFormula: "a * x^2 + b * x + c = 0",
            kind: "polynomial-equation",
            assumptions: ["The leading coefficient a must be nonzero for the equation to be quadratic."],
            provenance: OPENSTAX_ALGEBRA
        },
        {
            id: "percentage-as-fraction",
            name: "Percentage to fractional value",
            baseFormula: "p / 100 = r",
            kind: "ratio-definition",
            provenance: OPENSTAX_ALGEBRA
        }
    ],
    constraints: [
        { variable: "b", nonzero: true, provenance: OPENSTAX_ALGEBRA },
        { variable: "a", nonzero: true, provenance: OPENSTAX_ALGEBRA },
        { left: "p", operator: ">=", right: 0, provenance: OPENSTAX_ALGEBRA },
        { left: "p", operator: "<=", right: 100, provenance: OPENSTAX_ALGEBRA }
    ]
});
