import { DIMENSIONS } from "../../core/physics/dimensions.js";
const OPENSTAX = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §§3.1–3.9: derivative definition, differentiation rules, rates of change, trigonometric, chain, exponential and logarithmic derivatives", url: "https://openstax.org/details/books/calculus-volume-1" });
const LIMITS = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.1: Defining the Derivative", url: "https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative" });
const OPTIMIZATION = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §4.7: Optimization Problems", url: "https://openstax.org/books/calculus-volume-1/pages/4-7-optimization-problems" });
const SHAPE = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §4.5: Derivatives and the Shape of a Graph", url: "https://openstax.org/books/calculus-volume-1/pages/4-5-derivatives-and-the-shape-of-a-graph" });
const RULES = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.3 Differentiation Rules", url: "https://openstax.org/books/calculus-volume-1/pages/3-3-differentiation-rules" });
const CHAIN = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.6 The Chain Rule", url: "https://openstax.org/books/calculus-volume-1/pages/3-6-the-chain-rule" });
const TRIG = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.5 Derivatives of Trigonometric Functions", url: "https://openstax.org/books/calculus-volume-1/pages/3-5-derivatives-of-trigonometric-functions" });
const EXPLOG = Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.9 Derivatives of Exponential and Logarithmic Functions", url: "https://openstax.org/books/calculus-volume-1/pages/3-9-derivatives-of-exponential-and-logarithmic-functions" });
function scalar(name, symbol, semanticRole) { return Object.freeze({ name, symbol, dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", semanticRole, provenance: OPENSTAX }); }
function physical(name, symbol, dimension, unit, semanticRole) { return Object.freeze({ name, symbol, dimension, unit, semanticRole, provenance: Object.freeze({ citation: "OpenStax, Calculus Volume 1, §3.4 Derivatives as Rates of Change", url: "https://openstax.org/books/calculus-volume-1/pages/3-4-derivatives-as-rates-of-change" }) }); }
function optimizationScalar(name, symbol, semanticRole) {
    return Object.freeze({ ...scalar(name, symbol, semanticRole), provenance: OPTIMIZATION });
}
function optimizationPhysical(name, symbol, dimension, unit, semanticRole) {
    return Object.freeze({ ...physical(name, symbol, dimension, unit, semanticRole), provenance: OPTIMIZATION });
}
function model(input) { return Object.freeze({ subject: "Mathematical Foundations", category: "MESL", assumptions: ["Function values and independent variables are normalized dimensionless scalars unless a model explicitly declares physical units."], ...input }); }
export const MESL_DIFFERENTIAL_CALCULUS_TOPICS = Object.freeze([
    model({ id: "mesl-calculus-constant-rule", title: "MESL — Derivative of a Constant", varsDb: { y: scalar("Derivative of a constant function", "y", "derivative") }, equations: [{ id: "constant-derivative", name: "Constant rule", baseFormula: "y = 0", kind: "differentiation-rule", assumptions: ["The differentiated function is constant with respect to its independent variable."], provenance: RULES }] }),
    model({ id: "mesl-calculus-power-rule", title: "MESL — Power Rule", varsDb: { x: scalar("Independent variable", "x", "independent-variable"), n: scalar("Real exponent", "n", "exponent"), y: scalar("Derivative", "y", "derivative") }, equations: [{ id: "power-rule", name: "Power rule", baseFormula: "y = n * x^(n - 1)", kind: "differentiation-rule", assumptions: ["For arbitrary real exponents, x is positive; integer exponents also admit their usual larger domains."], provenance: RULES }], constraints: [{ variable: "x", positive: true, provenance: RULES }] }),
    model({ id: "mesl-calculus-constant-multiple-rule", title: "MESL — Constant-Multiple Rule", varsDb: { c: scalar("Constant multiplier", "c", "constant-multiplier"), u: scalar("Derivative of the unscaled function", "u", "derivative"), y: scalar("Derivative of the scaled function", "y", "derivative") }, equations: [{ id: "constant-multiple-rule", name: "Constant-multiple rule", baseFormula: "y = c * u", kind: "differentiation-rule", provenance: RULES }] }),
    model({ id: "mesl-calculus-sum-rule", title: "MESL — Sum Rule", varsDb: { u: scalar("Derivative of first function", "u", "derivative"), v: scalar("Derivative of second function", "v", "derivative"), y: scalar("Derivative of the sum", "y", "derivative") }, equations: [{ id: "sum-rule", name: "Sum rule", baseFormula: "y = u + v", kind: "differentiation-rule", provenance: RULES }] }),
    model({ id: "mesl-calculus-difference-rule", title: "MESL — Difference Rule", varsDb: { u: scalar("Derivative of first function", "u", "derivative"), v: scalar("Derivative of second function", "v", "derivative"), y: scalar("Derivative of the difference", "y", "derivative") }, equations: [{ id: "difference-rule", name: "Difference rule", baseFormula: "y = u - v", kind: "differentiation-rule", provenance: RULES }] }),
    model({ id: "mesl-calculus-product-rule", title: "MESL — Product Rule", varsDb: { u: scalar("First function", "u", "function-value"), v: scalar("Derivative of second function", "v", "derivative"), w: scalar("Derivative of first function", "w", "derivative"), z: scalar("Second function", "z", "function-value"), y: scalar("Derivative of the product", "y", "derivative") }, equations: [{ id: "product-rule", name: "Product rule", baseFormula: "y = u * v + w * z", kind: "differentiation-rule", assumptions: ["u and z are differentiable functions; v and w are their respective derivatives in the displayed product order."], provenance: RULES }] }),
    model({ id: "mesl-calculus-quotient-rule", title: "MESL — Quotient Rule", varsDb: { u: scalar("Derivative of numerator", "u", "derivative"), v: scalar("Denominator function", "v", "function-value"), w: scalar("Numerator function", "w", "function-value"), z: scalar("Derivative of denominator", "z", "derivative"), y: scalar("Derivative of quotient", "y", "derivative") }, equations: [{ id: "quotient-rule", name: "Quotient rule", baseFormula: "y = (u * v - w * z) / (v^2)", kind: "differentiation-rule", assumptions: ["v is nonzero on the interval of differentiation; u and z are the derivatives of w and v respectively."], provenance: RULES }] }),
    model({ id: "mesl-calculus-chain-rule", title: "MESL — Chain Rule", varsDb: { u: scalar("Outer derivative evaluated at the inner function", "u", "outer-derivative"), v: scalar("Derivative of the inner function", "v", "inner-derivative"), y: scalar("Derivative of the composite function", "y", "composite-derivative") }, equations: [{ id: "chain-rule", name: "Chain rule", baseFormula: "y = u * v", kind: "differentiation-rule", assumptions: ["The differentiated function is a composition of differentiable outer and inner functions."], provenance: CHAIN }] }),
    model({ id: "mesl-calculus-sine-derivative", title: "MESL — Derivative of Sine", varsDb: { x: scalar("Angle in radians", "x", "angle"), y: scalar("Derivative of sine", "y", "derivative") }, equations: [{ id: "sine-derivative", name: "Derivative of sine", baseFormula: "y = cos(x)", kind: "differentiation-rule", assumptions: ["x is measured in radians."], provenance: TRIG }] }),
    model({ id: "mesl-calculus-cosine-derivative", title: "MESL — Derivative of Cosine", varsDb: { x: scalar("Angle in radians", "x", "angle"), y: scalar("Derivative of cosine", "y", "derivative") }, equations: [{ id: "cosine-derivative", name: "Derivative of cosine", baseFormula: "y = -sin(x)", kind: "differentiation-rule", assumptions: ["x is measured in radians."], provenance: TRIG }] }),
    model({ id: "mesl-calculus-exponential-derivative", title: "MESL — Derivative of the Natural Exponential", varsDb: { x: scalar("Independent variable", "x", "independent-variable"), y: scalar("Derivative of the natural exponential", "y", "derivative") }, equations: [{ id: "natural-exponential-derivative", name: "Derivative of the natural exponential", baseFormula: "y = exp(x)", kind: "differentiation-rule", provenance: EXPLOG }] }),
    model({ id: "mesl-calculus-logarithmic-derivative", title: "MESL — Derivative of the Natural Logarithm", varsDb: { x: scalar("Positive independent variable", "x", "independent-variable"), y: scalar("Derivative of the natural logarithm", "y", "derivative") }, equations: [{ id: "natural-logarithm-derivative", name: "Derivative of the natural logarithm", baseFormula: "y = 1 / x", kind: "differentiation-rule", assumptions: ["The logarithm's argument is positive."], provenance: EXPLOG }], constraints: [{ variable: "x", positive: true, provenance: EXPLOG }] }),
    model({
        id: "mesl-calculus-derivative-difference-quotient",
        title: "MESL — Difference Quotient and Limiting Definition of Derivative",
        varsDb: {
            x: scalar("Point at which the derivative is considered", "x", "independent-variable"),
            h: scalar("Nonzero input increment", "h", "input-increment"),
            fx: scalar("Function value at x", "fx", "function-value"),
            fxh: scalar("Function value at x plus h", "fxh", "function-value"),
            differenceQuotient: scalar("Finite-increment difference quotient", "q", "difference-quotient")
        },
        equations: [{
                id: "finite-difference-quotient",
                name: "Finite-increment difference quotient",
                baseFormula: "differenceQuotient = (fxh - fx) / h",
                kind: "difference-quotient",
                assumptions: ["h is nonzero; fx denotes f(x), and fxh denotes f(x+h). This relation is the finite-increment quotient, not the derivative at a nonzero h."],
                provenance: LIMITS
            }],
        constraints: [{ variable: "h", nonzero: true, provenance: LIMITS }],
        assumptions: ["The derivative f'(x), when it exists, is the limit of this quotient as h approaches zero. The limit is the defining concept; the finite-h quotient is not itself asserted to equal the derivative."]
    }),
    model({
        id: "mesl-calculus-derivative-sign-analysis",
        title: "MESL — First- and Second-Derivative Sign Analysis",
        varsDb: {
            firstDerivativeSign: scalar("Sign class of the first derivative on an interval", "s1", "derivative-sign-class"),
            secondDerivativeSign: scalar("Sign class of the second derivative on an interval", "s2", "derivative-sign-class"),
            firstDerivativeAtCriticalPoint: scalar("First derivative at a stationary candidate", "fPrimeAtC", "derivative"),
            secondDerivativeAtCriticalPoint: scalar("Second derivative at a stationary candidate", "fDoublePrimeAtC", "second-derivative")
        },
        equations: [{
                id: "stationary-point-condition",
                name: "Stationary-point first-derivative condition",
                baseFormula: "firstDerivativeAtCriticalPoint = 0",
                kind: "critical-point-condition",
                provenance: SHAPE
            }],
        constraints: [
            { variable: "firstDerivativeSign", integer: true, oneOf: [-1, 0, 1], provenance: SHAPE },
            { variable: "secondDerivativeSign", integer: true, oneOf: [-1, 0, 1], provenance: SHAPE }
        ],
        assumptions: [
            "On an interval where the function is differentiable, a positive first derivative implies increasing behavior and a negative first derivative implies decreasing behavior; a zero first derivative throughout an interval implies a constant function. An isolated zero identifies only a stationary candidate.",
            "Where the function is twice differentiable on an interval, a positive second derivative implies concavity up and a negative second derivative implies concavity down. A zero of the second derivative alone is inconclusive; an inflection point requires a change in concavity.",
            "At a stationary point c where the first derivative is zero, if the second derivative is continuous near c, a positive second derivative at c implies a local minimum and a negative second derivative implies a local maximum; a zero second derivative or failed test hypotheses are inconclusive."
        ]
    }),
    model({
        id: "mesl-calculus-bounded-optimization",
        title: "MESL — Bounded One-Variable Optimization",
        varsDb: {
            lowerBound: scalar("Lower endpoint of the feasible interval", "a", "feasible-bound"),
            upperBound: scalar("Upper endpoint of the feasible interval", "b", "feasible-bound"),
            normalizedParameter: scalar("Normalized design parameter", "t", "design-parameter"),
            designVariable: scalar("Design variable on the feasible interval", "x", "design-variable"),
            objectiveDerivative: scalar("Derivative of the objective with respect to the normalized parameter", "fPrime", "objective-derivative"),
            objectiveAtLower: scalar("Objective value at the lower endpoint", "fLower", "objective-value"),
            objectiveAtUpper: scalar("Objective value at the upper endpoint", "fUpper", "objective-value"),
            objectiveAtCandidate: scalar("Objective value at an interior critical candidate", "fCandidate", "objective-value")
        },
        equations: [
            { id: "closed-interval-parameterization", name: "Parameterize the closed feasible interval", baseFormula: "designVariable = lowerBound + normalizedParameter * (upperBound - lowerBound)", kind: "feasible-domain-parameterization", solverCapable: true, provenance: OPTIMIZATION },
            { id: "interior-stationarity-condition", name: "Interior stationary-point condition", baseFormula: "objectiveDerivative = 0", kind: "optimization-stationarity-condition", solverCapable: false, provenance: OPTIMIZATION }
        ],
        constraints: [{ variable: "normalizedParameter", min: 0, max: 1, provenance: OPTIMIZATION }],
        assumptions: [
            "The feasible set is the closed interval [a,b], with a no greater than b; t in [0,1] parameterizes every feasible design variable x = a + t(b-a).",
            "Assume the objective is continuous on [a,b] and differentiable on (a,b). A global extremum on this closed interval must be sought among both endpoints and interior critical points where the derivative is zero or does not exist.",
            "A stationary point alone does not establish an optimum. Evaluate the objective at every feasible endpoint and critical candidate and compare the values; second-derivative tests classify local behavior only when their hypotheses hold.",
            "This model covers a normalized one-variable closed-interval method only. It does not represent arbitrary engineering constraints, multiple design variables, physical units, or Lagrange/KKT conditions; those require explicit domain-specific models."
        ]
    }),
    model({
        id: "mesl-calculus-fixed-perimeter-rectangle-optimization",
        title: "MESL — Maximum Area of a Fixed-Perimeter Rectangle",
        varsDb: {
            perimeter: optimizationPhysical("Fixed rectangle perimeter", "P", DIMENSIONS.LENGTH, "m", "fixed-perimeter"),
            normalizedParameter: optimizationScalar("Normalized width allocation", "t", "design-parameter"),
            width: optimizationPhysical("Rectangle width", "w", DIMENSIONS.LENGTH, "m", "design-variable"),
            length: optimizationPhysical("Rectangle length", "l", DIMENSIONS.LENGTH, "m", "design-variable"),
            area: optimizationPhysical("Rectangle area", "A", DIMENSIONS.AREA, "m^2", "objective-value"),
            areaDerivative: optimizationPhysical("Area derivative with respect to normalized allocation", "dA/dt", DIMENSIONS.AREA, "m^2", "objective-derivative"),
            areaSecondDerivative: optimizationPhysical("Second area derivative with respect to normalized allocation", "d2A/dt2", DIMENSIONS.AREA, "m^2", "objective-second-derivative"),
            optimalParameter: optimizationScalar("Optimal normalized width allocation", "tStar", "optimal-design-parameter"),
            maximumArea: optimizationPhysical("Maximum rectangle area", "Amax", DIMENSIONS.AREA, "m^2", "maximum-objective-value")
        },
        equations: [
            { id: "rectangle-width-parameterization", name: "Rectangle width from fixed perimeter", baseFormula: "width = (perimeter / 2) * normalizedParameter", kind: "design-parameterization", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-length-parameterization", name: "Rectangle length from fixed perimeter", baseFormula: "length = (perimeter / 2) * (1 - normalizedParameter)", kind: "design-parameterization", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-area-objective", name: "Rectangle area objective", baseFormula: "area = width * length", kind: "optimization-objective", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-area-first-derivative", name: "Area derivative with respect to normalized allocation", baseFormula: "areaDerivative = (perimeter ^ 2 / 4) * (1 - 2 * normalizedParameter)", kind: "optimization-derivative", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-area-stationarity", name: "Interior stationary condition for rectangle area", baseFormula: "areaDerivative = 0", kind: "optimization-stationarity-condition", solverCapable: false, provenance: OPTIMIZATION },
            { id: "rectangle-optimal-allocation", name: "Optimal normalized width allocation", baseFormula: "optimalParameter = 1 / 2", kind: "optimization-solution", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-area-second-derivative", name: "Second derivative of rectangle area", baseFormula: "areaSecondDerivative = -(perimeter ^ 2) / 2", kind: "optimization-second-derivative", solverCapable: true, provenance: OPTIMIZATION },
            { id: "rectangle-maximum-area", name: "Maximum area for fixed perimeter", baseFormula: "maximumArea = perimeter ^ 2 / 16", kind: "optimization-maximum-objective", solverCapable: true, provenance: OPTIMIZATION }
        ],
        constraints: [
            { variable: "perimeter", positive: true, provenance: OPTIMIZATION },
            { variable: "normalizedParameter", min: 0, max: 1, provenance: OPTIMIZATION }
        ],
        assumptions: [
            "The rectangle has a fixed positive perimeter P. The normalized allocation t lies in [0,1], so width and length are nonnegative and every feasible allocation is represented.",
            "The area objective is A(t) = (P^2/4)t(1-t). Its first derivative is zero at t = 1/2 and its second derivative is -P^2/2, which is negative for P > 0; the interior stationary point is therefore the unique maximum.",
            "At t = 0 and t = 1 the area is zero. The maximum area is P^2/16, attained by the square with width and length P/4.",
            "This is a mathematical MESL optimization example, not a complete mechanical design model. Wall thickness, strength, buckling, manufacturing, thermal, flow, and other engineering constraints are intentionally outside this model."
        ]
    }),
    model({ id: "mesl-calculus-position-rate", title: "MESL — Velocity as the Derivative of Position", varsDb: { dx: physical("Differential change in position", "dx", DIMENSIONS.LENGTH, "m", "position-differential"), dt: physical("Differential change in time", "dt", DIMENSIONS.TIME, "s", "time-differential"), v: physical("Instantaneous velocity", "v", DIMENSIONS.VELOCITY, "m/s", "time-derivative-of-position") }, equations: [{ id: "velocity-position-derivative", name: "Velocity as position derivative", baseFormula: "v = dx / dt", kind: "physical-rate-of-change", assumptions: ["dx/dt denotes the instantaneous derivative of position with respect to time; dt is nonzero."], provenance: OPENSTAX }] }),
    model({ id: "mesl-calculus-velocity-rate", title: "MESL — Acceleration as the Derivative of Velocity", varsDb: { dv: physical("Differential change in velocity", "dv", DIMENSIONS.VELOCITY, "m/s", "velocity-differential"), dt: physical("Differential change in time", "dt", DIMENSIONS.TIME, "s", "time-differential"), a: physical("Instantaneous acceleration", "a", DIMENSIONS.ACCELERATION, "m/s^2", "time-derivative-of-velocity") }, equations: [{ id: "acceleration-velocity-derivative", name: "Acceleration as velocity derivative", baseFormula: "a = dv / dt", kind: "physical-rate-of-change", assumptions: ["dv/dt denotes the instantaneous derivative of velocity with respect to time; dt is nonzero."], provenance: OPENSTAX }] }),
    model({
        id: "mesl-calculus-physical-derivative-units",
        title: "MESL — Physical Units of a Derivative",
        varsDb: {
            differentialVolume: physical("Differential volume", "dV", DIMENSIONS.VOLUME, "m^3", "differential-volume"),
            differentialTime: physical("Differential time", "dt", DIMENSIONS.TIME, "s", "differential-time"),
            volumeFlowRate: physical("Instantaneous volumetric flow rate", "dV/dt", DIMENSIONS.VOLUME_FLOW, "m^3/s", "physical-derivative")
        },
        equations: [{
                id: "volumetric-flow-derivative",
                name: "Volumetric flow rate as a derivative",
                baseFormula: "volumeFlowRate = differentialVolume / differentialTime",
                kind: "physical-derivative-unit-semantics",
                solverCapable: false,
                assumptions: ["The quotient denotes the differential relation dV/dt at an operating point, not a finite-change approximation ΔV/Δt.", "The derivative exists at the operating point; its physical dimension is the volume dimension divided by the time dimension."],
                provenance: LIMITS
            }]
    }),
]);
