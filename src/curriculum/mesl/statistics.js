/**
 * MESL statistics and probability knowledge.
 *
 * Statistics examples use normalized dimensionless observations so the
 * mathematical relations remain unit-neutral. The same formulas apply to
 * same-unit measurements when their unit semantics are carried consistently.
 */
import { DIMENSIONS } from "../../core/physics/dimensions.js";
const OPENSTAX_STATISTICS = Object.freeze({
    citation: "OpenStax, Introductory Statistics 2e, descriptive statistics, probability, conditional probability, independence, and regression",
    url: "https://openstax.org/details/books/introductory-statistics-2e"
});
function scalar(name, symbol, semanticRole) {
    return Object.freeze({
        name,
        symbol,
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless",
        semanticRole,
        provenance: OPENSTAX_STATISTICS
    });
}
function statisticsModel(input) {
    return Object.freeze({
        subject: "Mathematical Foundations",
        category: "MESL",
        assumptions: [
            "Statistical observations are represented as normalized dimensionless values; for measurements, all additive terms must use the same compatible unit."
        ],
        ...input
    });
}
export const MESL_STATISTICS_TOPICS = Object.freeze([
    statisticsModel({
        id: "mesl-statistics-arithmetic-mean",
        title: "MESL — Arithmetic Mean",
        varsDb: {
            S: scalar("Sum of observations", "S", "observation-sum"),
            n: scalar("Number of observations", "n", "sample-count"),
            m: scalar("Arithmetic mean", "m", "central-tendency")
        },
        equations: [{
                id: "arithmetic-mean",
                name: "Arithmetic mean",
                baseFormula: "m = S / n",
                kind: "descriptive-statistic",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "n", positive: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-weighted-mean",
        title: "MESL — Weighted Mean",
        varsDb: {
            w: scalar("Weighted sum of observations", "w", "weighted-observation-sum"),
            d: scalar("Sum of weights", "d", "weight-sum"),
            m: scalar("Weighted mean", "m", "central-tendency")
        },
        equations: [{
                id: "weighted-mean",
                name: "Weighted arithmetic mean",
                baseFormula: "m = w / d",
                kind: "descriptive-statistic",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "d", positive: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-sample-variance",
        title: "MESL — Sample Variance",
        varsDb: {
            S: scalar("Sum of squared deviations", "S", "squared-deviation-sum"),
            n: scalar("Sample size", "n", "sample-count"),
            v: scalar("Sample variance", "v", "variance")
        },
        equations: [{
                id: "sample-variance",
                name: "Sample variance",
                baseFormula: "v = S / (n - 1)",
                kind: "descriptive-statistic",
                assumptions: ["The sample contains at least two observations."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "n", min: 2, provenance: OPENSTAX_STATISTICS },
            { variable: "S", nonNegative: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-standard-deviation",
        title: "MESL — Standard Deviation",
        varsDb: {
            v: scalar("Variance", "v", "variance"),
            s: scalar("Standard deviation", "s", "standard-deviation")
        },
        equations: [{
                id: "standard-deviation",
                name: "Standard deviation as square root of variance",
                baseFormula: "s = sqrt(v)",
                kind: "descriptive-statistic",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "v", nonNegative: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-probability-complement",
        title: "MESL — Complement Rule",
        varsDb: {
            p: scalar("Probability of an event", "p", "event-probability"),
            q: scalar("Probability of the complement", "q", "complement-probability")
        },
        equations: [{
                id: "probability-complement",
                name: "Complement rule",
                baseFormula: "q = 1 - p",
                kind: "probability-law",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "p", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "q", min: 0, max: 1, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-probability-addition-rule",
        title: "MESL — Addition Rule",
        varsDb: {
            p: scalar("Probability of event A", "p", "event-probability"),
            q: scalar("Probability of event B", "q", "event-probability"),
            r: scalar("Probability of the intersection", "r", "intersection-probability"),
            u: scalar("Probability of the union", "u", "union-probability")
        },
        equations: [{
                id: "probability-addition",
                name: "General addition rule",
                baseFormula: "u = p + q - r",
                kind: "probability-law",
                assumptions: ["The intersection probability is included once in each event and subtracted once to avoid double counting."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "p", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "q", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "r", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "u", min: 0, max: 1, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-probability-conditional",
        title: "MESL — Conditional Probability",
        varsDb: {
            p: scalar("Conditioning event probability", "p", "conditioning-probability"),
            r: scalar("Intersection probability", "r", "intersection-probability"),
            q: scalar("Conditional probability", "q", "conditional-probability")
        },
        equations: [{
                id: "conditional-probability",
                name: "Conditional probability",
                baseFormula: "q = r / p",
                kind: "probability-law",
                solverCapable: true,
                assumptions: ["The conditioning event has nonzero probability."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "p", positive: true, provenance: OPENSTAX_STATISTICS },
            { variable: "q", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "r", min: 0, max: 1, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-probability-independence",
        title: "MESL — Independence Multiplication Rule",
        varsDb: {
            p: scalar("Probability of event A", "p", "event-probability"),
            q: scalar("Probability of event B", "q", "event-probability"),
            r: scalar("Joint probability", "r", "joint-probability")
        },
        equations: [{
                id: "independence-multiplication",
                name: "Multiplication rule for independent events",
                baseFormula: "r = p * q",
                kind: "probability-law",
                solverCapable: true,
                assumptions: ["Events A and B are independent."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "p", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "q", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "r", min: 0, max: 1, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-probability-bayes",
        title: "MESL — Bayes' Theorem",
        varsDb: {
            p: scalar("Likelihood", "p", "conditional-probability"),
            q: scalar("Prior probability", "q", "prior-probability"),
            r: scalar("Evidence probability", "r", "evidence-probability"),
            s: scalar("Posterior probability", "s", "posterior-probability")
        },
        equations: [{
                id: "bayes-theorem",
                name: "Bayes' theorem",
                baseFormula: "s = (p * q) / r",
                kind: "probability-law",
                assumptions: ["The evidence event has nonzero probability."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_STATISTICS },
            { variable: "p", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "q", min: 0, max: 1, provenance: OPENSTAX_STATISTICS },
            { variable: "s", min: 0, max: 1, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-z-score",
        title: "MESL — Z-Score",
        varsDb: {
            x: scalar("Observed value", "x", "observation"),
            m: scalar("Population mean", "m", "mean"),
            s: scalar("Population standard deviation", "s", "standard-deviation"),
            z: scalar("Standard score", "z", "standard-score")
        },
        equations: [{
                id: "z-score",
                name: "Standard score",
                baseFormula: "z = (x - m) / s",
                kind: "standardization-relation",
                assumptions: ["The population standard deviation is positive."],
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "s", positive: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-standard-error",
        title: "MESL — Standard Error of the Mean",
        varsDb: {
            s: scalar("Population standard deviation", "s", "standard-deviation"),
            n: scalar("Sample size", "n", "sample-count"),
            e: scalar("Standard error", "e", "standard-error")
        },
        equations: [{
                id: "standard-error-mean",
                name: "Standard error of the sample mean",
                baseFormula: "e = s / sqrt(n)",
                kind: "sampling-distribution-relation",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "s", positive: true, provenance: OPENSTAX_STATISTICS },
            { variable: "n", positive: true, provenance: OPENSTAX_STATISTICS }
        ]
    }),
    statisticsModel({
        id: "mesl-statistics-regression-line",
        title: "MESL — Simple Linear Regression",
        varsDb: {
            x: scalar("Independent variable", "x", "predictor"),
            y: scalar("Predicted response", "y", "predicted-response"),
            b: scalar("Regression intercept", "b", "regression-intercept"),
            m: scalar("Regression slope", "m", "regression-slope")
        },
        equations: [{
                id: "regression-line",
                name: "Simple linear regression line",
                baseFormula: "y = b + m * x",
                kind: "regression-model",
                provenance: OPENSTAX_STATISTICS
            }]
    }),
    statisticsModel({
        id: "mesl-statistics-regression-slope",
        title: "MESL — Regression Slope",
        varsDb: {
            c: scalar("Sample covariance", "c", "covariance"),
            v: scalar("Sample variance of predictor", "v", "variance"),
            m: scalar("Regression slope", "m", "regression-slope")
        },
        equations: [{
                id: "regression-slope",
                name: "Least-squares regression slope",
                baseFormula: "m = c / v",
                kind: "regression-parameter",
                provenance: OPENSTAX_STATISTICS
            }],
        constraints: [
            { variable: "v", positive: true, provenance: OPENSTAX_STATISTICS }
        ]
    })
]);
