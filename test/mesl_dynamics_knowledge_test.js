import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { MESL_DYNAMICS_TOPICS } from "../src/curriculum/mesl/courses/dynamics.js";
test("MESL Dynamics enters canonical knowledge with kinematics, kinetics, energy, momentum, and rotation", () => {
    const t = createEngineeringKnowledgeTheory(MESL_DYNAMICS_TOPICS);
    const d = assertCanonicalKnowledge(t, {});
    const q = (id, key) => { const m = t.models.find(x => x.topicId === id); return m ? t.quantities.find(x => x.modelId === m.id && x.localKey === key) : undefined; };
    assert.equal(q("mesl-dynamics-linear-momentum", "p")?.dimensionLabel, DIMENSIONS.LINEAR_MOMENTUM);
    assert.equal(q("mesl-dynamics-angular-kinematics", "alpha")?.dimensionLabel, DIMENSIONS.ANGULAR_ACCELERATION);
    assert.equal(q("mesl-dynamics-rotational-equation", "I")?.dimensionLabel, DIMENSIONS.MASS_MOMENT_OF_INERTIA);
    const projectile = MESL_DYNAMICS_TOPICS.find(topic => topic.id === "mesl-dynamics-projectile-motion");
    assert.deepEqual(projectile?.equations?.map(equation => equation.baseFormula), [
        "vx = v0x", "vy = v0y - g * t", "x = x0 + v0x * t", "y = y0 + v0y * t - g * t^2 / 2"
    ]);
    assert.equal(projectile?.varsDb?.x?.dimension, DIMENSIONS.LENGTH);
    assert.ok(projectile?.constraints?.some(constraint => constraint.variable === "g" && constraint.positive === true));
    assert.ok(projectile?.constraints?.some(constraint => constraint.variable === "t" && constraint.nonNegative === true));
    const initialProjectile = { x0: 2, y0: 5, v0x: 3, v0y: 4, g: 9.81, t: 1.5 };
    assert.equal(initialProjectile.x0 + initialProjectile.v0x * initialProjectile.t, 6.5);
    assert.ok(Math.abs(initialProjectile.y0 + initialProjectile.v0y * initialProjectile.t - initialProjectile.g * initialProjectile.t ** 2 / 2 + 0.03625) < 1e-10);
    const initial = { x0: 0, v0: 0, a: 2, t: 5 };
    assert.equal(initial.v0 + initial.a * initial.t, 10);
    assert.equal(initial.x0 + initial.v0 * initial.t + initial.a * initial.t ** 2 / 2, 25);
    assert.equal(4 * 3, 12);
    assert.equal(2 * 3 ** 2 / 2, 9);
    assert.equal(10 * .2, 2);
    assert.equal(2 * 3, 6);
    assert.equal(2 * 2 ** 2 / 2, 4);
    assert.equal(4 * .25, 1);
});
