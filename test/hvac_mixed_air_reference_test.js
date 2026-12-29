import test from "node:test";
import assert from "node:assert/strict";
import { createMixedAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return/system.js";
import { getConstantValue } from "../src/core/physics/constants_registry.js";
import { withSeededRandom } from "./matrix_helpers.js";
test("bounded sensible-mixing approximation stays within independent moist-air closure envelope", () => {
    const c_pa = getConstantValue("c_pa");
    const c_pv = getConstantValue("c_pv");
    const h_fg = getConstantValue("h_fg");
    const combinations = new Set();
    for (let seed = 0; seed < 96; seed++) {
        const state = withSeededRandom(seed, () => createMixedAirSystem({ sys: "SI" }));
        const W_o = (state.h_o - c_pa * state.t_o) / (h_fg + c_pv * state.t_o);
        const W_r = (state.h_r - c_pa * state.t_r) / (h_fg + c_pv * state.t_r);
        const W_m = (state.m_o * W_o + state.m_r * W_r) / state.m_m;
        const t_m_from_full_closure = (state.h_m - W_m * h_fg) / (c_pa + W_m * c_pv);
        const error = Math.abs(state.t_m - t_m_from_full_closure);
        const label = `seed=${seed}, m_o=${state.m_o}, m_r=${state.m_r}`;
        assert.ok(Number.isFinite(t_m_from_full_closure), label + " full moist-air closure must be finite");
        assert.ok(error <= 0.05, label + ": sensible-mixing approximation error " + error + "°C exceeds 0.05°C");
        combinations.add(state.m_o + "/" + state.m_r);
    }
    assert.equal(combinations.size, 9, "the deterministic seed set must cover all nine flow combinations");
});
