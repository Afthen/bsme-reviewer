import test from "node:test";
import assert from "node:assert/strict";
import { createPureAirSystem } from "../src/topics/hvac/air_handling/pure_outside_air/system.js";
import { createMixedAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return/system.js";
import { createBypassAirSystem } from "../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/system.js";
import { convertUnitValue } from "../src/cas/units/index.js";

test("pure outside-air cooling load follows the 100% makeup-air energy balance", () => {
  const state = createPureAirSystem({ sys: "SI", rng: () => 0.5 });
  assert.equal(state.m_o, 4);
  assert.equal(state.q_c, state.m_o * (state.h_o - state.h_s));
  assert.equal(state._u.m_o, "kg/s");
  assert.equal(state._u.q_c, "kW");
});

test("outside-air and return-air mixing conserve mass, sensible temperature, and enthalpy", () => {
  const state = createMixedAirSystem({ sys: "SI", rng: () => 0.5 });
  assert.equal(state.m_m, state.m_o + state.m_r);
  assert.equal(state.y, state.m_o / state.m_m);
  assert.equal(state.t_m, (state.m_o * state.t_o + state.m_r * state.t_r) / state.m_m);
  assert.equal(state.h_m, (state.m_o * state.h_o + state.m_r * state.h_r) / state.m_m);
  assert.equal(state.q_c, state.m_m * (state.h_m - state.h_s));
  assert.equal(state.V_o, state.m_o * state.v_o);
  assert.equal(state.V_m, state.m_m * state.v_m);
});

test("coil bypass and reheat satisfy factor, coil-load, and reheat balances", () => {
  const state = createBypassAirSystem({ sys: "SI", rng: () => 0.5 });
  assert.equal(state.BF, 0.2);
  assert.equal(state.CF, 1 - state.BF);
  assert.equal(state.t_s, state.t_adp + state.BF * (state.t_m - state.t_adp));
  assert.equal(state.h_s, state.h_adp + state.BF * (state.h_m - state.h_adp));
  assert.equal(state.q_c, state.m_m * (state.h_m - state.h_s));
  assert.equal(state.t_rh, state.t_s + 6);
  assert.equal(state.q_rh, state.m_m * state.c_pa * (state.t_rh - state.t_s));
  assert.equal(state.h_rh, state.h_s + state.q_rh / state.m_m);
});

test("all three air-handling systems preserve equivalent SI and US physical states", () => {
  const systems = [
    [createPureAirSystem, ["m_o", "h_o", "h_s", "q_c"]],
    [createMixedAirSystem, ["m_o", "m_r", "m_m", "t_o", "t_r", "t_m", "h_o", "h_r", "h_m", "h_s", "q_c", "V_o", "v_o", "V_m", "v_m"]],
    [createBypassAirSystem, ["m_o", "m_r", "m_m", "t_o", "t_r", "t_m", "t_adp", "t_s", "t_rh", "h_o", "h_r", "h_m", "h_adp", "h_s", "h_rh", "q_c", "q_rh", "BF", "CF", "V_o", "v_o", "V_m", "v_m", "V_s", "v_s", "c_pa"]]
  ];
  for (const [createSystem, keys] of systems) {
    const si = createSystem({ sys: "SI", rng: () => 0.5 });
    const us = createSystem({ sys: "US", rng: () => 0.5 });
    for (const key of keys) {
      const siValue = si[key];
      const usValue = us[key];
      const siUnit = si._u[key];
      const usUnit = us._u[key];
      assert.ok(Number.isFinite(siValue), `SI ${key} must be finite`);
      assert.ok(Number.isFinite(usValue), `US ${key} must be finite`);
      const converted = siUnit === usUnit ? usValue : convertUnitValue(usValue, usUnit, siUnit);
      const tolerance = Math.max(1e-9, Math.abs(siValue) * 1e-9);
      assert.ok(Math.abs(converted - siValue) <= tolerance, `${key}: SI=${siValue} ${siUnit}, US=${usValue} ${usUnit}`);
    }
  }
});

test("bounded air-handling sampling includes both endpoints of supplied random sources", () => {
  assert.equal(createPureAirSystem({ rng: () => -1 }).m_o, 2.5);
  assert.equal(createPureAirSystem({ rng: () => 1 }).m_o, 6);
  assert.equal(createMixedAirSystem({ rng: () => -1 }).m_o, 1.5);
  assert.equal(createMixedAirSystem({ rng: () => 1 }).m_o, 2.5);
  assert.equal(createBypassAirSystem({ rng: () => -1 }).BF, 0.1);
  assert.equal(createBypassAirSystem({ rng: () => 1 }).BF, 0.25);
});
