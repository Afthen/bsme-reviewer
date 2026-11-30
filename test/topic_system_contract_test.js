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


test("ASME shafting scenario inputs normalize to SI and project with consistent US units", async () => {
  const topic = await loadTopic("shafting_asme_design");
  assert.ok(topic, "Missing ASME shafting topic");

  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });

  assert.equal(si.sys, "SI");
  assert.equal(us.sys, "US");

  for (const [key, meta] of Object.entries(topic.varsDb)) {
    assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
    assert.ok(us._u[key], `Missing US unit for ${key}`);
  }

  const expectedUSUnits = {
    P: "hp", T: "lb_f-in", M_h: "lb_f-in", M_v: "lb_f-in", M: "lb_f-in",
    S_y: "psi", S_ut: "psi", S_sy_lim: "psi", S_s0: "psi", S_s: "psi",
    M_f: "lb_f-in", T_f: "lb_f-in", T_e: "lb_f-in", M_e: "lb_f-in",
    Z_p: "in^3", d: "in", d_o: "in", d_i: "in",
    tau_nom: "psi", sigma_nom: "psi"
  };
  for (const [key, unit] of Object.entries(expectedUSUnits)) {
    assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
  }

  const close = (actual, expected, label) => {
    const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
  };

  close(convertUnitValue(us.S_ut, "psi", "MPa"), convertUnitValue(91000, "psi", "MPa"), "US ultimate strength input");
  close(convertUnitValue(us.S_y, "psi", "MPa"), convertUnitValue(77000, "psi", "MPa"), "US yield strength input");
  close(convertUnitValue(us.T, "lb_f-in", "N-m"), convertUnitValue(6500, "lb_f-in", "N-m"), "US torque input");

  const z_p_mm3 = convertUnitValue(us.Z_p, "in^3", "mm^3");
  const t_e_nm = convertUnitValue(us.T_e, "lb_f-in", "N-m");
  const s_s_mpa = convertUnitValue(us.S_s, "psi", "MPa");
  close(z_p_mm3, convertUnitValue(t_e_nm / s_s_mpa, "N-m/MPa", "mm^3"), "US projected polar section modulus");

  const tau_psi = convertUnitValue(us.T, "lb_f-in", "N-m");
  const tau_expected = convertUnitValue(tau_psi, "N-m", "N-mm") / z_p_mm3;
  close(convertUnitValue(us.tau_nom, "psi", "MPa"), tau_expected, "US projected nominal shear stress");
});
