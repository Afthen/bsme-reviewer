import test from "node:test";
import assert from "node:assert/strict";
import { createPureAirSystem } from "../src/topics/hvac/air_handling/pure_outside_air/system.js";
import { createMixedAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return/system.js";
import { createBypassAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/system.js";
import { convertUnitValue } from "../src/cas/units/index.js";

test("pure outside-air cooling load preserves its complete mass-flow and enthalpy model", () => {
  const state = createPureAirSystem({ rng: () => 0.5 });
  assert.equal(state.m_o, 4);
  assert.equal(state.q_c, state.m_o * (state.h_o - state.h_s));
});

test("return-air mixing conserves mass, sensible temperature, and enthalpy", () => {
  const state = createMixedAirSystem({ rng: () => 0.5 });
  assert.equal(state.m_m, state.m_o + state.m_r);
  assert.equal(state.y, state.m_o / state.m_m);
  assert.equal(state.t_m, (state.m_o * state.t_o + state.m_r * state.t_r) / state.m_m);
  assert.equal(state.h_m, (state.m_o * state.h_o + state.m_r * state.h_r) / state.m_m);
  assert.equal(state.q_c, state.m_m * (state.h_m - state.h_s));
});

test("bypass and reheat preserve coil-factor and energy balances in SI and US", () => {
  const si = createBypassAirSystem({ sys: "SI", rng: () => 0.5 });
  const us = createBypassAirSystem({ sys: "US", rng: () => 0.5 });
  assert.equal(si.CF, 1 - si.BF);
  assert.equal(si.t_s, si.t_adp + si.BF * (si.t_m - si.t_adp));
  assert.equal(si.h_s, si.h_adp + si.BF * (si.h_m - si.h_adp));
  assert.equal(si.q_c, si.m_m * (si.h_m - si.h_s));
  assert.equal(si.q_rh, si.m_m * si.c_pa * (si.t_rh - si.t_s));
  assert.ok(Math.abs(convertUnitValue(us.h_adp, "Btu/lb_m", "kJ/kg") - si.h_adp) < 1e-9);
  assert.equal(us._u.h_adp, "Btu/lb_m");
});
