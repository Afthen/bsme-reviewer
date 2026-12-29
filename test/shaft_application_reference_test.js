import { test } from "node:test";
import assert from "node:assert/strict";
import { generateProblem } from "../src/core/problem/problem_gen.js";
import { convertUnitValue, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";
import { shaftRigidityTorsionTopic } from "../src/topics/machine_design/shafting/rigidity_torsion/index.js";
import { SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE } from "../src/topics/machine_design/shafting/rigidity_torsion/system.js";
const EXPECTED = {
    main: { psi: 4000, calculatedK: 80.25, standardK: 80 },
    line: { psi: 6000, calculatedK: 53.5, standardK: 53.5 },
    short: { psi: 8500, calculatedK: 37.76, standardK: 38 }
};
function close(actual, expected, label) {
    const tolerance = Math.max(1e-10, Math.abs(expected) * 1e-10);
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
}
test("shaft application reference exposes Main, Line, and Short without adding a governing k equation", () => {
    assert.deepEqual(Object.keys(SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE), ["main", "line", "short"]);
    for (const [id, expected] of Object.entries(EXPECTED)) {
        const row = SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE[id];
        assert.equal(row.allowableShearStressPsi, expected.psi);
        assert.equal(row.calculatedK, expected.calculatedK);
        assert.equal(row.standardK, expected.standardK);
        assert.equal(row.source, "[2]");
        assert.ok(Object.isFrozen(row), `${id} reference row must be immutable`);
    }
    assert.ok(Object.isFrozen(SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE));
    assert.equal(shaftRigidityTorsionTopic.applicationReference, SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE);
    assert.equal(shaftRigidityTorsionTopic.varsDb.k, undefined);
    assert.equal(JSON.stringify(shaftRigidityTorsionTopic.equations).includes("321000"), false, "reference-only k correlation must not enter the governing equation graph");
});
test("each shaft application feeds the existing torsional-strength equations in SI and US", () => {
    for (const [id, expected] of Object.entries(EXPECTED)) {
        const us = shaftRigidityTorsionTopic.createSystem({ sys: "US", application: id });
        const si = shaftRigidityTorsionTopic.createSystem({ sys: "SI", application: id });
        assert.equal(us.shaft_application, id);
        assert.equal(si.shaft_application, id);
        assert.equal(us._u.tau_allow, "psi");
        assert.equal(si._u.tau_allow, "MPa");
        assert.equal(us.tau_allow, expected.psi);
        close(si.tau_allow, convertUnitValue(expected.psi, "psi", "MPa"), `${id} SI allowable shear stress`);
        close(convertUnitValue(si.tau_allow, "MPa", "psi"), us.tau_allow, `${id} SI/US stress equivalence`);
        close(us.Z_p_str, us.T / us.tau_allow, `${id} US existing section-modulus relation`);
        const torqueNmm = convertUnitValue(si.T, "N-m", "N-mm");
        close(si.Z_p_str, torqueNmm / si.tau_allow, `${id} SI existing section-modulus relation`);
        close(us.d_str_T, Math.cbrt(16 * us.Z_p_str / Math.PI), `${id} US existing diameter relation`);
        close(si.d_str_T, Math.cbrt(16 * si.Z_p_str / Math.PI), `${id} SI existing diameter relation`);
        assert.equal(us._applicationReference.calculatedK, expected.calculatedK);
        assert.equal(us._applicationReference.standardK, expected.standardK);
        assert.equal(us._applicationReference.source, "[2]");
        assert.equal("k" in us, false, "k is reference metadata, not a generated physical variable");
    }
});
test("problem generation forwards validated topic-specific system options", () => {
    for (const id of ["main", "line", "short"]) {
        const problem = generateProblem(shaftRigidityTorsionTopic, () => 0, {
            mode: "US",
            systemOptions: { application: id }
        });
        assert.equal(problem.system.shaft_application, id);
        assert.equal(problem.system._applicationReference.standardK, EXPECTED[id].standardK);
    }
    assert.throws(() => generateProblem(shaftRigidityTorsionTopic, () => 0, { systemOptions: [] }), TypeError);
});
test("Main is the deterministic default and invalid system/application selectors fail closed", () => {
    const defaultSystem = shaftRigidityTorsionTopic.createSystem({ sys: "US" });
    const explicitMain = shaftRigidityTorsionTopic.createSystem({ sys: "US", application: "main" });
    assert.equal(defaultSystem.tau_allow, explicitMain.tau_allow);
    assert.equal(defaultSystem.shaft_application, "main");
    assert.throws(() => shaftRigidityTorsionTopic.createSystem({ sys: "metric", application: "main" }), RangeError);
    assert.throws(() => shaftRigidityTorsionTopic.createSystem({ sys: "SI", application: "unknown" }), RangeError);
});
test("Mott Example Problem 3-16 independently validates single-load shaft deflection and bearing slopes", async () => {
    const topic = await import("../src/topics/machine_design/shafting/rigidity_deflection/index.js")
        .then(module => module.shaftRigidityDeflectionTopic);
    // Mott, Vavrek & Wang, Machine Elements in Mechanical Design, 6th ed. (2018),
    // Ch. 3, Fig. 3-23 / Example Problem 3-16, printed pp. 111-112.
    // The source's signed downward deflections are represented here as positive
    // magnitudes because the current single-load relation set has no signed load
    // convention. Shaft 2 is only the first of the book's two superposition terms.
    const cases = [
        {
            name: "Shaft 1 midpoint load",
            F: 240, L: 6, a: 3, b: 3, E: 30e6, I: 0.0155,
            publishedDeflection: 0.0023
        },
        {
            name: "Shaft 2 gear-B first load component",
            F: 240, L: 14, a: 3, b: 11, E: 30e6, I: 0.0491,
            publishedDeflection: 0.0042
        }
    ];
    const relationTargets = [
        ["eq_shaft_rdef_span", "L"],
        ["eq_shaft_rdef_force_res", "F"],
        ["eq_shaft_rdef_dv", "delta_v"],
        ["eq_shaft_rdef_dh", "delta_h"],
        ["eq_shaft_rdef_dres", "delta"],
        ["eq_shaft_rdef_theta_a", "theta_A"],
        ["eq_shaft_rdef_theta_b", "theta_B"],
        ["eq_shaft_rdef_energy", "U_b"],
        ["eq_shaft_rdef_moment", "M"]
    ];
    const relations = new Map(topic.equations.map(relation => [relation.id, relation]));
    for (const fixture of cases) {
        const { F, L, a, b, E, I } = fixture;
        // Independent fixed-input beam calculations; no generated system values.
        const delta = F * a ** 2 * b ** 2 / (3 * E * I * L);
        const thetaA = F * a * b * (L + b) / (6 * E * I * L);
        const thetaB = F * a * b * (L + a) / (6 * E * I * L);
        const moment = F * a * b / L;
        const energy = 0.5 * F * delta;
        const state = {
            F_v: F, F_h: 0, F, L, a, b, E, I,
            delta_v: delta, delta_h: 0, delta,
            theta_A: thetaA, theta_B: thetaB, U_b: energy, M: moment,
            _u: {
                F_v: "lb_f", F_h: "lb_f", F: "lb_f",
                L: "in", a: "in", b: "in", E: "psi", I: "in^4",
                delta_v: "in", delta_h: "in", delta: "in",
                theta_A: "rad", theta_B: "rad", U_b: "in-lb_f", M: "lb_f-in"
            }
        };
        assert.ok(Math.abs(delta - fixture.publishedDeflection) <= 0.00005, fixture.name + " rounded published deflection: expected " +
            fixture.publishedDeflection + ", received " + delta);
        const expected = new Map([
            ["eq_shaft_rdef_span", L],
            ["eq_shaft_rdef_force_res", F],
            ["eq_shaft_rdef_dv", delta],
            ["eq_shaft_rdef_dh", 0],
            ["eq_shaft_rdef_dres", delta],
            ["eq_shaft_rdef_theta_a", thetaA],
            ["eq_shaft_rdef_theta_b", thetaB],
            ["eq_shaft_rdef_energy", energy],
            ["eq_shaft_rdef_moment", moment]
        ]);
        for (const [id, target] of relationTargets) {
            const relation = relations.get(id);
            assert.ok(relation, fixture.name + " missing compiled relation " + id);
            const rhs = relation.baseFormula.split("=")[1]?.trim();
            assert.ok(rhs, fixture.name + " relation must expose one equality " + id);
            const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits || null);
            assert.equal(result.dimensionalAudit?.status, "consistent", fixture.name + " dimensional contract " + id);
            close(result.value, expected.get(id), fixture.name + " compiled " + id);
        }
        assert.ok(thetaA > 0 && thetaB > 0, fixture.name + " checks positive slope magnitudes only; direction is not modeled");
        assert.ok(energy > 0 && moment > 0, fixture.name + " strain energy and peak moment are magnitudes");
    }
});
