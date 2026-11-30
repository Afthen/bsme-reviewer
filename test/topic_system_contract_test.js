import { test } from "node:test";
import assert from "node:assert/strict";

import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { withSeededRandom } from "./matrix_helpers.js";

// Keep pressure-vessel SI/US equivalence covered alongside the existing system contract.
const TOPIC_IDS = [
  "hvac_air_properties",
  "hvac_pure_outside_air",
  "hvac_mixed_air",
  "hvac_bypass_air",
  "powerplant_design_diesel_cycle",
  "powerplant_design_diesel_engine",
  "powerplant_design_diesel_heat_balance",
  "pv_thin_walled_cylinders",
  "pv_thin_walled_spheres"
];

test("SI-first topic generators project the same ground truth into SI and US", async () => {
  for (const topicId of TOPIC_IDS) {
    const topic = await loadTopic(topicId);
    assert.ok(topic, `Missing topic ${topicId}`);

    const si = withSeededRandom(1847, () => topic.createSystem({ sys: "SI" }));
    const us = withSeededRandom(1847, () => topic.createSystem({ sys: "US" }));

    assert.equal(si.sys, "SI", `${topicId} must identify SI output`);
    assert.equal(us.sys, "US", `${topicId} must identify US output`);

    for (const [key, meta] of Object.entries(topic.varsDb)) {
      if (meta.isAbstract || typeof si[key] !== "number" || typeof us[key] !== "number") continue;

      const siUnit = si._u?.[key] || meta.unit;
      const usUnit = us._u?.[key] || meta.unit;
      assert.ok(siUnit && usUnit, `${topicId}.${key} must expose both system units`);

      const usConvertedToSi = usUnit === siUnit
        ? us[key]
        : convertUnitValue(us[key], usUnit, siUnit, meta.dimension);
      const tolerance = Math.max(1e-9, Math.abs(si[key]) * 1e-9);
      assert.ok(
        Math.abs(usConvertedToSi - si[key]) <= tolerance,
        `${topicId}.${key} differs across systems: SI=${si[key]} ${siUnit}, US=${us[key]} ${usUnit}`
      );
    }
  }
});


test("ASME shells and heads normalize US inputs to SI before projection", async () => {
  const topic = await loadTopic("pv_asme_shells_and_heads");
  assert.ok(topic, "Missing ASME shells and heads topic");
  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });

  for (const [key, meta] of Object.entries(topic.varsDb)) {
    assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
    assert.ok(us._u[key], `Missing US unit for ${key}`);
  }

  const expectedUSUnits = {
    P_des: "psi", S_allow: "psi", D_i: "in", r_i: "in", c_a: "in",
    t_nom: "in", t_cyl_h: "in", t_cyl_L: "in", t_hemi: "in",
    t_ellip: "in", t_tori: "in", L_c: "in", t_cone: "in",
    alpha: "°", t_flat: "in", d_c: "in"
  };
  for (const [key, unit] of Object.entries(expectedUSUnits)) {
    assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
  }

  const close = (actual, expected, label) => {
    const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
  };
  const p = convertUnitValue(us.P_des, "psi", "MPa");
  const allowable = convertUnitValue(us.S_allow, "psi", "MPa");
  const ri = convertUnitValue(us.r_i, "in", "mm");
  const di = convertUnitValue(us.D_i, "in", "mm");
  const se = allowable * us.E_w;

  close(p, convertUnitValue(300, "psi", "MPa"), "US design pressure input");
  close(di, convertUnitValue(48, "in", "mm"), "US vessel diameter input");
  close(convertUnitValue(us.t_cyl_h, "in", "mm"), (p * ri) / (se - 0.6 * p), "US hoop thickness projection");
});

test("thick-walled cylinder scenario inputs normalize to SI before Lamé calculations", async () => {
  const topic = await loadTopic("pv_thick_walled_cylinders");
  assert.ok(topic, "Missing thick-walled cylinders topic");
  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });

  for (const [key, meta] of Object.entries(topic.varsDb)) {
    assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
    assert.ok(us._u[key], `Missing US unit for ${key}`);
  }

  const expectedUSUnits = {
    D_i: "in", D_o: "in", r_i: "in", r_o: "in", t: "in",
    p_i: "psi", sigma_t_i: "psi", sigma_t_o: "psi",
    sigma_r_i: "psi", sigma_L: "psi", tau_max_i: "psi",
    E: "ksi", u_o: "in", delta_D_o: "in",
    S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
  };
  for (const [key, unit] of Object.entries(expectedUSUnits)) {
    assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
  }

  const close = (actual, expected, label) => {
    const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
  };
  const ri = convertUnitValue(us.r_i, "in", "mm");
  const ro = convertUnitValue(us.r_o, "in", "mm");
  const pressure = convertUnitValue(us.p_i, "psi", "MPa");
  const expectedInnerHoop = (pressure * (ro ** 2 + ri ** 2)) / (ro ** 2 - ri ** 2);

  close(ri, convertUnitValue(4, "in", "mm"), "US inner radius input");
  close(pressure, convertUnitValue(10000, "psi", "MPa"), "US internal pressure input");
  close(convertUnitValue(us.sigma_t_i, "psi", "MPa"), expectedInnerHoop, "US inner hoop stress projection");
});
