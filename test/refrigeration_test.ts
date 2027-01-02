/**
 * Refrigeration coverage regressions.
 * Each topic is checked against the sample values in briefs/data-1312-refrigeration.md
 * and against its own formulas in SI and US projection.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";
import { convertUnitValue } from "@cas/units/index.js";

const IDS = [
  "refrigeration_cycles_cop",
  "refrigeration_cycles_capacity",
  "refrigeration_cycles_actual",
  "refrigeration_carnot_cop",
  "refrigeration_carnot_limits",
  "refrigeration_carnot_temps",
  "refrigeration_cooling_load_chill",
  "refrigeration_cooling_load_storage",
  "refrigeration_cooling_load_ice",
  "refrigeration_refrigerants_properties",
  "refrigeration_refrigerants_safety",
  "refrigeration_refrigerants_tables",
  "refrigeration_equipment_condensers",
  "refrigeration_equipment_evaporators",
  "refrigeration_equipment_controls"
];

function close(actual, expected, label) {
  const tolerance = Math.max(1, Math.abs(expected)) * 1e-9;
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ": expected " + expected + ", received " + actual);
}

function bothSystems(topic, check) {
  for (const sys of ["SI", "US"]) {
    check(topic.createSystem({ sys }), sys);
  }
}

test("Refrigeration topics register under Refrigeration Engineering", () => {
  for (const id of IDS) {
    const entry = TOPIC_MANIFEST.find(item => item.id === id);
    assert.ok(entry, "missing topic " + id);
    assert.equal(entry.subject, "Powerplant Design");
    assert.equal(entry.category, "Refrigeration Engineering");
    assert.equal(entry.categoryPath[0], "Refrigeration Engineering");
  }
});

test("Vapour compression COP matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cycles_cop");
  bothSystems(topic, (s, sys) => {
    close(s.COP_R, s.Q_L / s.W_in, sys + " COP_R");
    close(s.COP_HP, s.Q_H / s.W_in, sys + " COP_HP");
    close(s.Q_H, s.Q_L + s.W_in, sys + " Q_H");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.Q_L, 35.2, "Q_L");
  close(si.W_in, 8.0, "W_in");
  close(si.COP_R, 4.40, "COP_R sample");
  close(si.Q_H, 43.2, "Q_H sample");
  close(si.COP_HP, 5.40, "COP_HP sample");
  const us = topic.createSystem({ sys: "US" });
  close(convertUnitValue(us.Q_H, "Btu/s", "kW"), 43.2, "US Q_H projection");
});

test("Refrigeration capacity and tonnage match the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cycles_capacity");
  bothSystems(topic, (s, sys) => {
    close(s.Q_L, s.m * (s.h1 - s.h4), sys + " Q_L");
    close(s.TR, s.Q_L / s.Q_ton, sys + " TR");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.Q_L, 35.2, "Q_L sample");
  close(si.TR, 35.2 / 3.517, "TR sample");
  const us = topic.createSystem({ sys: "US" });
  close(convertUnitValue(us.Q_ton, "Btu/s", "kW"), 3.517, "US ton in kW");
});

test("Actual cycle losses match the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cycles_actual");
  bothSystems(topic, (s, sys) => {
    close(s.COP_actual, s.COP_ideal * s.eta_c, sys + " COP_actual");
    close(s.W_actual, s.W_ideal / s.eta_c, sys + " W_actual");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.COP_ideal, 4.8, "COP_ideal sample");
  close(si.eta_c, 0.8, "eta_c sample");
  close(si.COP_actual, 3.84, "COP_actual sample");
  close(si.W_actual, 10.0, "W_actual sample");
});

test("Carnot refrigeration COP matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_carnot_cop");
  bothSystems(topic, (s, sys) => {
    close(s.COP_R, s.T_L / (s.T_H - s.T_L), sys + " COP_R");
    close(s.COP_HP, s.T_H / (s.T_H - s.T_L), sys + " COP_HP");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.T_L, 253, "T_L sample");
  close(si.T_H, 313, "T_H sample");
  close(si.COP_R, 253 / 60, "COP_R sample");
  close(si.COP_HP, 313 / 60, "COP_HP sample");
});

test("Carnot limits match the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_carnot_limits");
  bothSystems(topic, (s, sys) => {
    close(s.COP_max, s.T_L / (s.T_H - s.T_L), sys + " COP_max");
    close(s.W_min, s.Q_L / s.COP_max, sys + " W_min");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.COP_max, 253 / 60, "COP_max sample");
  close(si.Q_L, 100, "Q_L sample");
  close(si.W_min, 100 / (253 / 60), "W_min sample");
});

test("Temperature effect on Carnot COP matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_carnot_temps");
  bothSystems(topic, (s, sys) => {
    close(s.dT, s.T_H - s.T_L, sys + " dT");
    close(s.COP_R, s.T_L / s.dT, sys + " COP_R");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.dT, 60, "dT sample");
  close(si.COP_R, 253 / 60, "COP_R sample");
});

test("Sensible cooling load matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cooling_load_chill");
  bothSystems(topic, (s, sys) => {
    close(s.Q, s.m * s.cp * s.dT, sys + " Q");
    close(s.TR, s.Q / s.Q_ton, sys + " TR");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.m, 2.0, "m sample");
  close(si.cp, 4.186, "cp sample");
  close(si.dT, 20, "dT sample");
  close(si.Q, 167.44, "Q sample");
  close(si.TR, 167.44 / 3.517, "TR sample");
});

test("Cold storage product load matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cooling_load_storage");
  bothSystems(topic, (s, sys) => {
    close(s.Q, (s.m * s.cp * s.dT) / s.t, sys + " Q");
    close(s.TR, s.Q / s.Q_ton, sys + " TR");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.m, 1000, "m sample");
  close(si.cp, 3.5, "cp sample");
  close(si.dT, 30, "dT sample");
  close(si.t, 43200, "t sample");
  close(si.Q, (1000 * 3.5 * 30) / 43200, "Q sample");
});

test("Ice plant capacity matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_cooling_load_ice");
  bothSystems(topic, (s, sys) => {
    close(s.Q, (s.m * s.h_fg) / s.t, sys + " Q");
    close(s.TR, s.Q / s.Q_ton, sys + " TR");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.m, 5000, "m sample");
  close(si.h_fg, 334, "h_fg sample");
  close(si.t, 86400, "t sample");
  close(si.Q, (5000 * 334) / 86400, "Q sample");
  close(si.TR, ((5000 * 334) / 86400) / 3.517, "TR sample");
});

test("Refrigerant properties match the R-134a sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_refrigerants_properties");
  bothSystems(topic, (s, sys) => {
    close(s.h_fg, s.h_g - s.h_f, sys + " h_fg");
    close(s.rho_ratio, s.rho_f / s.rho_g, sys + " rho_ratio");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.h_f, 186.70, "h_f sample");
  close(si.h_g, 392.66, "h_g sample");
  close(si.h_fg, 205.96, "h_fg sample");
  close(si.rho_f, 1327.13, "rho_f sample");
  close(si.rho_g, 10.04, "rho_g sample");
  close(si.rho_ratio, 1327.13 / 10.04, "rho_ratio sample");
});

test("Refrigerant safety group climate impact matches the GWP sample in SI and US", async () => {
  const topic = await loadTopic("refrigeration_refrigerants_safety");
  bothSystems(topic, (s, sys) => {
    close(s.m_CO2e, s.m_ref * s.GWP, sys + " m_CO2e");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.m_ref, 100, "m_ref sample");
  close(si.GWP, 1430, "GWP sample");
  close(si.m_CO2e, 143000, "m_CO2e sample");
});

test("Saturation table lookups match the R-134a sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_refrigerants_tables");
  bothSystems(topic, (s, sys) => {
    close(s.dT, s.T_high - s.T_low, sys + " dT");
    close(s.P_ratio, s.P_high / s.P_low, sys + " P_ratio");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.T_low, 263.15, "T_low sample");
  close(si.T_high, 313.15, "T_high sample");
  close(si.P_low, 200.6, "P_low sample");
  close(si.P_high, 1016.6, "P_high sample");
  close(si.P_ratio, 1016.6 / 200.6, "P_ratio sample");
  const us = topic.createSystem({ sys: "US" });
  close(convertUnitValue(us.P_high, "psi", "kPa"), 1016.6, "US saturation pressure projection");
});

test("Condenser heat rejection and water flow match the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_equipment_condensers");
  bothSystems(topic, (s, sys) => {
    close(s.Q_H, s.Q_L + s.W_in, sys + " Q_H");
    close(s.Q_H, s.m_w * s.cp_w * s.dT_w, sys + " Q_H water balance");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.Q_L, 100, "Q_L sample");
  close(si.W_in, 25, "W_in sample");
  close(si.Q_H, 125, "Q_H sample");
  close(si.m_w, 125 / (4.186 * 5), "m_w sample");
});

test("Evaporator heat absorption and tonnage match the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_equipment_evaporators");
  bothSystems(topic, (s, sys) => {
    close(s.Q_L, s.m_ref * (s.h_out - s.h_in), sys + " Q_L");
    close(s.TR, s.Q_L / s.Q_ton, sys + " TR");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.Q_L, 100, "Q_L sample");
  close(si.TR, 100 / 3.517, "TR sample");
});

test("Expansion valve superheat matches the sample and formula in SI and US", async () => {
  const topic = await loadTopic("refrigeration_equipment_controls");
  bothSystems(topic, (s, sys) => {
    close(s.SH, s.T_out - s.T_sat, sys + " SH");
  });
  const si = topic.createSystem({ sys: "SI" });
  close(si.T_out, 278.15, "T_out sample");
  close(si.T_sat, 268.15, "T_sat sample");
  close(si.SH, 10, "SH sample");
});
