/**
 * Powerplant Design topic regressions: dimensions, generated state, conservation,
 * equipment control-volume boundaries, and recursive taxonomy.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { auditEquationEntity } from "../src/cas/units/dimensional_analysis.js";
import { getUnitAtomBag, convertUnitValue } from "../src/cas/units/index.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { PLANT_ECONOMICS_RELATIONS } from "../src/topics/powerplant_design/common/plant_economics_relations.js";

const IDS = [
  "powerplant_design_combustion",
  "powerplant_design_variable_loads",
  "powerplant_design_boiler",
  "powerplant_design_brayton_ideal",
  "powerplant_design_chimney",
  "powerplant_design_actual_brayton",
  "powerplant_design_open_feedwater_heater",
  "powerplant_design_closed_feedwater_heater",
  "powerplant_design_energy_balance",
  "powerplant_design_solar_photovoltaic",
  "powerplant_design_wind_powerplant"
];

test("Powerplant Design expands into physical leaves, not a PPD Finals umbrella topic", () => {
  for (const id of IDS) assert.ok(TOPIC_MANIFEST.some(entry => entry.id === id), id);
  assert.equal(TOPIC_MANIFEST.some(entry => /ppd.?finals/i.test(entry.id)), false);
  assert.deepEqual(
    TOPIC_MANIFEST.find(entry => entry.id === "powerplant_design_open_feedwater_heater").categoryPath,
    ["Steam Power Plants", "Feedwater Heaters"]
  );
  assert.deepEqual(
    TOPIC_MANIFEST.find(entry => entry.id === "powerplant_design_closed_feedwater_heater").categoryPath,
    ["Steam Power Plants", "Feedwater Heaters"]
  );
});

test("Variable Loads reuses each canonical common plant-economics equation exactly once", async () => {
  const topic = await loadTopic("powerplant_design_variable_loads");
  for (const shared of PLANT_ECONOMICS_RELATIONS) {
    const matches = topic.equations.filter(equation => equation.id === shared.id);
    assert.equal(matches.length, 1, "shared economics relation " + shared.id + " must appear exactly once");
    assert.equal(matches[0].baseFormula, shared.baseFormula, "formula identity for " + shared.id);
    assert.equal(matches[0].masteryId, shared.masteryId, "mastery identity for " + shared.id);
  }
});

test("Molar-flow SI/US conversion preserves molar-flow ratios", () => {
  const converted = convertUnitValue(1, "kmol/s", "lbmol/s", DIMENSIONS.MOLAR_FLOW);
  assert.ok(Math.abs(converted - 2.2046226218487757) < 1e-10, "kmol/s to lbmol/s scale");
  const roundTrip = convertUnitValue(converted, "lbmol/s", "kmol/s", DIMENSIONS.MOLAR_FLOW);
  assert.ok(Math.abs(roundTrip - 1) < 1e-10, "molar-flow round trip");
});

test("The unit model distinguishes molar amount, molar flow, molar mass, and specific heat", () => {
  const mol = getUnitAtomBag("kmol");
  const lbmol = getUnitAtomBag("lbmol");
  const molarFlow = getUnitAtomBag("kmol/s");
  const molarMass = getUnitAtomBag("kg/kmol");
  const usMolarMass = getUnitAtomBag("lb_m/lbmol");
  assert.equal(mol.isUnknown, false);
  assert.equal(lbmol.isUnknown, false);
  assert.equal(molarFlow.isUnknown, false);
  assert.equal(molarMass.isUnknown, false);
  assert.equal(usMolarMass.isUnknown, false);
  assert.equal(mol.dimMap.N, 1);
  assert.equal(molarFlow.dimMap.N, 1);
  assert.equal(molarFlow.dimMap.T, -1);
  assert.equal(molarMass.dimMap.M, 1);
  assert.equal(molarMass.dimMap.N, -1);
  for (const unit of [
    "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)", "J/(kg*ΔK)",
    "ft^2/(s^2*Δ°R)", "Btu/(h*ft^2)", "slug/ft^3", "slug/s", "boiler_hp"
  ]) {
    assert.equal(getUnitAtomBag(unit).isUnknown, false, unit);
  }
});

test("Every new leaf generates complete SI and US ground truth with registered answer units", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, id);
    for (const sys of ["SI", "US"]) {
      const state = topic.createSystem({ sys });
      assert.equal(state.sys, sys, id + " / " + sys);
      for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.ok(Number.isFinite(state[key]), id + " / " + sys + " missing finite " + key);
        assert.ok(state._u[key], id + " / " + sys + " missing unit " + key);
        assert.ok(state._names[key], id + " / " + sys + " missing display name " + key);
        assert.equal(
          getUnitAtomBag(state._u[key], meta.dimension).isUnknown,
          false,
          id + " / " + sys + " unregistered unit for " + key + ": " + state._u[key]
        );
      }
    }
    for (const equation of topic.solverRelations) {
      const audit = auditEquationEntity(equation, topic.varsDb).base;
      assert.notEqual(
        audit.status,
        "mismatch",
        id + " / " + equation.id + " dimensional mismatch: " + JSON.stringify(audit)
      );
    }
  }
});

test("Combustion keeps elemental composition as source data and solves oxygen flow through its demand factor", async () => {
  const topic = await loadTopic("powerplant_design_combustion");
  const definition = topic.equations.find(equation => equation.id === "eq_combustion_oxygen_demand_factor");
  assert.ok(definition);
  assert.equal(definition.solverCapable, false);
  const state = topic.createSystem({ sys: "SI" });
  assert.equal(state.O2_demand_factor, state.x_C + state.x_H/4 - state.x_O/2 + state.x_S);
  assert.equal(state.n_O2_st, state.n_fuel * state.O2_demand_factor);
});

test("Combustion ground truth closes C/H/O/S balances and dry-product mole fractions in SI and US", async () => {
  const topic = await loadTopic("powerplant_design_combustion");
  const s = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });
  const stoichCoefficient = s.n_O2_st / s.n_fuel;
  assert.ok(Math.abs(us.n_O2_st / us.n_fuel - stoichCoefficient) < 1e-10,
    "US molar-flow conversion must preserve the stoichiometric oxygen ratio");
  assert.ok(Math.abs(us.m_f - us.n_fuel * us.M_fuel) < 1e-10);
  assert.ok(Math.abs(s.n_fuel*s.x_C-s.n_CO2)<1e-12);
  assert.ok(Math.abs(s.n_fuel*s.x_H-2*s.n_H2O)<1e-12);
  assert.ok(Math.abs(s.n_fuel*s.x_S-s.n_SO2)<1e-12);
  const oxygenIn=2*s.n_O2_act+s.n_fuel*s.x_O;
  const oxygenOut=2*s.n_CO2+s.n_H2O+2*s.n_SO2+2*s.n_O2_ex;
  assert.ok(Math.abs(oxygenIn-oxygenOut)<1e-12);
  assert.ok(Math.abs(s.y_CO2_dry+s.y_O2_dry+s.y_N2_dry+s.y_SO2_dry-1)<1e-12);
  assert.ok(Math.abs(s.m_f-s.n_fuel*s.M_fuel)<1e-12);
  assert.ok(Math.abs(s.m_air/s.m_f-s.AFR)<1e-12);
  assert.ok(s.lambda>1 && s.AFR>0);
  assert.ok(Math.abs(s.n_N2_st-s.r_N2_O2*s.n_O2_st)<1e-12);
  assert.ok(Math.abs(s.m_air_st/s.m_f-s.AFR_st)<1e-12);
  assert.ok(Math.abs(s.AFR/s.AFR_st-s.lambda)<1e-10);
  assert.ok(Math.abs(s.excess_air_ratio-(s.lambda-1))<1e-12);
  assert.ok(Math.abs(s.y_CO2_wet+s.y_H2O_wet+s.y_O2_wet+s.y_N2_wet+s.y_SO2_wet-1)<1e-12);
  assert.equal(us._u.n_wet,"lbmol/s");
  assert.equal(us._u.n_N2_st,"lbmol/s");
  assert.equal(us._u.m_air_st,"lb_m/s");
});

test("Load curves instantiate arbitrary interval counts and reconcile operating plus downtime", async () => {
  const topic = await loadTopic("powerplant_design_variable_loads");
  assert.equal(typeof topic.countRange, "function");
  assert.throws(() => topic.instantiate(3, 1), RangeError);
  const groupCounts = [2, 3, 7, 12];
  for (let index = 0; index < [2, 4, 9, 16].length; index++) {
    const count = [2, 4, 9, 16][index];
    const groupCount = groupCounts[index];
    const instance = topic.instantiate(count, groupCount);
    assert.equal(instance.intervalCount, count);
    assert.equal(instance.groupCount, groupCount);
    assert.equal(Object.keys(instance.varsDb).filter(key => /^P_\d+$/.test(key)).length, count);
    assert.equal(Object.keys(instance.varsDb).filter(key => key.startsWith("P_individual_max_")).length, groupCount);
    assert.equal(instance.equations.filter(equation => equation.id.startsWith("eq_load_interval_energy__")).length, count);
    assert.ok(instance.equations.some(equation => equation.id === "eq_load_calendar_hours"));
    const groupSumEquation = instance.equations.find(equation => equation.id === "eq_load_individual_peak_sum");
    assert.ok(groupSumEquation);
    assert.ok(groupSumEquation.baseFormula.includes("P_individual_max_" + groupCount));
    for (const sys of ["SI", "US"]) {
      const s = instance.createSystem({ sys });
      let expectedEnergy = 0;
      let expectedTime = 0;
      let expectedPeak = 0;
      let expectedGroupPeakSum = 0;
      for (let i = 1; i <= count; i++) {
        const p = "P_" + i, t = "t_" + i, e = "E_" + i;
        assert.ok(Number.isFinite(s[p]) && s[p] > 0);
        assert.ok(Number.isFinite(s[t]) && s[t] > 0);
        assert.ok(Number.isFinite(s[e]) && e in s);
        assert.ok(Math.abs(s[e] - s[p] * s[t]) <= Math.abs(s[e]) * 1e-10);
        expectedEnergy += s[e];
        expectedTime += s[t];
        expectedPeak = Math.max(expectedPeak, s[p]);
      }
      for (let i = 1; i <= groupCount; i++) {
        const key = "P_individual_max_" + i;
        assert.ok(Number.isFinite(s[key]) && s[key] > 0);
        expectedGroupPeakSum += s[key];
      }
      assert.ok(Math.abs(s.E_total - expectedEnergy) <= Math.abs(s.E_total) * 1e-10);
      assert.equal(s.Hours_Op, expectedTime);
      assert.ok(s.Hours_Down > 0);
      assert.equal(s.Hours_Period, s.Hours_Op + s.Hours_Down);
      assert.ok(Math.abs(s.Avg_Load - expectedEnergy / s.Hours_Period) <= Math.abs(s.Avg_Load) * 1e-10);
      assert.equal(s.Max_Load, expectedPeak);
      assert.ok(Math.abs(s.Sum_Max_Loads - expectedGroupPeakSum) <= Math.abs(s.Sum_Max_Loads) * 1e-10);
      assert.equal(s.P_total_max, s.Max_Load);
      assert.ok(s.Rated_Cap >= s.Max_Load);
      assert.ok(s.P_connected >= s.Max_Load);
      assert.ok(s.Sum_Max_Loads >= s.P_total_max);
      assert.ok(s.DF >= 1);
    }
  }
});
test("Load-curve equations explicitly reconcile calendar time and render summation ellipses", async () => {
  const topic=await loadTopic("powerplant_design_variable_loads");
  const calendar=topic.equations.find(equation=>equation.id==="eq_load_calendar_hours");
  const total=topic.equations.find(equation=>equation.id==="eq_load_total_energy");
  const groupSum=topic.equations.find(equation=>equation.id==="eq_load_individual_peak_sum");
  assert.ok(calendar);
  assert.equal(calendar.baseFormula,"Hours_Period = Hours_Op + Hours_Down");
  assert.equal(calendar.canonicalTex,"t_{period}=t_{op}+t_{down}");
  assert.ok(total);
  assert.equal(total.canonicalTex,"E_{total}=E_1+E_2+\\dots+E_n");
  assert.ok(groupSum);
  assert.equal(groupSum.canonicalTex,"P_{sum,max}=\\sum_{i=1}^{n}P_{max,i}");
  assert.ok(groupSum.baseFormula.includes("P_individual_max_3"));
});

test("Load, capacity, use, demand, diversity, and reserve factors reconcile", async () => {
  const s=(await loadTopic("powerplant_design_variable_loads")).createSystem({sys:"SI"});
  assert.equal(s.E_total,s.E_1+s.E_2+s.E_3);
  assert.equal(s.Hours_Op,s.t_1+s.t_2+s.t_3);
  assert.equal(s.Hours_Period,s.Hours_Op+s.Hours_Down);
  assert.equal(s.Avg_Load,s.E_total/s.Hours_Period);
  assert.equal(s.Max_Load,Math.max(s.P_1,s.P_2,s.P_3));
  assert.equal(s.Reserve_Cap,s.Rated_Cap-s.Max_Load);
  assert.equal(s.Reserve_Factor,s.Rated_Cap/s.Max_Load);
  assert.equal(s.Reserve_Margin,s.Reserve_Cap/s.Max_Load);
  assert.equal(s.Use_Factor,s.E_total/(s.Rated_Cap*s.Hours_Op));
  assert.equal(s.LF,s.Avg_Load/s.Max_Load);
  assert.equal(s.CF,s.Avg_Load/s.Rated_Cap);
  assert.equal(s.Demand_Factor,s.Max_Load/s.P_connected);
  assert.equal(s.DF,s.Sum_Max_Loads/s.P_total_max);
  assert.ok(s.LF>0 && s.LF<1);
  assert.ok(s.CF>0 && s.CF<s.LF);
  assert.ok(s.Use_Factor>=s.CF && s.Use_Factor<=1);
  assert.ok(s.Demand_Factor>0 && s.Demand_Factor<=1);
  assert.ok(s.DF>=1);
  assert.ok(s.Reserve_Cap>0);
});

test("Boiler steam-duty, equivalent evaporation, and fuel efficiency reconcile", async () => {
  const topic=await loadTopic("powerplant_design_boiler");
  const bhpEquation=topic.equations.find(equation=>equation.id==="eq_boiler_horsepower");
  assert.ok(bhpEquation);
  assert.equal(bhpEquation.baseFormula,"BHP_boiler = Q_flow / 9.810555444444445");
  const s=topic.createSystem({sys:"SI"});
  assert.ok(Math.abs(s.Q_flow-s.m_flow*(s.h_out-s.h_in))<1e-9);
  assert.ok(Math.abs(s.FEE-(s.h_out-s.h_in)/s.h_fg_ref)<1e-12);
  assert.ok(Math.abs(s.E_eq-s.m_flow*s.FEE)<1e-12);
  assert.ok(Math.abs(s.eta_B-s.Q_flow/s.Q_f)<1e-12);
  assert.ok(s.E_eq>0 && s.eta_B>0 && s.eta_B<1);
  assert.ok(s.BHP_boiler>0);
  assert.ok(Math.abs(s.BHP_boiler-s.Q_flow/9.810555444444445)<1e-12);
  const us=(await loadTopic("powerplant_design_boiler")).createSystem({sys:"US"});
  assert.ok(Math.abs(us.BHP_boiler-s.BHP_boiler)<1e-10);
  assert.ok(Math.abs(convertUnitValue(1,"boiler_hp","kW",DIMENSIONS.POWER)-9.810555444444445)<1e-10);
  assert.ok(Math.abs(convertUnitValue(1,"boiler_hp","hp",DIMENSIONS.POWER)-9.810555444444445/0.7456998715822702)<1e-9);
});

test("Ideal and actual Brayton cycles have valid states, work, and first-law closure", async () => {
  for(const id of ["powerplant_design_brayton_ideal","powerplant_design_actual_brayton"]) {
    const s=(await loadTopic(id)).createSystem({sys:"SI"});
    assert.ok(s.P_2>s.P_1);
    assert.ok(s.P_3<=s.P_2);
    assert.ok(s.T_2s>s.T_1 || s.T_2>s.T_1);
    assert.ok(s.w_t>s.w_c);
    assert.ok(s.w_net>0);
    assert.ok(s.eta_th>0 && s.eta_th<1);
    assert.ok(Math.abs(s.q_in-s.q_out-s.w_net)<1e-8);
    assert.ok(s.P_net>0);
  }
  const actual=(await loadTopic("powerplant_design_actual_brayton")).createSystem({sys:"SI"});
  assert.ok(actual.T_2a>actual.T_2s);
  assert.ok(actual.T_4a>actual.T_4s);
  assert.ok(actual.P_3<actual.P_2);
});

test("Chimney available draft is buoyancy draft less modeled flow losses", async () => {
  const s=(await loadTopic("powerplant_design_chimney")).createSystem({sys:"SI"});
  assert.ok(s.rho_air>s.rho_gas);
  assert.ok(Math.abs(s.P_draft-s.g*s.h_chimney*(s.rho_air-s.rho_gas))<1e-9);
  assert.ok(s.P_loss>0 && s.P_draft>s.P_loss);
  assert.ok(Math.abs(s.P_available-(s.P_draft-s.P_loss))<1e-9);
});

test("Open and closed feedwater heaters preserve distinct control-volume balances", async () => {
  const open=(await loadTopic("powerplant_design_open_feedwater_heater")).createSystem({sys:"SI"});
  assert.ok(Math.abs(open.m_out-open.m_fw-open.m_bleed)<1e-12);
  assert.ok(Math.abs(open.m_fw*open.h_fw_in+open.m_bleed*open.h_bleed-open.m_out*open.h_out)<1e-9);
  assert.ok(open.y>0 && open.y<1);

  const closed=(await loadTopic("powerplant_design_closed_feedwater_heater")).createSystem({sys:"SI"});
  assert.ok(Math.abs(closed.Q_flow-closed.m_flow*(closed.h_out-closed.h_in))<1e-9);
  assert.ok(Math.abs(closed.Q_flow-closed.m_bleed*(closed.h_bleed-closed.h_drain))<1e-9);
  assert.ok(Math.abs(closed.m_drain-closed.m_bleed)<1e-12);
  assert.ok(closed.extraction_ratio>0 && closed.extraction_ratio<1);
});

test("Whole-plant energy balance independently generates positive exits and closes in SI and US", async () => {
  const topic=await loadTopic("powerplant_design_energy_balance");
  for (const sys of ["SI","US"]) {
    for (let sample=0; sample<12; sample++) {
      const s=topic.createSystem({sys});
      const accounted=s.P_gross+s.Q_cond+s.Q_stack+s.Q_other;
      assert.ok(Math.abs(s.Q_f-accounted)<=Math.abs(s.Q_f)*1e-10);
      assert.ok(s.P_gross>0 && s.Q_cond>0 && s.Q_stack>0 && s.Q_other>0);
      assert.ok(s.P_aux>0 && s.P_aux<s.P_gross);
      assert.ok(Math.abs(s.P_net-(s.P_gross-s.P_aux))<=Math.abs(s.P_gross)*1e-12);
      assert.ok(Math.abs(s.eta_gross-s.P_gross/s.Q_f)<1e-12);
      assert.ok(Math.abs(s.eta_net-s.P_net/s.Q_f)<1e-12);
      assert.ok(s.eta_net<s.eta_gross && s.eta_gross>0 && s.eta_gross<1);
    }
  }
});

test("PV and wind outputs respect their physical conversion bounds", async () => {
  const solar=(await loadTopic("powerplant_design_solar_photovoltaic")).createSystem({sys:"SI"});
  assert.ok(solar.P_dc>solar.P_ac && solar.P_ac>0);
  assert.ok(Math.abs(solar.P_dc-solar.G_solar*solar.A_array*solar.eta_module)<1e-12);
  assert.ok(Math.abs(solar.E_gen-solar.P_ac*solar.t_sun)<1e-12);

  const wind=(await loadTopic("powerplant_design_wind_powerplant")).createSystem({sys:"SI"});
  assert.ok(wind.P_wind>wind.P_shaft && wind.P_shaft>wind.P_e);
  assert.ok(wind.C_p<=16/27);
  assert.ok(wind.CF>0 && wind.CF<1);
  assert.ok(Math.abs(wind.P_wind-0.5*wind.rho_air*wind.A_rotor*wind.V_wind**3)<1e-8);
});
