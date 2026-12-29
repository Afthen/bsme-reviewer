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
const OPENSTAX_COMPLEX = Object.freeze({
    citation: "OpenStax, Algebra and Trigonometry 2e, §2.4: Complex Numbers",
    url: "https://openstax.org/books/algebra-and-trigonometry-2e/pages/2-4-complex-numbers"
});
function complexComponent(name, symbol, semanticRole) {
    return Object.freeze({
        name,
        symbol,
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        engineeringConceptId: "mathematics.complex-number-component",
        semanticRole,
        provenance: OPENSTAX_COMPLEX
    });
}
function currencyAmount(name, symbol, aliases = []) {
    return Object.freeze({
        name,
        symbol,
        aliases,
        dimension: DIMENSIONS.CURRENCY,
        unit: "PHP",
        engineeringConceptId: "finance.currency-amount",
        semanticRole: "currency-amount",
        provenance: OPENSTAX_ALGEBRA
    });
}
function volume(name, symbol, aliases = []) {
    return Object.freeze({
        name,
        symbol,
        aliases,
        dimension: DIMENSIONS.VOLUME,
        unit: "L",
        engineeringConceptId: "fluid.volume",
        semanticRole: "volume",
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
            c: scalar("Sum", "c", ["sum", "total"])
        },
        equations: [{
                id: "additive-composition",
                name: "Additive composition",
                baseFormula: "a + b = c",
                kind: "algebraic-identity",
                provenance: OPENSTAX_ALGEBRA
            }, {
                id: "distributive-property",
                name: "Distributive property of multiplication over addition",
                baseFormula: "a * (b + c) = a * b + a * c",
                kind: "algebraic-identity",
                provenance: OPENSTAX_ALGEBRA
            }]
    }),
    algebraModel({
        id: "mesl-algebra-order-of-operations",
        title: "MESL — Order of Operations and Numerical Evaluation",
        varsDb: {
            a: scalar("Minuend", "a"),
            b: scalar("Multiplier", "b"),
            c: scalar("First addend", "c"),
            d: scalar("Second addend", "d"),
            g: scalar("Grouped sum", "g"),
            p: scalar("Grouped product", "p"),
            y: scalar("Difference", "y"),
            x: scalar("Power base", "x"),
            n: scalar("Exponent", "n"),
            e: scalar("Power value", "e"),
            m: scalar("Power multiplier", "m"),
            t: scalar("Power product", "t"),
            k: scalar("Addend", "k"),
            z: scalar("Final sum", "z")
        },
        equations: [
            {
                id: "evaluate-parentheses",
                name: "Evaluate grouped addition",
                baseFormula: "g = c + d",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "multiply-grouped-sum",
                name: "Multiply grouped sum",
                baseFormula: "p = b * g",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "subtract-grouped-product",
                name: "Subtract grouped product",
                baseFormula: "y = a - p",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "evaluate-exponent",
                name: "Evaluate exponent",
                baseFormula: "e = x ^ n",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "multiply-power",
                name: "Multiply power",
                baseFormula: "t = m * e",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "add-power-product",
                name: "Add power product",
                baseFormula: "z = k + t",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            }
        ],
        constraints: []
    }),
    algebraModel({
        id: "mesl-algebra-scientific-notation",
        title: "MESL — Scientific Notation",
        varsDb: {
            x: scalar("Decimal value", "x"), d: scalar("Decimal places shifted", "d"),
            n: scalar("Power-of-ten exponent", "n"), p: scalar("Power of ten", "p"),
            c: scalar("Scientific-notation coefficient", "c"), a: scalar("First coefficient", "a"),
            b: scalar("Second coefficient", "b"), m: scalar("First exponent", "m"),
            k: scalar("Second exponent", "k"), r: scalar("Product coefficient", "r"),
            s: scalar("Product exponent", "s"), v: scalar("Product power of ten", "v"),
            y: scalar("Scientific-notation product", "y")
        },
        equations: [
            { id: "set-negative-exponent", name: "Decimal-to-scientific exponent", baseFormula: "n = -d", kind: "algebraic-identity", solverCapable: true, assumptions: ["The decimal point is shifted right to normalize a positive value smaller than one."], provenance: OPENSTAX_ALGEBRA },
            { id: "evaluate-power-of-ten", name: "Evaluate power of ten", baseFormula: "p = 10 ^ n", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "normalize-scientific-coefficient", name: "Normalize scientific-notation coefficient", baseFormula: "c = x / p", kind: "algebraic-identity", solverCapable: true, assumptions: ["The normalized coefficient has magnitude at least one and less than ten."], provenance: OPENSTAX_ALGEBRA },
            { id: "multiply-scientific-coefficients", name: "Multiply scientific-notation coefficients", baseFormula: "r = a * b", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "add-scientific-exponents", name: "Add scientific-notation exponents", baseFormula: "s = m + k", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "evaluate-product-power-of-ten", name: "Evaluate product power of ten", baseFormula: "v = 10 ^ s", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "combine-scientific-product", name: "Combine coefficient and power", baseFormula: "y = r * v", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA }
        ],
        constraints: []
    }),
    algebraModel({
        id: "mesl-algebra-radicals",
        title: "MESL — Principal Square Roots and Radicals",
        varsDb: {
            a: scalar("Radicand coefficient", "a"),
            x: scalar("Nonnegative variable", "x"),
            c: scalar("Principal square-root coefficient", "c"),
            r: scalar("Simplified radical result", "r")
        },
        equations: [
            { id: "principal-square-root-coefficient", name: "Principal square root of coefficient", baseFormula: "c = sqrt(a)", kind: "algebraic-identity", solverCapable: true, assumptions: ["The radicand coefficient is nonnegative and the principal square root is used."], provenance: OPENSTAX_ALGEBRA },
            { id: "simplify-square-variable-radical", name: "Simplify square root of a squared nonnegative variable", baseFormula: "r = c * x", kind: "algebraic-identity", solverCapable: true, assumptions: ["x is nonnegative, so sqrt(x^2) = x rather than |x|."], provenance: OPENSTAX_ALGEBRA },
            { id: "principal-radical-form", name: "Principal radical form", baseFormula: "r = sqrt(a * x ^ 2)", kind: "algebraic-identity", solverCapable: true, assumptions: ["a and x are nonnegative."], provenance: OPENSTAX_ALGEBRA }
        ],
        constraints: [
            { variable: "a", nonNegative: true, provenance: OPENSTAX_ALGEBRA },
            { variable: "x", nonNegative: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-polynomial-addition",
        title: "MESL — Addition of Polynomials",
        varsDb: {
            a: scalar("First quadratic coefficient", "a"),
            b: scalar("First linear coefficient", "b"),
            c: scalar("First constant term", "c"),
            d: scalar("Second quadratic coefficient", "d"),
            e: scalar("Second linear coefficient", "e"),
            f: scalar("Second constant term", "f"),
            g: scalar("Resulting quadratic coefficient", "g"),
            h: scalar("Resulting linear coefficient", "h"),
            i: scalar("Resulting constant term", "i")
        },
        equations: [
            { id: "add-quadratic-coefficients", name: "Add quadratic coefficients", baseFormula: "g = a + d", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "add-linear-coefficients", name: "Add linear coefficients", baseFormula: "h = b + e", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA },
            { id: "add-constant-terms", name: "Add constant terms", baseFormula: "i = c + f", kind: "algebraic-identity", solverCapable: true, provenance: OPENSTAX_ALGEBRA }
        ],
        constraints: []
    }),
    algebraModel({
        id: "mesl-algebra-ratio",
        title: "MESL — Ratios and Division",
        varsDb: {
            n: scalar("Ratio numerator", "n", ["numerator"]),
            d: scalar("Ratio denominator", "d", ["denominator"]),
            r: scalar("Ratio value", "r", ["ratio", "quotient"]),
            C: volume("Concentrate volume", "C", ["first component volume"]),
            W: volume("Water volume", "W", ["second component volume"])
        },
        equations: [{
                id: "ratio-definition",
                name: "Ratio definition",
                baseFormula: "n / d = r",
                kind: "algebraic-definition",
                solverCapable: true,
                assumptions: ["The divisor must be nonzero."],
                provenance: OPENSTAX_ALGEBRA
            }, {
                id: "mixture-proportion",
                name: "Mixture component proportion",
                baseFormula: "C / W = n / d",
                kind: "algebraic-definition",
                solverCapable: true,
                assumptions: ["The water-parts denominator and water volume must be nonzero."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "d", nonzero: true, provenance: OPENSTAX_ALGEBRA },
            { variable: "W", nonzero: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-linear-function",
        title: "MESL — Linear Functions",
        varsDb: {
            x: scalar("Independent variable", "x", ["independent variable", "input"]),
            m: scalar("Slope or rate of change", "m", ["slope", "rate of change"]),
            b: scalar("Vertical intercept", "b", ["intercept", "constant term"]),
            y: scalar("Dependent variable", "y", ["dependent variable", "output"])
        },
        equations: [{
                id: "linear-function",
                name: "Linear function",
                baseFormula: "y = m * x + b",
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
            p: scalar("Percentage value", "p", ["percent value", "percentage"]),
            r: scalar("Fractional value", "r", ["fraction", "decimal equivalent"])
        },
        equations: [{
                id: "percentage-as-fraction",
                name: "Percentage to fractional value",
                baseFormula: "p / 100 = r",
                kind: "ratio-definition",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { left: "p", operator: ">=", right: 0, provenance: OPENSTAX_ALGEBRA },
            { left: "p", operator: "<=", right: 100, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-percentage-change",
        title: "MESL — Percentage Change in Currency Values",
        varsDb: {
            b: currencyAmount("Base value", "b", ["initial value", "original price"]),
            f: currencyAmount("Final value", "f", ["new value", "final price"]),
            c: currencyAmount("Absolute change", "c", ["difference", "increase", "decrease"]),
            r: scalar("Relative change", "r", ["fractional change", "relative difference"]),
            p: scalar("Percentage change", "p", ["percentage increase", "percentage decrease"])
        },
        equations: [
            {
                id: "absolute-change",
                name: "Absolute change",
                baseFormula: "c = f - b",
                kind: "algebraic-identity",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "relative-change",
                name: "Relative change",
                baseFormula: "r = c / b",
                kind: "ratio-definition",
                solverCapable: true,
                assumptions: ["The base value must be nonzero."],
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "percentage-change",
                name: "Percentage change",
                baseFormula: "p / 100 = r",
                kind: "ratio-definition",
                solverCapable: true,
                provenance: OPENSTAX_ALGEBRA
            }
        ],
        constraints: [
            { variable: "b", nonzero: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-algebra-equivalence-preserving-operations",
        title: "MESL — Equivalence-Preserving Equation and Inequality Operations",
        varsDb: {
            left: scalar("Left-hand quantity", "L"),
            right: scalar("Right-hand quantity", "R"),
            offset: scalar("Common additive quantity", "c"),
            factor: scalar("Common multiplicative factor", "k")
        },
        equations: [
            { id: "equality-add-common-quantity", name: "Add the same quantity to both sides", baseFormula: "left + offset = right + offset", kind: "equivalence-preserving-transformation", solverCapable: false, assumptions: ["The starting relation is left = right; adding the same real quantity to both sides preserves equality."], provenance: OPENSTAX_ALGEBRA },
            { id: "equality-multiply-common-nonzero-factor", name: "Multiply both sides by the same nonzero factor", baseFormula: "left * factor = right * factor", kind: "equivalence-preserving-transformation", solverCapable: false, assumptions: ["The starting relation is left = right and factor is nonzero; multiplication by the same factor preserves equality."], provenance: OPENSTAX_ALGEBRA },
            { id: "equality-divide-common-nonzero-factor", name: "Divide both sides by the same nonzero factor", baseFormula: "left / factor = right / factor", kind: "equivalence-preserving-transformation", solverCapable: false, assumptions: ["The starting relation is left = right and factor is nonzero; division by zero is not permitted."], provenance: OPENSTAX_ALGEBRA },
            { id: "inequality-multiply-positive-factor", name: "Multiply an inequality by a positive factor", baseFormula: "left * factor > right * factor", kind: "inequality-preserving-transformation", solverCapable: false, assumptions: ["The starting relation is left > right and factor is positive; the inequality direction is preserved."], provenance: OPENSTAX_ALGEBRA },
            { id: "inequality-multiply-negative-factor", name: "Multiply an inequality by a negative factor", baseFormula: "left * factor < right * factor", kind: "inequality-preserving-transformation", solverCapable: false, assumptions: ["The starting relation is left > right and factor is negative; the inequality direction reverses."], provenance: OPENSTAX_ALGEBRA }
        ],
        constraints: [{ variable: "factor", nonzero: true, provenance: OPENSTAX_ALGEBRA }]
    }),
    algebraModel({
        id: "mesl-algebra-linear-equation",
        title: "MESL — Linear Equation Solving",
        varsDb: {
            a: scalar("Coefficient of the unknown", "a", ["unknown coefficient"]),
            b: scalar("Additive constant", "b", ["constant term"]),
            c: scalar("Equation right-hand value", "c", ["right-hand side"]),
            x: scalar("Unknown value", "x", ["unknown", "solution"])
        },
        equations: [{
                id: "linear-equation",
                name: "Linear equation in one unknown",
                baseFormula: "a * x + b = c",
                kind: "linear-equation",
                assumptions: ["The coefficient of the unknown must be nonzero for a unique solution."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "a", nonzero: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-exponent-laws",
        title: "MESL — Laws of Exponents",
        varsDb: {
            x: scalar("Positive base", "x", ["base"]),
            m: scalar("First exponent", "m", ["first exponent"]),
            n: scalar("Second exponent", "n", ["second exponent"])
        },
        equations: [{
                id: "product-of-powers",
                name: "Product of powers with a common base",
                baseFormula: "x^m * x^n = x^(m + n)",
                kind: "exponent-identity",
                assumptions: ["For unrestricted real exponents, the common base is positive."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "x", positive: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-exponential-function",
        title: "MESL — Exponential Growth and Decay",
        varsDb: {
            a: scalar("Initial magnitude", "a", ["initial value", "amplitude"]),
            b: scalar("Exponential base", "b", ["growth factor", "decay factor"]),
            x: scalar("Independent variable", "x", ["input"]),
            y: scalar("Exponential output", "y", ["output"])
        },
        equations: [{
                id: "exponential-function",
                name: "Exponential growth or decay model",
                baseFormula: "y = a * b^x",
                kind: "exponential-model",
                assumptions: ["For a nonconstant real exponential model, a is positive, b is positive, and b is not one."],
                provenance: OPENSTAX_ALGEBRA
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_ALGEBRA },
            { variable: "b", positive: true, provenance: OPENSTAX_ALGEBRA },
            { left: "b", operator: "!=", right: 1, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-quadratic-formula",
        title: "MESL — Quadratic Formula and Discriminant",
        varsDb: {
            a: scalar("Quadratic leading coefficient", "a", ["leading coefficient"]),
            b: scalar("Linear coefficient", "b", ["linear coefficient"]),
            c: scalar("Constant coefficient", "c", ["constant coefficient"]),
            d: scalar("Quadratic discriminant", "d", ["discriminant"]),
            u: scalar("First real root", "u", ["positive-branch root"]),
            v: scalar("Second real root", "v", ["negative-branch root"])
        },
        equations: [
            {
                id: "quadratic-discriminant",
                name: "Quadratic discriminant",
                baseFormula: "d = b^2 - 4 * a * c",
                kind: "polynomial-invariant",
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "quadratic-root-plus",
                name: "Quadratic formula, positive square-root branch",
                baseFormula: "u = (-b + sqrt(d)) / (2 * a)",
                kind: "closed-form-solution",
                assumptions: ["The leading coefficient is nonzero and the discriminant is nonnegative for real roots."],
                provenance: OPENSTAX_ALGEBRA
            },
            {
                id: "quadratic-root-minus",
                name: "Quadratic formula, negative square-root branch",
                baseFormula: "v = (-b - sqrt(d)) / (2 * a)",
                kind: "closed-form-solution",
                assumptions: ["The leading coefficient is nonzero and the discriminant is nonnegative for real roots."],
                provenance: OPENSTAX_ALGEBRA
            }
        ],
        constraints: [
            { variable: "a", nonzero: true, provenance: OPENSTAX_ALGEBRA },
            { variable: "d", nonNegative: true, provenance: OPENSTAX_ALGEBRA }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-complex-addition-subtraction",
        title: "MESL — Complex-Number Addition and Subtraction",
        varsDb: {
            realA: complexComponent("First complex number real part", "a", "complex-real-component"),
            imaginaryA: complexComponent("First complex number imaginary coefficient", "b", "complex-imaginary-component"),
            realB: complexComponent("Second complex number real part", "c", "complex-real-component"),
            imaginaryB: complexComponent("Second complex number imaginary coefficient", "d", "complex-imaginary-component"),
            realSum: complexComponent("Sum real part", "sumReal", "complex-real-component"),
            imaginarySum: complexComponent("Sum imaginary coefficient", "sumImaginary", "complex-imaginary-component"),
            realDifference: complexComponent("Difference real part", "differenceReal", "complex-real-component"),
            imaginaryDifference: complexComponent("Difference imaginary coefficient", "differenceImaginary", "complex-imaginary-component")
        },
        equations: [
            { id: "complex-add-real-parts", name: "Add real components", baseFormula: "realSum = realA + realB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-add-imaginary-parts", name: "Add imaginary components", baseFormula: "imaginarySum = imaginaryA + imaginaryB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-subtract-real-parts", name: "Subtract real components", baseFormula: "realDifference = realA - realB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-subtract-imaginary-parts", name: "Subtract imaginary components", baseFormula: "imaginaryDifference = imaginaryA - imaginaryB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-complex-multiplication",
        title: "MESL — Complex-Number Multiplication",
        assumptions: ["Represent each complex number in standard form a + bi; use i² = -1 when collecting real and imaginary components."],
        varsDb: {
            realA: complexComponent("First complex number real part", "a", "complex-real-component"),
            imaginaryA: complexComponent("First complex number imaginary coefficient", "b", "complex-imaginary-component"),
            realB: complexComponent("Second complex number real part", "c", "complex-real-component"),
            imaginaryB: complexComponent("Second complex number imaginary coefficient", "d", "complex-imaginary-component"),
            realProduct: complexComponent("Product real part", "productReal", "complex-real-component"),
            imaginaryProduct: complexComponent("Product imaginary coefficient", "productImaginary", "complex-imaginary-component")
        },
        equations: [
            { id: "complex-product-real-part", name: "Real component of complex product", baseFormula: "realProduct = realA * realB - imaginaryA * imaginaryB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-product-imaginary-part", name: "Imaginary component of complex product", baseFormula: "imaginaryProduct = realA * imaginaryB + imaginaryA * realB", kind: "complex-arithmetic", solverCapable: true, provenance: OPENSTAX_COMPLEX }
        ]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-complex-conjugate-modulus",
        title: "MESL — Complex Conjugates and Modulus",
        varsDb: {
            realPart: complexComponent("Complex number real part", "a", "complex-real-component"),
            imaginaryPart: complexComponent("Complex number imaginary coefficient", "b", "complex-imaginary-component"),
            conjugateRealPart: complexComponent("Conjugate real part", "conjugateReal", "complex-real-component"),
            conjugateImaginaryPart: complexComponent("Conjugate imaginary coefficient", "conjugateImaginary", "complex-imaginary-component"),
            modulus: complexComponent("Complex modulus", "modulus", "complex-modulus")
        },
        equations: [
            { id: "complex-conjugate-real-part", name: "Real component of complex conjugate", baseFormula: "conjugateRealPart = realPart", kind: "complex-conjugation", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-conjugate-imaginary-part", name: "Imaginary component of complex conjugate", baseFormula: "conjugateImaginaryPart = -imaginaryPart", kind: "complex-conjugation", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-modulus", name: "Complex modulus", baseFormula: "modulus = sqrt(realPart ^ 2 + imaginaryPart ^ 2)", kind: "complex-modulus", solverCapable: true, provenance: OPENSTAX_COMPLEX }
        ],
        constraints: [{ variable: "modulus", nonNegative: true, provenance: OPENSTAX_COMPLEX }]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-complex-division",
        title: "MESL — Complex-Number Division",
        assumptions: ["The divisor is nonzero; its squared modulus is therefore strictly positive."],
        varsDb: {
            realNumerator: complexComponent("Numerator real part", "a", "complex-real-component"),
            imaginaryNumerator: complexComponent("Numerator imaginary coefficient", "b", "complex-imaginary-component"),
            realDenominator: complexComponent("Divisor real part", "c", "complex-real-component"),
            imaginaryDenominator: complexComponent("Divisor imaginary coefficient", "d", "complex-imaginary-component"),
            denominatorModulusSquared: complexComponent("Squared modulus of divisor", "denominatorModulusSquared", "complex-modulus-squared"),
            realQuotient: complexComponent("Quotient real part", "quotientReal", "complex-real-component"),
            imaginaryQuotient: complexComponent("Quotient imaginary coefficient", "quotientImaginary", "complex-imaginary-component")
        },
        equations: [
            { id: "complex-divisor-modulus-squared", name: "Squared modulus of complex divisor", baseFormula: "denominatorModulusSquared = realDenominator ^ 2 + imaginaryDenominator ^ 2", kind: "complex-modulus-squared", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-division-real-part", name: "Real component of complex quotient", baseFormula: "realQuotient = (realNumerator * realDenominator + imaginaryNumerator * imaginaryDenominator) / denominatorModulusSquared", kind: "complex-division", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "complex-division-imaginary-part", name: "Imaginary component of complex quotient", baseFormula: "imaginaryQuotient = (imaginaryNumerator * realDenominator - realNumerator * imaginaryDenominator) / denominatorModulusSquared", kind: "complex-division", solverCapable: true, provenance: OPENSTAX_COMPLEX }
        ],
        constraints: [{ variable: "denominatorModulusSquared", positive: true, provenance: OPENSTAX_COMPLEX }]
    }),
    algebraModel({
        id: "mesl-advanced-algebra-imaginary-unit-powers",
        title: "MESL — Cyclic Powers of the Imaginary Unit",
        varsDb: {
            squareRealPart: complexComponent("Real component of i squared", "iSquaredReal", "complex-real-component"),
            cubeImaginaryPart: complexComponent("Imaginary coefficient of i cubed", "iCubedImaginary", "complex-imaginary-component"),
            fourthRealPart: complexComponent("Real component of i to the fourth power", "iFourthReal", "complex-real-component")
        },
        equations: [
            { id: "imaginary-unit-square", name: "Square of the imaginary unit", baseFormula: "squareRealPart = -1", kind: "complex-identity", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "imaginary-unit-cube", name: "Cube of the imaginary unit", baseFormula: "cubeImaginaryPart = -1", kind: "complex-identity", solverCapable: true, provenance: OPENSTAX_COMPLEX },
            { id: "imaginary-unit-fourth-power", name: "Fourth power of the imaginary unit", baseFormula: "fourthRealPart = 1", kind: "complex-identity", solverCapable: true, provenance: OPENSTAX_COMPLEX }
        ]
    })
]);
