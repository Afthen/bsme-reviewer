/**
 * test/unit_frame_coherence_test.js
 * Regressions for mixed-dimension derivation frame coherence:
 *  - A net-result -> target factor binds the branch root, never an operand under sqrt/^2.
 *  - Every additive-group term reduces to one working frame (target's remembered family atom),
 *    so no computed conversion scalar is discarded (orphan) and the LaTeX matches the boxed answer.
 *  - The unit sampler orders candidates by inverse-token weight with one draw per candidate.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "../src/topics/index.js";
import { withSeededRandom, collectSteps, restate, checkStep, mulberry32 } from "./matrix_helpers.js";
import { weightedCandidateOrder } from "../src/core/physics/unit_sampler.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { buildAlignedDerivationWithAnalysis } from "../src/core/knowledge/derivation.js";
import { validateDerivationLatex, assertDerivationMatchesAnswer } from "./latex_oracle.js";
import { convertUnitValue } from "../src/cas/units/definitions.js";
import { fmtSigFig, ORACLE_REL_TOLERANCE } from "../src/core/physics/dimensions.js";
const DERIV_CASES = [
    { topic: "shafting_static_combined_strength", sys: "SI", rel: "eq_shaft_stat_zp_de_sizing", target: "S_y",
        units: { Z_p: "mm^3", n_DE: "dimless", M: "lb_f-ft", T: "N-m", S_y: "bar" } },
    { topic: "shafting_static_combined_strength", sys: "US", rel: "eq_shaft_stat_zp_de_sizing", target: "S_y",
        units: { Z_p: "in^3", n_DE: "dimless", M: "kN-m", T: "lb_f-in", S_y: "bar" } },
    { topic: "shafting_rigidity_deflection", sys: "SI", rel: "eq_shaft_rdef_islope", target: "L",
        units: { I_slope: "in^4", F: "kg*m/s^2", a: "mm", b: "in", L: "mm", E: "ksi", theta_allow: "rad" } },
    { topic: "shafting_rigidity_deflection", sys: "US", rel: "eq_shaft_rdef_theta_a", target: "L",
        units: { theta_A: "rad", F: "kg*m/s^2", a: "in", b: "yd", L: "mm", E: "MPa", I: "in^4" } },
    { topic: "shafting_overhung_design", sys: "SI", rel: "eq_shaft_oh_theta_tip", target: "L",
        units: { theta_tip: "rad", W: "kg*m/s^2", a: "in", L: "mm", E: "N/mm^2", I: "mm^4" } }
];
for (const c of DERIV_CASES) {
    test(`frame coherence: ${c.topic}[${c.sys}] ${c.rel} -> ${c.target}`, async () => {
        const topic = await loadTopic(c.topic);
        const S = withSeededRandom(1, () => topic.createSystem({ sys: c.sys }));
        const step = collectSteps(topic, c.sys, S).find(s => s.id === c.rel && s.targetVar === c.target);
        assert.ok(step, `${c.rel} -> ${c.target} step exists`);
        const tokens = [...new Set([...step.nodes, step.targetVar])].filter(k => topic.varsDb[k]);
        const units = Object.fromEntries(tokens.map(k => [k, c.units[k] || S._u?.[k] || topic.varsDb[k].unit]));
        const S2 = restate(S, tokens, units, topic.varsDb, c.sys);
        const { failures } = checkStep({
            step: { ...step, expectedVal: S2[step.targetVar] },
            S: S2, varsDb: topic.varsDb, relations: topic.solverRelations,
            where: `frame-coherence ${JSON.stringify(units)}`, topicTag: `${c.topic}[${c.sys}]`
        });
        assert.deepEqual(failures.map(f => `${f.layer}: ${f.msg}`), []);
    });
}
test("weightedCandidateOrder consumes one draw per candidate and down-weights atom soup", () => {
    const candidates = [
        { unit: "N", tokens: 1 },
        { unit: "kN", tokens: 1 },
        { unit: "kg*m/s^2", tokens: 4 }
    ];
    const orig = Math.random;
    let calls = 0;
    Math.random = () => { calls++; return mulberry32(calls * 7 + 1)(); };
    try {
        weightedCandidateOrder(candidates);
        assert.equal(calls, candidates.length, "one draw per candidate");
    }
    finally {
        Math.random = orig;
    }
    const rng = mulberry32(42);
    const orig2 = Math.random;
    Math.random = rng;
    let soupFirst = 0, plainFirst = 0;
    try {
        for (let i = 0; i < 4000; i++) {
            const first = weightedCandidateOrder(candidates)[0].unit;
            if (first === "kg*m/s^2")
                soupFirst++;
            else
                plainFirst++;
        }
    }
    finally {
        Math.random = orig2;
    }
    assert.ok(soupFirst < plainFirst / 2, `atom soup must be rarer: soup=${soupFirst} plain=${plainFirst}`);
});
test("composite force/area result frame is reanalyzed before boxing", () => {
    const varsDb = {
        sigma: { dimension: DIMENSIONS.PRESSURE, unit: "psi", symbol: "\\sigma" },
        F: { dimension: DIMENSIONS.FORCE, unit: "klb_f", symbol: "F" },
        A: { dimension: DIMENSIONS.AREA, unit: "in^2", symbol: "A" }
    };
    const S = {
        sigma: 500,
        F: 1,
        A: 2,
        _u: { sigma: "psi", F: "klb_f", A: "in^2" },
        _displaySymbols: { sigma: "\\sigma", F: "F", A: "A" }
    };
    const step = {
        targetVar: "sigma",
        baseFormula: "sigma = F / A",
        canonicalTex: "\\sigma = \\frac{F}{A}",
        rhsExpr: "F / A",
        expectedVal: 500
    };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assertDerivationMatchesAnswer(result.tex, 500, "composite pressure frame", varsDb, "psi", result.hasPostConversion);
});
test("thermal expansion coefficient result frame preserves the temperature interval", () => {
    const varsDb = {
        alpha_1: { dimension: DIMENSIONS.THERMAL_EXPANSION, unit: "uin/(in*Δ°F)", symbol: "\\alpha_1" },
        delta_th: { dimension: DIMENSIONS.LENGTH, unit: "in", symbol: "\\delta_{th}" },
        L: { dimension: DIMENSIONS.LENGTH, unit: "in", symbol: "L" },
        dT: { dimension: DIMENSIONS.TEMPERATURE, unit: "Δ°F", symbol: "\\Delta T" }
    };
    const S = {
        alpha_1: 6.5,
        delta_th: 0.13,
        L: 80,
        dT: 250,
        _u: { alpha_1: "uin/(in*Δ°F)", delta_th: "in", L: "in", dT: "Δ°F" },
        _displaySymbols: { alpha_1: "\\alpha_1", delta_th: "\\delta_{th}", L: "L", dT: "\\Delta T" }
    };
    const step = {
        targetVar: "alpha_1",
        baseFormula: "alpha_1 = delta_th / (L * dT)",
        canonicalTex: "\\alpha_1 = \\frac{\\delta_{th}}{L\\Delta T}",
        rhsExpr: "delta_th / (L * dT)",
        expectedVal: 6.5
    };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assertDerivationMatchesAnswer(result.tex, 6.5, "thermal expansion coefficient frame", varsDb, "uin/(in*Δ°F)", result.hasPostConversion);
});
test("angular denominator is dimensionless for pressure while preserving milli-radian scale", () => {
    const varsDb = {
        E: { dimension: DIMENSIONS.PRESSURE, unit: "MPa", symbol: "E" },
        F: { dimension: DIMENSIONS.FORCE, unit: "kN", symbol: "F" },
        A: { dimension: DIMENSIONS.AREA, unit: "cm^2", symbol: "A" },
        theta: { dimension: DIMENSIONS.ANGLE, unit: "mrad", symbol: "theta" }
    };
    const S = {
        E: 10000, F: 1, A: 1, theta: 1,
        _u: { E: "MPa", F: "kN", A: "cm^2", theta: "mrad" },
        _displaySymbols: { E: "E", F: "F", A: "A", theta: "theta" }
    };
    const step = { targetVar: "E", baseFormula: "E = F / (A * theta)", rhsExpr: "F / (A * theta)", expectedVal: 10000 };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assert.equal(result.hasPostConversion, true);
    assert.ok(result.conversionScalars.some(value => Math.abs(value - 1000) < 1e-9));
    assertDerivationMatchesAnswer(result.tex, 10000, "pressure result with angular denominator", varsDb, "MPa", result.hasPostConversion);
});
test("dimensionless expression converts to a milli-radian result frame", () => {
    const varsDb = {
        theta: { dimension: DIMENSIONS.ANGLE, unit: "mrad", symbol: "theta" },
        a: { dimension: DIMENSIONS.LENGTH, unit: "m", symbol: "a" },
        b: { dimension: DIMENSIONS.LENGTH, unit: "m", symbol: "b" }
    };
    const S = {
        theta: 1000, a: 1, b: 1,
        _u: { theta: "mrad", a: "m", b: "m" },
        _displaySymbols: { theta: "theta", a: "a", b: "b" }
    };
    const step = { targetVar: "theta", baseFormula: "theta = a / b", rhsExpr: "a / b", expectedVal: 1000 };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assert.equal(result.hasPostConversion, true);
    assert.ok(result.conversionScalars.some(value => Math.abs(value - 1000) < 1e-9));
    assertDerivationMatchesAnswer(result.tex, 1000, "dimensionless ratio to milli-radians", varsDb, "mrad", result.hasPostConversion);
});
test("specific fuel consumption result frame retains the hour/energy conversion", () => {
    const varsDb = {
        bsfc: { dimension: DIMENSIONS.SPECIFIC_CONSUMPTION, unit: "kg/kWh", symbol: "bsfc" },
        m_f: { dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", symbol: "m_f" },
        BP: { dimension: DIMENSIONS.POWER, unit: "kW", symbol: "BP" }
    };
    const S = {
        bsfc: 0.194805,
        m_f: 0.0541125,
        BP: 1000,
        _u: { bsfc: "kg/kWh", m_f: "kg/s", BP: "kW" },
        _displaySymbols: { bsfc: "bsfc", m_f: "\\dot{m}_f", BP: "BP" }
    };
    const step = {
        targetVar: "bsfc",
        baseFormula: "bsfc = m_f / BP",
        canonicalTex: "bsfc = \\frac{\\dot{m}_f}{BP}",
        rhsExpr: "m_f / BP",
        expectedVal: 0.194805
    };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assertDerivationMatchesAnswer(result.tex, 0.194805, "specific fuel consumption frame", varsDb, "kg/kWh", result.hasPostConversion);
});
test("linear required result frame applies its scale exactly once before boxing", () => {
    const varsDb = {
        F: { dimension: DIMENSIONS.FORCE, unit: "lb_f", symbol: "F" },
        X: { dimension: DIMENSIONS.FORCE, unit: "klb_f", symbol: "X" }
    };
    const S = {
        F: 28945.6,
        X: 28.9456,
        _u: { F: "lb_f", X: "klb_f" },
        _displaySymbols: { F: "F", X: "X" }
    };
    const step = {
        targetVar: "F",
        baseFormula: "F = X",
        canonicalTex: "F = X",
        rhsExpr: "X",
        requiredUnits: { F: "klb_f" },
        expectedVal: 28945.6
    };
    const result = buildAlignedDerivationWithAnalysis(step, S, [step], varsDb, []);
    validateDerivationLatex(result.tex);
    assert.equal(result.hasPostConversion, false, "requiredUnits scaling is already emitted by unit analysis");
    assert.ok(result.conversionScalars.some(value => Math.abs(value - 1000) < 1e-9), "the explicit linear result-frame scale must be audited");
    assertDerivationMatchesAnswer(result.tex, 28945.6, "linear force frame", varsDb, "lb_f", result.hasPostConversion);
});
describe("LaTeX conversion-chain oracle invariants", () => {
    test("accepts a unit-scaled conversion row that uses the formula result as its input", () => {
        const derivation = String.raw `$$\begin{aligned}
x &= a + b \\
&= 10 \\
&= 10 \times 1000 \\
x &= \boxed{10000}
\end{aligned}$$`;
        assert.doesNotThrow(() => assertDerivationMatchesAnswer(derivation, 10000, "oracle-valid-linear-conversion-chain", {}, null, true));
    });
    test("accepts an affine conversion row whose input is the formula result", () => {
        const derivation = String.raw `$$\begin{aligned}
x &= a + b \\
&= 20 \\
&= (20 + 273.15) \times 1.8 \\
x &= \boxed{527.67}
\end{aligned}$$`;
        assert.doesNotThrow(() => assertDerivationMatchesAnswer(derivation, 527.67, "oracle-valid-affine-conversion-chain", {}, null, true));
    });
    test("rejects a broken intermediate conversion even when the final box matches", () => {
        const derivation = String.raw `$$\begin{aligned}
x &= a + b \\
&= 5 \\
&= 4 \times 3 \\
x &= \boxed{12}
\end{aligned}$$`;
        assert.throws(() => assertDerivationMatchesAnswer(derivation, 12, "oracle-corrupted-conversion-input", {}, null, true), /Formula row evaluated to 5, but post-conversion row input is 4/);
    });
    test("does not treat preparation rows as result-frame conversions", () => {
        const derivation = String.raw `$$\begin{aligned}
T_1 &= 20 + 273.15 = 293.15 \, K \\
x &= a + b \\
&= 5 + 5 \\
x &= \boxed{10}
\end{aligned}$$`;
        assert.doesNotThrow(() => assertDerivationMatchesAnswer(derivation, 10, "oracle-preparation-without-post-conversion", {}, null, false));
    });
});
test("registered compound result frames convert finite values", () => {
    const cases = [
        [500, "psi", "klb_f/(in^2)", DIMENSIONS.PRESSURE, 0.5],
        [6.5, "uin/(in*Δ°F)", "in/(in*Δ°F)", DIMENSIONS.THERMAL_EXPANSION, 0.0000065],
        [0.194805, "kg/kWh", "kg/(s*kW)", DIMENSIONS.SPECIFIC_CONSUMPTION, 0.0000541125],
        [28945.6, "lb_f", "klb_f", DIMENSIONS.FORCE, 28.9456]
    ];
    for (const [value, fromUnit, toUnit, dimension, expected] of cases) {
        const actual = convertUnitValue(value, fromUnit, toUnit, dimension);
        assert.ok(Number.isFinite(actual), `Non-finite conversion: ${fromUnit} -> ${toUnit}`);
        assert.ok(Math.abs(actual - expected) <= Math.max(Math.abs(expected) * 1e-10, 1e-12), `Unexpected conversion ${fromUnit} -> ${toUnit}: ${actual} vs ${expected}`);
    }
});
test("small intermediate values use scientific notation before display rounding exceeds oracle tolerance", () => {
    const value = 0.000044372;
    const latex = fmtSigFig(value, 6, true);
    const plain = fmtSigFig(value, 6, false);
    assert.ok(latex.includes("\\times 10^{-5}"));
    assert.ok(Math.abs(Number(plain) - value) <= Math.abs(value) * ORACLE_REL_TOLERANCE, `Displayed ${plain} exceeds the relative display tolerance for ${value}`);
    assert.equal(fmtSigFig(0.00123, 6, false), "0.00123");
});
