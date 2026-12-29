import test from "node:test";
import assert from "node:assert/strict";
import { createBevelGearSystem } from "../src/topics/machine_design/bevel_gears/system.js";
import { createGroundTruthHelicalSystem } from "../src/topics/machine_design/helical_gears/system.js";
import { createGroundTruthSystem } from "../src/topics/machine_design/spur_gears/system.js";
const fixedRng = () => 0.37;
const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `expected ${actual} to match independent value ${expected}`);
test("bevel, helical and spur system generation is reproducible for a fixed RNG stream", () => {
    for (const create of [createBevelGearSystem, createGroundTruthHelicalSystem, createGroundTruthSystem]) {
        assert.deepEqual(create({ sys: "SI", rng: fixedRng }), create({ sys: "SI", rng: fixedRng }));
        assert.deepEqual(create({ sys: "US", rng: fixedRng }), create({ sys: "US", rng: fixedRng }));
    }
});
test("bevel gear SI state independently satisfies pitch-cone and tooth-load equations", () => {
    const s = createBevelGearSystem({ sys: "SI", rng: fixedRng });
    close(s.D_P1, s.m * s.T_1);
    close(s.D_P2, s.m * s.T_2);
    close(s.VR, s.T_2 / s.T_1);
    close(s.delta1 + s.delta2, 90);
    const delta = s.delta1 * Math.PI / 180;
    const phi = s.phi * Math.PI / 180;
    close(s.W_r, s.W_t * Math.tan(phi) * Math.cos(delta));
    close(s.W_a, s.W_t * Math.tan(phi) * Math.sin(delta));
});
test("helical gear SI state independently satisfies formative teeth, Lewis strength and wear equations", () => {
    const s = createGroundTruthHelicalSystem({ sys: "SI", rng: fixedRng });
    const psi = s.psi * Math.PI / 180;
    close(s.T_v, s.T_1 / Math.cos(psi) ** 3);
    close(s.D_P1, s.T_1 * s.m);
    close(s.F_s, (s.s * s.b * s.m_n * s.Y) / s.k_f);
    close(s.F_w, (s.D_P1 * s.b * s.Q * s.K_w) / Math.cos(psi) ** 2);
});
test("spur gear SI state independently satisfies pitch, Lewis strength and safety equations", () => {
    const s = createGroundTruthSystem({ sys: "SI", rng: fixedRng });
    close(s.D_P1, s.T_1 * s.m);
    close(s.D_P2, s.T_2 * s.m);
    close(s.F_s, (s.S_n * s.b * s.m * s.Y) / s.k_f);
    close(s.N_sf, s.F_s / s.F_D);
    close(s.F_w, s.D_P1 * s.b * s.Q * s.K_w);
});
test("gear generators reject out-of-domain random streams instead of emitting partial systems", () => {
    for (const create of [createBevelGearSystem, createGroundTruthHelicalSystem, createGroundTruthSystem]) {
        assert.throws(() => create({ sys: "SI", rng: () => 1 }), /RNG must return/);
    }
});
