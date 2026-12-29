import { DIMENSIONS } from "../../../core/physics/dimensions.js";
const MITCALC = Object.freeze({
    citation: "MIT OpenCourseWare, 18.02 Multivariable Calculus, Fall 2007: partial derivatives, double/triple integrals and vector calculus",
    url: "https://ocw.mit.edu/courses/18-02-multivariable-calculus-fall-2007/"
});
const MITDE = Object.freeze({
    citation: "MIT OpenCourseWare, 18.03SC Differential Equations, Fall 2011: Laplace transforms and unit-step response",
    url: "https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/"
});
function q(name, symbol, dimension, unit, semanticRole, provenance = MITCALC) {
    return Object.freeze({ name, symbol, dimension, unit, semanticRole, provenance });
}
function model(input) {
    return Object.freeze({
        subject: "Advanced Mathematics",
        category: "MESL Course",
        assumptions: ["The scalar fields and transform pairs are used on the stated domains; variables are real unless a transform-domain condition is stated."],
        ...input
    });
}
export const MESL_ADVANCED_ANALYSIS_TOPICS = Object.freeze([
    model({
        id: "mesl-advanced-math-polynomial-partial-derivatives",
        title: "MESL Advanced Mathematics — Partial Derivatives of a Polynomial Field",
        varsDb: {
            f: q("Scalar field value", "f", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar-field"),
            x: q("Independent variable x", "x", DIMENSIONS.DIMENSIONLESS, "dimless", "independent-variable"),
            y: q("Independent variable y", "y", DIMENSIONS.DIMENSIONLESS, "dimless", "independent-variable"),
            dfdx: q("Partial derivative with respect to x", "dfdx", DIMENSIONS.DIMENSIONLESS, "dimless", "partial-derivative"),
            dfdy: q("Partial derivative with respect to y", "dfdy", DIMENSIONS.DIMENSIONLESS, "dimless", "partial-derivative"),
            d2fdxdy: q("Mixed partial derivative, first x then y", "d2fdxdy", DIMENSIONS.DIMENSIONLESS, "dimless", "mixed-partial-derivative"),
            d2fdyx: q("Mixed partial derivative, first y then x", "d2fdyx", DIMENSIONS.DIMENSIONLESS, "dimless", "mixed-partial-derivative")
        },
        equations: [
            { id: "polynomial-scalar-field", name: "Polynomial scalar field", baseFormula: "f = x^2 * y + 3 * y^2", kind: "scalar-field", assumptions: ["f(x,y) = x²y + 3y²."], provenance: MITCALC },
            { id: "partial-derivative-x", name: "Partial derivative with respect to x", baseFormula: "dfdx = 2 * x * y", kind: "partial-derivative", assumptions: ["y is held constant while differentiating with respect to x."], provenance: MITCALC },
            { id: "partial-derivative-y", name: "Partial derivative with respect to y", baseFormula: "dfdy = x^2 + 6 * y", kind: "partial-derivative", assumptions: ["x is held constant while differentiating with respect to y."], provenance: MITCALC },
            { id: "mixed-partial-x-then-y", name: "Mixed partial derivative, x then y", baseFormula: "d2fdxdy = 2 * x", kind: "mixed-partial-derivative", assumptions: ["The polynomial scalar field is twice continuously differentiable."], provenance: MITCALC },
            { id: "mixed-partial-y-then-x", name: "Mixed partial derivative, y then x", baseFormula: "d2fdyx = 2 * x", kind: "mixed-partial-derivative", assumptions: ["The polynomial scalar field is twice continuously differentiable; the mixed partials are equal."], provenance: MITCALC }
        ]
    }),
    model({
        id: "mesl-advanced-math-rectangular-double-integral",
        title: "MESL Advanced Mathematics — Double Integral of a Constant over a Rectangle",
        varsDb: {
            integral: q("Double-integral result", "integral", DIMENSIONS.AREA, "m^2", "double-integral"),
            c: q("Constant scalar field", "c", DIMENSIONS.DIMENSIONLESS, "dimless", "constant-integrand"),
            Lx: q("Rectangle width", "Lx", DIMENSIONS.LENGTH, "m", "integration-domain-width"),
            Ly: q("Rectangle height", "Ly", DIMENSIONS.LENGTH, "m", "integration-domain-height")
        },
        equations: [{
                id: "rectangular-double-integral-constant",
                name: "Double integral of a constant over a rectangle",
                baseFormula: "integral = c * Lx * Ly",
                kind: "double-integral",
                assumptions: ["The integration domain is a rectangle with side lengths Lx and Ly, and the scalar field is constant c."],
                provenance: MITCALC
            }],
        constraints: [{ variable: "Lx", positive: true, provenance: MITCALC }, { variable: "Ly", positive: true, provenance: MITCALC }]
    }),
    model({
        id: "mesl-advanced-math-laplace-unit-step",
        title: "MESL Advanced Mathematics — Laplace Transform of the Unit Step",
        varsDb: {
            F: q("Laplace transform", "F", DIMENSIONS.TIME, "s", "laplace-transform", MITDE),
            s: q("Laplace parameter", "s", DIMENSIONS.FREQUENCY, "1/s", "laplace-parameter", MITDE)
        },
        equations: [{
                id: "laplace-unit-step",
                name: "Laplace transform of the unit step",
                baseFormula: "F = 1 / s",
                kind: "laplace-transform",
                solverCapable: true,
                assumptions: ["The causal unit-step signal is transformed for real s > 0."],
                provenance: MITDE
            }],
        constraints: [{ variable: "s", positive: true, provenance: MITDE }]
    }),
    model({
        id: "mesl-advanced-math-laplace-decaying-exponential",
        title: "MESL Advanced Mathematics — Laplace Transform of a Decaying Exponential",
        varsDb: {
            F: q("Laplace transform", "F", DIMENSIONS.TIME, "s", "laplace-transform", MITDE),
            s: q("Laplace parameter", "s", DIMENSIONS.FREQUENCY, "1/s", "laplace-parameter", MITDE),
            a: q("Positive decay constant", "a", DIMENSIONS.FREQUENCY, "1/s", "exponential-decay-rate", MITDE)
        },
        equations: [{
                id: "laplace-decaying-exponential",
                name: "Laplace transform of exp(-a*t)",
                baseFormula: "F = 1 / (s + a)",
                kind: "laplace-transform",
                assumptions: ["The signal is exp(-a*t) for t ≥ 0 and a > 0; the real transform parameter satisfies s > -a."],
                provenance: MITDE
            }],
        constraints: [{ variable: "a", positive: true, provenance: MITDE }]
    })
]);
