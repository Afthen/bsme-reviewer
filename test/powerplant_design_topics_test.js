/**
 * Powerplant Design topic regressions: dimensions, generated state, conservation,
 * equipment control-volume boundaries, and recursive taxonomy.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { auditEquationEntity } from "../src/cas/units/dimensional_analysis.js";
import { getUnitAtomBag, convertUnitValue, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { PLANT_ECONOMICS_RELATIONS } from "../src/topics/powerplant_design/common/plant_economics_relations.js";
import { integrateUniform, QUADRATURE_RULES, commonQuadratureIntervalMultiple } from "../src/core/physics/numerical_quadrature.js";
import { BOARD_DEMAND_HIERARCHY } from "./fixtures/powerplant_board_demand_hierarchy.js";
import { flattenDemandHierarchy } from "../src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { createDemandHierarchySystem } from "../src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/system.js";
import { createDemandHierarchyRelations } from "../src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/relations.js";
import { createDemandHierarchyVarsDb } from "../src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/schema.js";
import { closeEnergyRateBalance } from "../src/topics/powerplant_design/common/energy_rate_balance.js";
import { buildProblemStatementDocument } from "../src/core/problem/problem_statement.js";
import { snapProblemGivens } from "../src/core/problem/problem_gen.js";
import { createDieselCycleSystem } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/system.js";
import { createDieselEngineSystem } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_engine/system.js";
import { createDieselHeatBalanceSystem } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/system.js";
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
    "powerplant_design_flat_plate_solar_collector",
    "powerplant_design_wind_powerplant",
    "powerplant_design_rankine_cycle"
];
function createIrregularLoadSamples(intervalCount, peakLoad = 12000) {
    const shape = Array.from({ length: intervalCount + 1 }, (_, index) => {
        const x = index / intervalCount;
        return 1.2 + 0.2 * Math.cos(2 * Math.PI * x) +
            0.1 * Math.cos(4 * Math.PI * x) + 0.5 * x ** 6;
    });
    const peak = shape.reduce((maximum, value) => Math.max(maximum, value), 0);
    return shape.map(value => peakLoad * value / peak);
}
test("Powerplant Design expands into physical leaves, not a PPD Finals umbrella topic", () => {
    for (const id of IDS)
        assert.ok(TOPIC_MANIFEST.some(entry => entry.id === id), id);
    assert.equal(TOPIC_MANIFEST.some(entry => /ppd.?finals/i.test(entry.id)), false);
    assert.deepEqual(TOPIC_MANIFEST.find(entry => entry.id === "powerplant_design_open_feedwater_heater").categoryPath, ["Steam Power Plants", "Feedwater Heaters"]);
    assert.deepEqual(TOPIC_MANIFEST.find(entry => entry.id === "powerplant_design_closed_feedwater_heater").categoryPath, ["Steam Power Plants", "Feedwater Heaters"]);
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
        "ft^2/(s^2*Δ°R)", "ft*lb_f/(lb_m*Δ°R)", "Btu/(h*ft^2)", "W/(m^2*K^4)",
        "Btu/(h*ft^2*°R^4)", "slug/ft^3", "slug/s", "lb_m/ft^3", "lb_m/s",
        "m^3/s^3", "ft^3/s^3", "boiler_hp"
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
                assert.equal(getUnitAtomBag(state._u[key], meta.dimension).isUnknown, false, id + " / " + sys + " unregistered unit for " + key + ": " + state._u[key]);
            }
        }
        for (const equation of topic.solverRelations) {
            const audit = auditEquationEntity(equation, topic.varsDb).base;
            assert.notEqual(audit.status, "mismatch", id + " / " + equation.id + " dimensional mismatch: " + JSON.stringify(audit));
        }
    }
});
test("Combustion keeps elemental composition as source data and solves oxygen flow through its demand factor", async () => {
    const topic = await loadTopic("powerplant_design_combustion");
    const definition = topic.equations.find(equation => equation.id === "eq_combustion_oxygen_demand_factor");
    assert.ok(definition);
    assert.equal(definition.solverCapable, false);
    const state = topic.createSystem({ sys: "SI" });
    assert.equal(state.O2_demand_factor, state.x_C + state.x_H / 4 - state.x_O / 2 + state.x_S);
    assert.equal(state.n_O2_st, state.n_fuel * state.O2_demand_factor);
});
test("Combustion conservation-coupled givens are excluded from independent neatification", async () => {
    const topic = await loadTopic("powerplant_design_combustion");
    const state = topic.createSystem({ sys: "SI" });
    const numericKeys = Object.keys(topic.varsDb).filter(key => Number.isFinite(state[key]));
    const snapped = snapProblemGivens(state, numericKeys, topic.varsDb, topic, [], null);
    for (const key of numericKeys)
        assert.equal(snapped[key], state[key], key + " must preserve the canonical combustion balance");
    assert.ok(Object.values(topic.varsDb).every(meta => meta.snap === false));
});
test("Combustion ground truth closes C/H/O/S balances and dry-product mole fractions in SI and US", async () => {
    const topic = await loadTopic("powerplant_design_combustion");
    const s = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    const stoichCoefficient = s.n_O2_st / s.n_fuel;
    assert.ok(Math.abs(us.n_O2_st / us.n_fuel - stoichCoefficient) < 1e-10, "US molar-flow conversion must preserve the stoichiometric oxygen ratio");
    assert.ok(Math.abs(us.m_f - us.n_fuel * us.M_fuel) < 1e-10);
    assert.ok(Math.abs(s.n_fuel * s.x_C - s.n_CO2) < 1e-12);
    assert.ok(Math.abs(s.n_fuel * s.x_H - 2 * s.n_H2O) < 1e-12);
    assert.ok(Math.abs(s.n_fuel * s.x_S - s.n_SO2) < 1e-12);
    const oxygenIn = 2 * s.n_O2_act + s.n_fuel * s.x_O;
    const oxygenOut = 2 * s.n_CO2 + s.n_H2O + 2 * s.n_SO2 + 2 * s.n_O2_ex;
    assert.ok(Math.abs(oxygenIn - oxygenOut) < 1e-12);
    assert.ok(Math.abs(s.y_CO2_dry + s.y_O2_dry + s.y_N2_dry + s.y_SO2_dry - 1) < 1e-12);
    assert.ok(Math.abs(s.m_f - s.n_fuel * s.M_fuel) < 1e-12);
    assert.ok(Math.abs(s.m_air / s.m_f - s.AFR) < 1e-12);
    assert.ok(s.lambda > 1 && s.AFR > 0);
    assert.ok(Math.abs(s.n_N2_st - s.r_N2_O2 * s.n_O2_st) < 1e-12);
    assert.ok(Math.abs(s.m_air_st / s.m_f - s.AFR_st) < 1e-12);
    assert.ok(Math.abs(s.AFR / s.AFR_st - s.lambda) < 1e-10);
    assert.ok(Math.abs(s.excess_air_ratio - (s.lambda - 1)) < 1e-12);
    assert.ok(Math.abs(s.y_CO2_wet + s.y_H2O_wet + s.y_O2_wet + s.y_N2_wet + s.y_SO2_wet - 1) < 1e-12);
    assert.equal(us._u.n_wet, "lbmol/s");
    assert.equal(us._u.n_N2_st, "lbmol/s");
    assert.equal(us._u.m_air_st, "lb_m/s");
});
test("Load curves instantiate arbitrary interval counts without a fixed three-period schema", async () => {
    const topic = await loadTopic("powerplant_design_variable_loads");
    assert.equal(typeof topic.countRange, "function");
    for (let sample = 0; sample < 24; sample++) {
        const count = topic.countRange();
        assert.ok(count >= commonQuadratureIntervalMultiple());
        assert.equal(count % commonQuadratureIntervalMultiple(), 0, "sample grids must admit every registered composite rule");
    }
    for (const method of Object.keys(QUADRATURE_RULES)) {
        const quantum = commonQuadratureIntervalMultiple();
        for (const count of [quantum, 2 * quantum, 3 * quantum]) {
            const instance = topic.instantiate(count, method);
            assert.equal(instance.intervalCount, count);
            assert.equal(instance.quadratureMethod, method);
            assert.equal(Object.keys(instance.varsDb).filter(key => /^P_\d+$/.test(key)).length, count + 1);
            assert.ok(instance.equations.some(equation => equation.id === "eq_load_quadrature_" + method));
            assert.equal(instance.equations.filter(equation => equation.id.startsWith("eq_load_quadrature_")).length, 1);
            for (const sys of ["SI", "US"]) {
                const state = instance.createSystem({ sys });
                const samples = Array.from({ length: count + 1 }, (_, index) => state["P_" + index]);
                const expectedEnergy = integrateUniform(samples, state.dt, method);
                assert.ok(Math.abs(state.E_total - expectedEnergy) <= Math.abs(expectedEnergy) * 1e-10);
                assert.equal(state.N_intervals, count);
                assert.equal(state.Hours_Period, count * state.dt);
                assert.equal(samples.reduce((peak, value) => Math.max(peak, value), 0), state.Max_Load);
                assert.ok(state.Avg_Load > 0 && state.Avg_Load < state.Max_Load);
                assert.ok(state.Rated_Cap > state.Max_Load);
                assert.ok(state.E_max > state.E_total);
                assert.ok(Math.abs(state.Avg_Load - state.E_total / state.Hours_Period) <= Math.abs(state.Avg_Load) * 1e-10);
                assert.ok(Math.abs(state.CF - state.E_total / state.E_max) < 1e-12);
                assert.ok(Math.abs(state.CF - state.Avg_Load / state.Rated_Cap) < 1e-12);
                assert.ok(Math.abs(state.LF - state.Avg_Load / state.Max_Load) < 1e-12);
                assert.ok(Math.abs(state.ROP - (state.Rated_Cap - state.Max_Load)) <= Math.abs(state.ROP) * 1e-10);
                assert.ok(Math.abs(state.Reserve_Margin - state.ROP / state.Max_Load) < 1e-12);
            }
        }
    }
});
test("Load-curve equations expose all four methods and their required sampling rules", async () => {
    const topic = await loadTopic("powerplant_design_variable_loads");
    const allMethods = topic.instantiate(commonQuadratureIntervalMultiple(), "all");
    assert.equal(allMethods.equations.filter(item => item.id.startsWith("eq_load_quadrature_")).length, Object.keys(QUADRATURE_RULES).length);
    assert.ok(Number.isFinite(allMethods.createSystem({ sys: "SI" }).E_total));
    for (const method of Object.keys(QUADRATURE_RULES)) {
        const equation = topic.equations.find(item => item.id === "eq_load_quadrature_" + method);
        assert.ok(equation, method);
        assert.ok(equation.canonicalTex.includes("E_{actual}"));
        assert.ok(equation.baseFormula.startsWith("E_total = "));
    }
    const energy = topic.equations.find(item => item.id === "eq_load_energy_integral");
    const period = topic.equations.find(item => item.id === "eq_load_period_duration");
    const average = topic.equations.find(item => item.id === "eq_pe_avg");
    const cfEnergy = topic.equations.find(item => item.id === "eq_pe_cf_energy");
    const cfAverage = topic.equations.find(item => item.id === "eq_pe_cf_average");
    const reserve = topic.equations.find(item => item.id === "eq_pe_rop");
    assert.equal(topic.equations.some(item => item.id === "eq_load_peak_sample"), false);
    assert.equal(energy.canonicalTex, "E_{actual}=\\int_{t_0}^{t_1}P(t)\\,dt=P_{avg}T");
    assert.equal(period.baseFormula, "Hours_Period = N_intervals * dt");
    assert.equal(average.baseFormula, "Avg_Load = E_total / Hours_Period");
    assert.equal(cfEnergy.baseFormula, "CF = E_total / E_max");
    assert.equal(cfAverage.baseFormula, "CF = Avg_Load / Rated_Cap");
    assert.equal(cfEnergy.masteryId, cfAverage.masteryId);
    assert.equal(reserve.baseFormula, "ROP = Rated_Cap - Max_Load");
});
test("The board's reserve-over-peak example gives 5,000 kW", async () => {
    const topic = await loadTopic("powerplant_design_variable_loads");
    const peakEquation = topic.equations.find(item => item.id === "eq_pe_peak_from_lf");
    const reserveEquation = topic.equations.find(item => item.id === "eq_pe_rop");
    assert.equal(peakEquation.baseFormula, "Max_Load = Avg_Load / LF");
    assert.equal(reserveEquation.baseFormula, "ROP = Rated_Cap - Max_Load");
    const averageLoad = 31500;
    const loadFactor = 0.70;
    const plantCapacity = 50000;
    const peakLoad = averageLoad / loadFactor;
    const reserveOverPeak = plantCapacity - peakLoad;
    assert.equal(peakLoad, 45000);
    assert.equal(reserveOverPeak, 5000);
});
test("Diversity factors recurse through feeder, substation, and station levels", async () => {
    const data = createDemandHierarchySystem(BOARD_DEMAND_HIERARCHY, () => 0.8);
    const values = data.values;
    assert.equal(data.rootPeak, 12000);
    const diversityA = values.DF_n1;
    const diversityB = values.DF_n6;
    const stationDiversity = values.Sum_Max_Loads / data.rootPeak;
    assert.equal(values.P_sum_n1, 6900);
    assert.ok(Math.abs(diversityA - 1.15) < 1e-12);
    assert.equal(values.P_sum_n6, 11220);
    assert.ok(Math.abs(diversityB - 11220 / 9000) < 1e-12);
    assert.equal(values.Sum_Max_Loads, 15000);
    assert.equal(stationDiversity, 1.25);
    assert.equal(values.DF, 1.25);
    const integrated = (await loadTopic("powerplant_design_variable_loads"))
        .instantiate(commonQuadratureIntervalMultiple(), "trapezoidal", BOARD_DEMAND_HIERARCHY)
        .createSystem({ sys: "SI" });
    assert.equal(integrated.Max_Load, 12000);
    assert.equal(integrated.P_peak_n1, 6000);
    assert.equal(integrated.P_peak_n6, 9000);
    assert.equal(integrated.DF_n1, 1.15);
    assert.ok(Math.abs(integrated.DF_n6 - 11220 / 9000) < 1e-12);
    assert.equal(integrated.DF, 1.25);
});
test("Measured load profiles remain independent of the synthetic profile generator", async () => {
    const topic = await loadTopic("powerplant_design_variable_loads");
    const count = commonQuadratureIntervalMultiple();
    const samples = createIrregularLoadSamples(count);
    const energies = new Map();
    for (const method of Object.keys(QUADRATURE_RULES)) {
        const instance = topic.instantiate(count, method, BOARD_DEMAND_HIERARCHY);
        for (const sys of ["SI", "US"]) {
            const state = instance.createSystem({
                sys,
                loadSamples: samples,
                timeStep: 0.5,
                ratedCapacity: 50000
            });
            const projectedSamples = Array.from({ length: samples.length }, (_, index) => state["P_" + index]);
            const expected = integrateUniform(projectedSamples, state.dt, method);
            const unit = sys === "SI" ? "kW" : "Btu/h";
            const expectedPeak = convertUnitValue(12000, "kW", unit, DIMENSIONS.POWER);
            const expectedCapacity = convertUnitValue(50000, "kW", unit, DIMENSIONS.POWER);
            assert.ok(Math.abs(state.E_total - expected) <= Math.abs(expected) * 1e-10);
            assert.ok(Math.abs(state.Max_Load - expectedPeak) <= Math.abs(expectedPeak) * 1e-10);
            assert.equal(state.Hours_Period, count * 0.5);
            assert.ok(Math.abs(state.Rated_Cap - expectedCapacity) <= Math.abs(expectedCapacity) * 1e-10);
            assert.ok(Math.abs(state.Avg_Load - state.E_total / state.Hours_Period) <= Math.abs(state.Avg_Load) * 1e-10);
            assert.ok(Math.abs(state.CF - state.E_total / state.E_max) < 1e-12);
            assert.ok(Math.abs(state.CF - state.Avg_Load / state.Rated_Cap) < 1e-12);
            if (sys === "SI")
                energies.set(method, state.E_total);
        }
    }
    assert.notEqual(energies.get("trapezoidal"), energies.get("simpson_1_3"));
    assert.notEqual(energies.get("simpson_1_3"), energies.get("simpson_3_8"));
    assert.notEqual(energies.get("simpson_3_8"), energies.get("boole"));
});
test("Measured load profiles reject invalid samples, grid sizes, and plant capacities", async () => {
    const topic = await loadTopic("powerplant_design_variable_loads");
    const count = commonQuadratureIntervalMultiple();
    const instance = topic.instantiate(count, "trapezoidal", BOARD_DEMAND_HIERARCHY);
    const valid = createIrregularLoadSamples(count);
    assert.throws(() => instance.createSystem({
        loadSamples: valid.slice(1), timeStep: 0.5, ratedCapacity: 50000
    }), TypeError);
    assert.throws(() => instance.createSystem({
        loadSamples: valid.map((value, index) => index === 1 ? -value : value),
        timeStep: 0.5, ratedCapacity: 50000
    }), RangeError);
    assert.throws(() => instance.createSystem({
        loadSamples: valid.map(() => 0), timeStep: 0.5, ratedCapacity: 50000
    }), RangeError);
    assert.throws(() => instance.createSystem({
        loadSamples: valid, timeStep: 0, ratedCapacity: 50000
    }), RangeError);
    assert.throws(() => instance.createSystem({
        loadSamples: valid, timeStep: 0.5, ratedCapacity: 12000
    }), RangeError);
    const mismatchedHierarchy = {
        ...BOARD_DEMAND_HIERARCHY,
        peakLoad: 11000
    };
    const mismatchedInstance = topic.instantiate(count, "trapezoidal", mismatchedHierarchy);
    assert.throws(() => mismatchedInstance.createSystem({
        loadSamples: valid,
        timeStep: 0.5,
        ratedCapacity: 50000
    }), RangeError);
});
test("Demand hierarchy schema and equations support additional levels and branching shapes", () => {
    const hierarchy = {
        id: "central",
        name: "Central System",
        peakLoad: 400,
        children: [
            {
                id: "region_a",
                name: "Region A",
                peakLoad: 280,
                children: [
                    {
                        id: "station_a",
                        name: "Station A",
                        peakLoad: 150,
                        children: [
                            { id: "a1", name: "A1", peakLoad: 70 },
                            { id: "a2", name: "A2", peakLoad: 60 },
                            { id: "a3", name: "A3", peakLoad: 50 }
                        ]
                    },
                    {
                        id: "station_b",
                        name: "Station B",
                        peakLoad: 200,
                        children: [
                            { id: "b1", name: "B1", peakLoad: 120 },
                            { id: "b2", name: "B2", peakLoad: 100 }
                        ]
                    }
                ]
            },
            {
                id: "region_b",
                name: "Region B",
                peakLoad: 220,
                children: [
                    { id: "c1", name: "C1", peakLoad: 130 },
                    { id: "c2", name: "C2", peakLoad: 120 }
                ]
            }
        ]
    };
    const flat = flattenDemandHierarchy(hierarchy);
    const vars = createDemandHierarchyVarsDb(hierarchy);
    const equations = createDemandHierarchyRelations(hierarchy);
    assert.equal(flat.nodes.length, 12);
    assert.ok(vars.P_peak_n1 && vars.P_peak_n2 && vars.P_peak_n5);
    assert.ok(vars.P_sum_n1 && vars.DF_n1);
    assert.ok(equations.some(item => item.id === "eq_load_demand_sum__node6"));
    assert.ok(equations.some(item => item.id === "eq_load_demand_diversity__node6"));
    const data = createDemandHierarchySystem(hierarchy, () => 0.8);
    assert.equal(data.rootPeak, 400);
    assert.equal(data.values.Max_Load, 400);
    assert.equal(data.values.DF, 1.25);
    assert.equal(data.values.P_sum_n1, 350);
    assert.equal(data.values.P_sum_n2, 180);
    assert.equal(data.values.DF_n2, 1.2);
    assert.equal(data.values.P_sum_n9, 250);
    assert.ok(Math.abs(data.values.DF_n9 - 250 / 220) < 1e-12);
});
test("Demand hierarchy traversal is depth-independent and rejects invalid topology", () => {
    let root = { id: "leaf", name: "Leaf", peakLoad: 1000 };
    const depth = 3000;
    for (let index = depth - 1; index >= 0; index--) {
        root = {
            id: "node_" + index,
            name: "Node " + index,
            peakLoad: 1000,
            children: [root]
        };
    }
    const flattened = flattenDemandHierarchy(root);
    assert.equal(flattened.nodes.length, depth + 1);
    const result = createDemandHierarchySystem(root, () => 0.8);
    assert.equal(result.rootPeak, 1000);
    assert.equal(result.values.Sum_Max_Loads, 1000);
    assert.equal(result.values.DF, 1);
    const cyclic = { id: "cycle", name: "Cycle", children: [] };
    cyclic.children.push(cyclic);
    assert.throws(() => flattenDemandHierarchy(cyclic), TypeError);
    const shared = { id: "shared", name: "Shared" };
    assert.throws(() => flattenDemandHierarchy({
        id: "root", name: "Root",
        children: [
            { id: "left", name: "Left", children: [shared] },
            { id: "right", name: "Right", children: [shared] }
        ]
    }), TypeError);
    assert.throws(() => flattenDemandHierarchy({
        id: "root", name: "Root",
        children: [
            { id: "duplicate", name: "One" },
            { id: "duplicate", name: "Two" }
        ]
    }), TypeError);
});
test("Load curve energy, average load, reserve, and operating factors reconcile", async () => {
    const state = (await loadTopic("powerplant_design_variable_loads")).createSystem({ sys: "SI" });
    const count = state.N_intervals;
    const samples = Array.from({ length: count + 1 }, (_, index) => state["P_" + index]);
    assert.ok(Math.abs(state.E_total - integrateUniform(samples, state.dt, "simpson_1_3")) < 1e-9);
    assert.equal(state.Hours_Period, count * state.dt);
    assert.ok(Math.abs(state.Avg_Load - state.E_total / state.Hours_Period) <= Math.abs(state.Avg_Load) * 1e-10);
    assert.equal(state.Max_Load, Math.max(...samples));
    assert.ok(Math.abs(state.LF - state.Avg_Load / state.Max_Load) < 1e-12);
    assert.ok(Math.abs(state.E_max - state.Rated_Cap * state.Hours_Period) < 1e-8);
    assert.ok(Math.abs(state.CF - state.E_total / state.E_max) < 1e-12);
    assert.ok(Math.abs(state.CF - state.Avg_Load / state.Rated_Cap) < 1e-12);
    assert.equal(state.ROP, state.Rated_Cap - state.Max_Load);
    assert.equal(state.Reserve_Margin, state.ROP / state.Max_Load);
    assert.equal(state.P_total_max, state.Max_Load);
    assert.equal(state.DF, state.Sum_Max_Loads / state.P_total_max);
    assert.ok(state.DF >= 1);
});
test("Boiler steam-duty, equivalent evaporation, and fuel efficiency reconcile", async () => {
    const topic = await loadTopic("powerplant_design_boiler");
    const bhpEquation = topic.equations.find(equation => equation.id === "eq_boiler_horsepower");
    assert.ok(bhpEquation);
    assert.equal(bhpEquation.baseFormula, "BHP_boiler = Q_flow");
    assert.equal(bhpEquation.variants.SI.baseFormula, "BHP_boiler = Q_flow");
    assert.equal(bhpEquation.variants.US.baseFormula, "BHP_boiler = Q_flow");
    assert.equal(bhpEquation.requiredUnits.Q_flow, "kW");
    assert.equal(bhpEquation.variants.US.requiredUnits.Q_flow, "Btu/s");
    assert.equal(bhpEquation.requiredUnits.BHP_boiler, "kW");
    assert.equal(bhpEquation.variants.SI.requiredUnits.BHP_boiler, "kW");
    assert.equal(bhpEquation.variants.US.requiredUnits.BHP_boiler, "Btu/s");
    assert.ok(!bhpEquation.baseFormula.includes("9.810555"));
    assert.ok(!bhpEquation.baseFormula.includes("9.298611"));
    const s = topic.createSystem({ sys: "SI" });
    assert.ok(Math.abs(s.Q_flow - s.m_flow * (s.h_out - s.h_in)) < 1e-9);
    assert.ok(Math.abs(s.FEE - (s.h_out - s.h_in) / s.h_fg_ref) < 1e-12);
    assert.ok(Math.abs(s.E_eq - s.m_flow * s.FEE) < 1e-12);
    assert.ok(Math.abs(s.eta_B - s.Q_flow / s.Q_f) < 1e-12);
    assert.ok(s.E_eq > 0 && s.eta_B > 0 && s.eta_B < 1);
    assert.ok(s.BHP_boiler > 0);
    const siRegistryValue = convertUnitValue(s.Q_flow, "kW", "boiler_hp", DIMENSIONS.POWER);
    assert.ok(Math.abs(s.BHP_boiler - siRegistryValue) < 1e-12);
    const us = (await loadTopic("powerplant_design_boiler")).createSystem({ sys: "US" });
    const usRegistryValue = convertUnitValue(us.Q_flow, "Btu/s", "boiler_hp", DIMENSIONS.POWER);
    assert.ok(Math.abs(us.BHP_boiler - usRegistryValue) < 1e-10);
    assert.ok(Math.abs(us.BHP_boiler - s.BHP_boiler) < 1e-10);
    const mixedQFlow = convertUnitValue(s.Q_flow, "kW", "Btu/s", DIMENSIONS.POWER);
    const mixedBhp = convertUnitValue(mixedQFlow, "Btu/s", "boiler_hp", DIMENSIONS.POWER);
    assert.ok(Math.abs(mixedBhp - s.BHP_boiler) < 1e-10);
    assert.ok(Math.abs(convertUnitValue(1, "boiler_hp", "kW", DIMENSIONS.POWER) - 9.810555444444445) < 1e-10);
    assert.ok(Math.abs(convertUnitValue(1, "boiler_hp", "hp", DIMENSIONS.POWER) - 9.810555444444445 / 0.7456998715822702) < 1e-9);
});
test("Ideal and actual Brayton cycles have valid states, work, and first-law closure", async () => {
    for (const id of ["powerplant_design_brayton_ideal", "powerplant_design_actual_brayton"]) {
        const s = (await loadTopic(id)).createSystem({ sys: "SI" });
        assert.ok(s.P_2 > s.P_1);
        assert.ok(s.P_3 <= s.P_2);
        assert.ok(s.T_2s > s.T_1 || s.T_2 > s.T_1);
        assert.ok(s.w_t > s.w_c);
        assert.ok(s.w_net > 0);
        assert.ok(s.eta_th > 0 && s.eta_th < 1);
        assert.ok(Math.abs(s.q_in - s.q_out - s.w_net) < 1e-8);
        assert.ok(s.P_net > 0);
    }
    const actual = (await loadTopic("powerplant_design_actual_brayton")).createSystem({ sys: "SI" });
    assert.ok(actual.T_2a > actual.T_2s);
    assert.ok(actual.T_4a > actual.T_4s);
    assert.ok(actual.P_3 < actual.P_2);
});
test("Chimney available draft is buoyancy draft less modeled flow losses", async () => {
    const s = (await loadTopic("powerplant_design_chimney")).createSystem({ sys: "SI" });
    assert.ok(s.rho_air > s.rho_gas);
    assert.ok(Math.abs(s.P_draft - s.g * s.h_chimney * (s.rho_air - s.rho_gas)) < 1e-9);
    assert.ok(s.P_loss > 0 && s.P_draft > s.P_loss);
    assert.ok(Math.abs(s.P_available - (s.P_draft - s.P_loss)) < 1e-9);
});
test("Open and closed feedwater heaters preserve distinct control-volume balances", async () => {
    const open = (await loadTopic("powerplant_design_open_feedwater_heater")).createSystem({ sys: "SI" });
    assert.ok(Math.abs(open.m_out - open.m_fw - open.m_bleed) < 1e-12);
    assert.ok(Math.abs(open.m_fw * open.h_fw_in + open.m_bleed * open.h_bleed - open.m_out * open.h_out) < 1e-9);
    assert.ok(open.y > 0 && open.y < 1);
    const closed = (await loadTopic("powerplant_design_closed_feedwater_heater")).createSystem({ sys: "SI" });
    assert.ok(Math.abs(closed.Q_flow - closed.m_flow * (closed.h_out - closed.h_in)) < 1e-9);
    assert.ok(Math.abs(closed.Q_flow - closed.m_bleed * (closed.h_bleed - closed.h_drain)) < 1e-9);
    assert.ok(Math.abs(closed.m_drain - closed.m_bleed) < 1e-12);
    assert.ok(closed.extraction_ratio > 0 && closed.extraction_ratio < 1);
});
test("Whole-plant energy balance separates gross output, auxiliary power, and net export", async () => {
    const topic = await loadTopic("powerplant_design_energy_balance");
    for (const sys of ["SI", "US"]) {
        for (let sample = 0; sample < 12; sample++) {
            const s = topic.createSystem({ sys });
            const accounted = s.P_gross + s.Q_cond + s.Q_stack + s.Q_other;
            assert.ok(Math.abs(s.Q_f - accounted) <= Math.abs(s.Q_f) * 1e-10);
            assert.ok(s.P_gross > 0 && s.Q_cond > 0 && s.Q_stack > 0 && s.Q_other > 0);
            assert.ok(s.P_aux > 0 && s.P_aux < s.P_gross);
            assert.ok(Math.abs(s.P_net - (s.P_gross - s.P_aux)) <= Math.abs(s.P_gross) * 1e-12);
            assert.ok(Math.abs(s.eta_gross - s.P_gross / s.Q_f) < 1e-12);
            assert.ok(Math.abs(s.eta_net - s.P_net / s.Q_f) < 1e-12);
            assert.ok(s.eta_net < s.eta_gross && s.eta_gross > 0 && s.eta_gross < 1);
        }
    }
});
test("Control-volume energy-rate closure solves one unknown term without normalizing the known flows", () => {
    const solvedOutput = closeEnergyRateBalance({
        terms: [
            { id: "fuel", direction: "in", rate: 100 },
            { id: "shaft", direction: "out", rate: 35 },
            { id: "condenser", direction: "out", rate: 45 },
            { id: "stack", direction: "out", rate: 12 },
            { id: "other", direction: "out", rate: null }
        ]
    });
    assert.equal(solvedOutput.terms.find(term => term.id === "other").rate, 8);
    assert.equal(solvedOutput.residual, 0);
    const transient = closeEnergyRateBalance({
        accumulationRate: 10,
        terms: [
            { id: "fuel", direction: "in", rate: 100 },
            { id: "shaft", direction: "out", rate: 35 },
            { id: "heat", direction: "out", rate: null }
        ]
    });
    assert.equal(transient.terms.find(term => term.id === "heat").rate, 55);
    assert.equal(transient.residual, 0);
    assert.throws(() => closeEnergyRateBalance({
        terms: [
            { id: "fuel", direction: "in", rate: 100 },
            { id: "shaft", direction: "out", rate: null },
            { id: "heat", direction: "out", rate: null }
        ]
    }), /Only one energy-rate term may be unknown/);
    assert.throws(() => closeEnergyRateBalance({
        terms: [
            { id: "fuel", direction: "in", rate: 100 },
            { id: "shaft", direction: "out", rate: 80 }
        ]
    }), /does not close/);
});
test("Whole-plant energy balance accepts independent SI rates and solves exactly one missing exit", async () => {
    const topic = await loadTopic("powerplant_design_energy_balance");
    const complete = {
        m_f: 1,
        HV: 45000,
        P_gross: 15000,
        P_aux: 500,
        Q_cond: 22000,
        Q_stack: 4000,
        Q_other: 4000
    };
    for (const key of ["P_gross", "Q_cond", "Q_stack", "Q_other"]) {
        const inputs = { ...complete };
        delete inputs[key];
        const solved = topic.createSystem({ sys: "SI", inputs });
        assert.ok(Math.abs(solved[key] - complete[key]) < 1e-10, key + " must be solved from the first law");
    }
    const measured = topic.createSystem({ sys: "SI", inputs: complete });
    assert.equal(measured.Q_f, 45000);
    assert.equal(measured.P_net, 14500);
    assert.equal(measured.Q_other, 4000);
    assert.ok(Math.abs(measured.eta_gross - 15000 / 45000) < 1e-12);
    const us = topic.createSystem({ sys: "US", inputs: complete });
    assert.equal(us._u.Q_f, "Btu/s");
    assert.ok(Math.abs(convertUnitValue(us.Q_f, us._u.Q_f, "kW", DIMENSIONS.POWER) - measured.Q_f) < 1e-8);
    assert.throws(() => topic.createSystem({
        sys: "SI",
        inputs: { ...complete, Q_other: 5000 }
    }), /does not close/);
    assert.throws(() => topic.createSystem({
        sys: "SI",
        inputs: { ...complete, Q_other: undefined, Q_stack: undefined }
    }), /Only one energy-rate term may be unknown/);
    assert.throws(() => topic.createSystem({
        sys: "SI",
        inputs: { ...complete, P_aux: 16000 }
    }), /Auxiliary power must be less/);
});
test("PV profile conversion, inverter clipping, and energy yield reconcile", async () => {
    const topic = await loadTopic("powerplant_design_solar_photovoltaic");
    for (const sys of ["SI", "US"]) {
        const state = topic.createSystem({ sys });
        assert.ok(state.P_dc > state.P_ac && state.P_ac > 0);
        assert.ok(Math.abs(state.P_dc - state.G_solar * state.A_array * state.eta_module) < 1e-12);
        assert.ok(state.P_ac <= state.P_ac_rated + 1e-10);
        assert.ok(state.P_avg > 0 && state.CF > 0 && state.CF <= 1);
        assert.ok(state.H_solar > 0 && state.E_solar_incident > state.E_gen);
        const profile = Array.from({ length: state.N_intervals + 1 }, (_, i) => state["P_ac_" + (i + 1)]);
        assert.ok(Math.abs(state.E_gen - integrateUniform(profile, state.dt, "simpson_1_3")) < Math.abs(state.E_gen) * 1e-10);
        assert.ok(Math.abs(state.P_avg - state.E_gen / state.t_sun) < 1e-12);
        assert.ok(Math.abs(state.CF - state.E_gen / state.E_rated) < 1e-12);
        for (let i = 1; i <= state.N_intervals + 1; i++) {
            assert.ok(state["P_ac_" + i] <= state.P_ac_rated + 1e-10);
            assert.ok(state["f_clip_" + i] > 0 && state["f_clip_" + i] <= 1);
        }
    }
    const wind = (await loadTopic("powerplant_design_wind_powerplant")).createSystem({ sys: "SI" });
    assert.ok(wind.P_wind > wind.P_shaft && wind.P_shaft > wind.P_electric);
    assert.ok(wind.C_p <= 16 / 27);
    assert.ok(wind.CF > 0 && wind.CF < 1);
    assert.ok(Math.abs(wind.P_wind - 0.5 * wind.rho_air * wind.A_rotor * wind.V_wind ** 3) < 1e-8);
});
test("PV arbitrary irradiance profiles integrate with every supported quadrature rule", async () => {
    const topic = await loadTopic("powerplant_design_solar_photovoltaic");
    const count = commonQuadratureIntervalMultiple();
    const samples = Array.from({ length: count + 1 }, (_, i) => Math.max(0, 0.9 * Math.sin(Math.PI * i / count)) ** 1.2);
    for (const method of Object.keys(QUADRATURE_RULES)) {
        const instance = topic.instantiate(count, method);
        assert.equal(instance.equations.filter(equation => equation.id.startsWith("eq_solar_pv_dc_power_sample__")).length, count + 1);
        assert.ok(instance.equations.some(equation => equation.id === "eq_solar_pv_dc_power_sample__" + (count + 1)));
        for (const sys of ["SI", "US"]) {
            const state = instance.createSystem({
                sys,
                irradianceSamples: samples,
                timeStep: 0.25,
                arrayArea: 125,
                moduleEfficiency: 0.21,
                inverterEfficiency: 0.96,
                derateFactor: 0.93,
                inverterRatedPower: 15
            });
            const ac = Array.from({ length: count + 1 }, (_, i) => state["P_ac_" + (i + 1)]);
            const irradiance = Array.from({ length: count + 1 }, (_, i) => state["G_" + (i + 1)]);
            assert.ok(Math.abs(state.E_gen - integrateUniform(ac, state.dt, method)) < Math.abs(state.E_gen) * 1e-10);
            assert.ok(Math.abs(state.H_solar - integrateUniform(irradiance, state.dt, method)) < Math.abs(state.H_solar) * 1e-10);
            assert.ok(Math.abs(convertUnitValue(state.H_solar, state._u.H_solar, "kWh/m^2", DIMENSIONS.ENERGY_PER_AREA) - integrateUniform(samples, 0.25, method)) < 1e-9);
            assert.ok(Math.abs(state.E_gen - state.P_avg * state.t_sun) < Math.abs(state.E_gen) * 1e-10);
            assert.ok(Math.abs(state.E_rated - state.P_ac_rated * state.t_sun) < Math.abs(state.E_rated) * 1e-10);
            assert.ok(state.CF > 0 && state.CF <= 1);
            for (let i = 1; i <= count + 1; i++) {
                assert.ok(state["P_ac_" + i] <= state.P_ac_rated + 1e-9);
                assert.ok(state["f_clip_" + i] > 0 && state["f_clip_" + i] <= 1);
            }
        }
    }
});
test("PV rejects malformed irradiance profiles and nonphysical system inputs", async () => {
    const topic = await loadTopic("powerplant_design_solar_photovoltaic");
    const create = options => topic.createSystem({ sys: "SI", ...options });
    assert.throws(() => create({ irradianceSamples: [0, 0.2] }), TypeError);
    assert.throws(() => create({ irradianceSamples: Array(13).fill(-0.1) }), RangeError);
    assert.throws(() => create({ irradianceSamples: Array(13).fill(0) }), RangeError);
    assert.throws(() => create({ timeStep: 0 }), RangeError);
    assert.throws(() => create({ arrayArea: 0 }), RangeError);
    assert.throws(() => create({ moduleEfficiency: 1.1 }), RangeError);
    assert.throws(() => create({ inverterEfficiency: 0 }), RangeError);
    assert.throws(() => create({ derateFactor: 1.2 }), RangeError);
    assert.throws(() => create({ inverterRatedPower: -1 }), RangeError);
});
test("Synthetic flat-plate solar collector assumptions match independent thermal and radiative oracles", async () => {
    const topic = await loadTopic("powerplant_design_flat_plate_solar_collector");
    for (const sys of ["SI", "US"]) {
        const state = topic.createSystem({ sys });
        assert.ok(state.Q_abs > state.Q_useful && state.Q_useful > 0);
        assert.ok(Math.abs(state.Q_useful - state.Q_abs + state.Q_loss) < Math.abs(state.Q_abs) * 1e-12);
        assert.ok(Math.abs(state.Q_useful - state.m_dot * state.c_p * (state.T_w_out - state.T_w_in)) < Math.abs(state.Q_useful) * 1e-10);
        assert.ok(state.eta_c > 0 && state.eta_c < 1);
        // Independent oracle: calculate expected SI values from the declared synthetic
        // inputs and governing energy/radiation balances, without using system outputs
        // as inputs to the expected-value calculation.
        const expected = {
            Q_abs: 0.90 * 0.95 * 4 * 800,
            Q_loss: 4.5 * 4 * (330.15 - 298.15),
            Q_useful: (0.90 * 0.95 * 4 * 800) - (4.5 * 4 * (330.15 - 298.15)),
            T_w_out: 298.15 + ((0.90 * 0.95 * 4 * 800) - (4.5 * 4 * (330.15 - 298.15))) / (0.1 * 4180),
            eta_c: ((0.90 * 0.95 * 4 * 800) - (4.5 * 4 * (330.15 - 298.15))) / (4 * 800),
            q_gain: 0.87 * 720,
            q_rad: 0.09 * 5.67e-8 * (343.15 ** 4 - 288.15 ** 4),
            q_conv: 10 * (343.15 - 298.15),
            E_B: 5.67e-8 * 700 ** 4,
            epsilon_plate: 9000 / (5.67e-8 * 700 ** 4),
            rho_plate: 800 / 2500,
            alpha_plate: 1 - (800 / 2500)
        };
        expected.q_loss_surface = expected.q_rad + expected.q_conv;
        expected.q_net = expected.q_gain - expected.q_loss_surface;
        const si = (key, unit, dimension) => convertUnitValue(state[key], state._u[key], unit, dimension);
        const close = (actual, target, label, tolerance = 1e-9) => {
            assert.ok(Math.abs(actual - target) <= Math.max(1, Math.abs(target)) * tolerance, label + ": expected " + target + ", received " + actual);
        };
        for (const [key, value] of Object.entries({
            Q_abs: expected.Q_abs,
            Q_loss: expected.Q_loss,
            Q_useful: expected.Q_useful
        }))
            close(si(key, "W", DIMENSIONS.POWER), value, key + " independent energy oracle");
        close(si("T_w_out", "K", DIMENSIONS.TEMPERATURE), expected.T_w_out, "water outlet absolute temperature");
        close(state.eta_c, expected.eta_c, "collector efficiency");
        for (const [key, value] of Object.entries({
            q_gain: expected.q_gain,
            q_rad: expected.q_rad,
            q_conv: expected.q_conv,
            q_loss_surface: expected.q_loss_surface,
            q_net: expected.q_net
        }))
            close(si(key, "W/m^2", DIMENSIONS.IRRADIANCE), value, key + " independent surface-flux oracle");
        close(si("E_B", "W/m^2", DIMENSIONS.IRRADIANCE), expected.E_B, "blackbody emissive power at 700 K");
        close(state.epsilon_plate, expected.epsilon_plate, "opaque-plate total emissivity");
        close(state.rho_plate, expected.rho_plate, "opaque-plate reflectivity");
        close(state.alpha_plate, expected.alpha_plate, "opaque-plate absorptivity");
        assert.equal(state.tau_plate, 0, "opaque plate has zero transmissivity");
        close(state.alpha_plate + state.rho_plate + state.tau_plate, 1, "opaque-plate radiative-property conservation");
        // Convert every radiation temperature back to absolute K before evaluating T^4.
        // This proves that the US °R projection describes the same physical radiation state.
        close(si("T_s", "K", DIMENSIONS.TEMPERATURE), 343.15, "absorber absolute temperature");
        close(si("T_sky", "K", DIMENSIONS.TEMPERATURE), 288.15, "sky absolute temperature");
        close(si("T_air", "K", DIMENSIONS.TEMPERATURE), 298.15, "air absolute temperature");
        close(si("T_plate", "K", DIMENSIONS.TEMPERATURE), 700, "opaque-plate absolute temperature");
        const radiativeFromProjectedAbsoluteTemperatures = 0.09 * 5.67e-8 * (si("T_s", "K", DIMENSIONS.TEMPERATURE) ** 4 -
            si("T_sky", "K", DIMENSIONS.TEMPERATURE) ** 4);
        close(si("q_rad", "W/m^2", DIMENSIONS.IRRADIANCE), radiativeFromProjectedAbsoluteTemperatures, "Stefan-Boltzmann absolute-temperature closure");
    }
    const ids = topic.equations.map(equation => equation.id);
    for (const id of [
        "eq_solar_collector_absorbed_heat",
        "eq_solar_collector_heat_loss",
        "eq_solar_collector_useful_heat",
        "eq_solar_collector_water_heat",
        "eq_solar_collector_efficiency",
        "eq_solar_absorber_net_flux",
        "eq_solar_blackbody_emissive_power",
        "eq_solar_total_emissivity",
        "eq_solar_plate_reflectivity",
        "eq_solar_radiative_property_conservation",
        "eq_solar_opaque_plate_absorptivity"
    ])
        assert.ok(ids.includes(id), id);
});
test("Wind Powerplant exposes the complete six-video lecture structure and canonical equation family", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    const curriculum = topic.curriculum;
    assert.equal(curriculum.videos.length, 6);
    assert.equal(curriculum.videos[0].video, 1);
    assert.ok(curriculum.classifications.axisOfRotation.horizontalAxis.bladeConfigurations.length >= 5);
    assert.ok(curriculum.classifications.axisOfRotation.verticalAxis.combinations.includes("Magnus"));
    assert.deepEqual(curriculum.classifications.torqueProducingMechanism, ["Lift", "Drag"]);
    assert.deepEqual(curriculum.performanceCurve.orderedRegions, [
        "Cut-in speed", "Rated speed", "Cut-out speed"
    ]);
    assert.equal(curriculum.efficiency.betzMaximum, 16 / 27);
    const ids = new Set(topic.equations.map(equation => equation.id));
    for (const id of [
        "eq_wind_air_density",
        "eq_wind_rotor_area",
        "eq_wind_volume_flow",
        "eq_wind_mass_flow_area",
        "eq_wind_mass_flow_volume",
        "eq_wind_mechanical_energy_rate",
        "eq_wind_available_power_mass_flow",
        "eq_wind_available_power_area",
        "eq_wind_power_density_from_power",
        "eq_wind_power_density_flux",
        "eq_wind_average_power_density",
        "eq_wind_mean_speed_cube_site_A",
        "eq_wind_mean_speed_site_A",
        "eq_wind_mean_speed_cube_site_B",
        "eq_wind_mean_speed_site_B",
        "eq_wind_site_power_ratio",
        "eq_wind_rotor_efficiency",
        "eq_wind_gearbox_generator_efficiency",
        "eq_wind_overall_efficiency_ratio",
        "eq_wind_overall_efficiency_product",
        "eq_wind_turbine_energy_balance",
        "eq_wind_exit_velocity",
        "eq_wind_betz_limit",
        "eq_wind_operating_curve_definition",
        "eq_wind_profile_energy",
        "eq_wind_capacity_factor"
    ])
        assert.ok(ids.has(id), id);
    assert.ok(topic.equations.some(equation => equation.id === "eq_wind_sample_available_power__13"));
    // Rotor power coefficient and rotor efficiency are two names for one
    // physical parameter, not separate nodes joined by an identity equation.
    assert.equal(topic.varsDb.eta_wt, undefined);
    assert.ok(topic.varsDb.C_p.nameAliases.includes("Wind Turbine Rotor Efficiency"));
    assert.ok(topic.varsDb.C_p.symbolAliases.includes("\\eta_{wt}"));
    const rotorCoefficient = topic.equations.find(equation => equation.id === "eq_wind_rotor_efficiency");
    assert.equal(rotorCoefficient.baseFormula, "C_p = P_shaft / P_wind");
    assert.equal(ids.has("eq_wind_power_coefficient_identity"), false);
    assert.equal(ids.has("eq_wind_shaft_power"), false, "the rearranged P_shaft = C_p * P_wind form is already isolated by the canonical definition");
    assert.equal(topic.equations.some(equation => equation.formula === "P_shaft = C_p * P_wind" ||
        equation.formula === "C_p = eta_wt"), false);
    const sampleShaftPower = topic.equations.find(equation => equation.id.startsWith("eq_wind_sample_shaft_power__"));
    assert.equal(sampleShaftPower.masteryId, "eq_wind_rotor_efficiency");
});
test("Wind Problem 1 reproduces the lecture wind-potential example from SI ground truth", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    const input = {
        P_amb: convertUnitValue(14.5, "psi", "Pa", DIMENSIONS.PRESSURE),
        T_air: convertUnitValue(535, "°R", "K", DIMENSIONS.TEMPERATURE),
        R_air: convertUnitValue(53.34, "ft*lb_f/(lb_m*Δ°R)", "J/(kg*ΔK)", DIMENSIONS.SPECIFIC_GAS_CONSTANT),
        D_rotor: convertUnitValue(90, "ft", "m", DIMENSIONS.LENGTH),
        V_wind: convertUnitValue(20, "ft/s", "m/s", DIMENSIONS.VELOCITY)
    };
    const si = topic.createSystem({ sys: "SI", inputs: input });
    const us = topic.createSystem({ sys: "US", inputs: input });
    assert.equal(si.C_p, 0.36);
    assert.equal(us.C_p, si.C_p, "the dimensionless rotor coefficient is system-independent");
    assert.equal(Object.hasOwn(si, "eta_wt"), false, "an alias must not create a second ground-truth variable");
    assert.ok(Math.abs(si.rho_air - 1.17205) < 0.0001);
    assert.ok(Math.abs(us.T_air - 535) < 1e-10, "lecture uses 75°F + 460 = 535°R");
    assert.ok(Math.abs(convertUnitValue(si.A_rotor, "m^2", "ft^2", DIMENSIONS.AREA) - 6362) < 1);
    assert.ok(Math.abs(convertUnitValue(si.m_dot, "kg/s", "lb_m/s", DIMENSIONS.MASS_FLOW) - 9310) < 3);
    assert.ok(Math.abs(convertUnitValue(si.rho_air, "kg/m^3", "lb_m/ft^3", DIMENSIONS.DENSITY) - 0.07317) < 0.00002);
    assert.equal(us._u.rho_air, "lb_m/ft^3");
    assert.equal(us._u.m_dot, "lb_m/s");
    assert.equal(us._u.R_air, "ft*lb_f/(lb_m*Δ°R)");
    assert.ok(Math.abs(us.R_air - 53.34) < 0.01);
    assert.ok(Math.abs(convertUnitValue(si.P_wind, "W", "kW", DIMENSIONS.POWER) - 78.5) < 0.15);
    assert.ok(Math.abs(convertUnitValue(us.P_wind, us._u.P_wind, "kW", DIMENSIONS.POWER) -
        convertUnitValue(si.P_wind, "W", "kW", DIMENSIONS.POWER)) < 1e-8);
    assert.ok(Math.abs(si.P_wind - 0.5 * si.m_dot * si.V_wind ** 2) < 1e-7);
    assert.ok(Math.abs(si.P_wind - 0.5 * si.rho_air * si.A_rotor * si.V_wind ** 3) < 1e-7);
});
test("Wind Problem 2 reproduces lecture WPD speeds and site power-potential ratio", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    const state = topic.createSystem({
        sys: "SI",
        inputs: {
            rho_air: 1.18,
            WPD_A: 250,
            WPD_B: 500,
            D_A: 40,
            D_B: 20
        }
    });
    assert.ok(Math.abs(state.V3_A - 2 * 250 / 1.18) < 1e-12);
    assert.ok(Math.abs(state.V3_B - 2 * 500 / 1.18) < 1e-12);
    assert.ok(Math.abs(state.V_bar_A ** 3 - state.V3_A) < 1e-10);
    assert.ok(Math.abs(state.V_bar_B ** 3 - state.V3_B) < 1e-10);
    assert.ok(Math.abs(state.V_bar_A - 7.51) < 0.01);
    assert.ok(Math.abs(state.V_bar_B - 9.46) < 0.01);
    assert.ok(Number.isFinite(state.V_bar_A) && Number.isFinite(state.V_bar_B));
    assert.ok(Math.abs(state.power_ratio_A_B - 2) < 1e-12);
    assert.ok(Math.abs(state.P_A / state.P_B - 2) < 1e-12);
});
test("Wind profile energy uses every supported quadrature rule and respects the operating curve", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    const count = commonQuadratureIntervalMultiple();
    const samples = Array.from({ length: count + 1 }, (_, index) => {
        const values = [2, 8, 16, 26];
        return values[index % values.length];
    });
    for (const method of Object.keys(QUADRATURE_RULES)) {
        const instance = topic.instantiate(count, method);
        for (const sys of ["SI", "US"]) {
            const state = instance.createSystem({
                sys,
                windSpeedSamples: samples,
                timeStep: 600
            });
            const output = Array.from({ length: count + 1 }, (_, index) => state["P_output_" + (index + 1)]);
            const integrated = integrateUniform(output, state.dt, method);
            assert.ok(Math.abs(state.E_gen - integrated) <= Math.max(1, Math.abs(integrated)) * 1e-10);
            assert.equal(state.P_output_1, 0, "below cut-in speed produces no output");
            assert.ok(state.P_output_2 > 0, "between cut-in and rated speed produces power");
            assert.ok(Math.abs(state.P_output_3 - state.P_rated) <= Math.max(1, state.P_rated) * 1e-12, "rated region is power limited");
            assert.equal(state.P_output_4, 0, "at or above cut-out speed produces no output");
            assert.ok(state.CF >= 0 && state.CF <= 1);
            assert.equal(state.N_samples, count + 1);
            assert.equal(state.N_intervals, count);
        }
    }
});
test("Wind calm profiles remain valid zero-energy operating periods", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    const count = commonQuadratureIntervalMultiple();
    const calm = topic.instantiate(count).createSystem({
        sys: "SI",
        windSpeedSamples: Array(count + 1).fill(0),
        timeStep: 600
    });
    assert.equal(calm.V_wind, 0);
    assert.equal(calm.V_bar, 0);
    assert.equal(calm.lambda_tip, 0, "calm-profile convention keeps tip-speed ratio finite");
    assert.equal(calm.P_wind, 0);
    assert.equal(calm.P_shaft, 0);
    assert.equal(calm.P_electric, 0);
    assert.equal(calm.P_output, 0);
    assert.equal(calm.E_gen, 0);
    assert.equal(calm.P_avg, 0);
    assert.equal(calm.CF, 0);
    for (let i = 1; i <= count + 1; i++) {
        assert.equal(calm["P_output_" + i], 0);
        assert.equal(calm["f_operating_" + i], 0);
    }
    const intermittent = topic.instantiate(count).createSystem({
        sys: "US",
        windSpeedSamples: Array.from({ length: count + 1 }, (_, index) => index === 0 ? 0 : 8),
        timeStep: 600
    });
    assert.equal(intermittent.P_wind_1, 0);
    assert.equal(intermittent.P_output_1, 0);
    assert.ok(intermittent.E_gen > 0);
    assert.ok(Number.isFinite(intermittent.lambda_tip));
});
test("Wind rejects impossible efficiency, inconsistent ideal-gas data, and invalid operating-speed order", async () => {
    const topic = await loadTopic("powerplant_design_wind_powerplant");
    assert.throws(() => topic.createSystem({ inputs: { C_p: 0.7 } }), /Betz limit/);
    assert.throws(() => topic.createSystem({
        inputs: { rho_air: 1.2, P_amb: 100000 }
    }), /do not satisfy the ideal-gas relation/);
    assert.throws(() => topic.createSystem({
        inputs: { V_cut_in: 15, V_cut_out: 10 }
    }), /cut-in < rated < cut-out/);
    assert.throws(() => topic.createSystem({
        windSpeedSamples: [1, 2, 3]
    }), /exactly one value/);
});
test("Wind power density is semantically distinct from solar irradiance but uses coherent registered units", () => {
    for (const [unit, system] of [
        ["W/m^2", "SI"],
        ["kW/m^2", "SI"],
        ["Btu/(h*ft^2)", "US"]
    ]) {
        const parsed = getUnitAtomBag(unit, DIMENSIONS.POWER_DENSITY);
        assert.equal(parsed.isUnknown, false, unit);
        assert.equal(parsed.dimMap.M, 1);
        assert.equal(parsed.dimMap.L ?? 0, 0);
        assert.equal(system === "SI" ? unit.includes("/m^2") : unit.includes("ft^2"), true);
    }
});
test("Ideal simple Rankine cycle resolves four coherent IF97 states and closes its energy balances", async () => {
    const topic = await loadTopic("powerplant_design_rankine_cycle");
    const state = topic.createSystem({ sys: "SI" });
    assert.equal(state.p_cond, 0.008);
    assert.equal(state.p_boiler, 8);
    assert.equal(state.x1, 0);
    assert.ok(state.x4 > 0 && state.x4 < 1);
    assert.ok(state.T1 < state.T2);
    assert.ok(state.T2 < state.T3);
    assert.ok(state.h1 < state.h2);
    assert.ok(state.h2 < state.h3);
    assert.ok(state.h4 > state.h1);
    assert.ok(Math.abs(state.s2 - state.s1) < 1e-9, "ideal pump is isentropic");
    assert.ok(Math.abs(state.s4 - state.s3) < 1e-9, "ideal turbine is isentropic");
    assert.ok(state.w_pump > 0);
    assert.ok(state.q_boiler > 0);
    assert.ok(state.w_turbine > state.w_pump);
    assert.ok(state.q_condenser > 0);
    assert.ok(state.w_net > 0);
    assert.ok(state.eta_th > 0 && state.eta_th < 1);
    const closure = state.q_boiler - state.w_net - state.q_condenser;
    assert.ok(Math.abs(closure) < 1e-8 * Math.max(1, state.q_boiler));
    assert.equal(state.eta_p_is, 1);
    assert.equal(state.eta_t_is, 1);
});
test("Ideal simple Rankine cycle projects the same physical states into SI and US units", async () => {
    const topic = await loadTopic("powerplant_design_rankine_cycle");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    assert.equal(us._u.p_boiler, "psi");
    assert.equal(us._u.T3, "°F");
    assert.equal(us._u.h3, "Btu/lb_m");
    assert.equal(us._u.s3, "Btu/(lb_m*Δ°R)");
    assert.ok(Math.abs(convertUnitValue(us.p_boiler, "psi", "MPa", DIMENSIONS.PRESSURE) - si.p_boiler) < 1e-10);
    assert.ok(Math.abs(convertUnitValue(us.T3, "°F", "K", DIMENSIONS.TEMPERATURE) - si.T3) < 1e-10);
    assert.ok(Math.abs(convertUnitValue(us.h3, "Btu/lb_m", "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY) - si.h3) < 1e-8);
    assert.ok(Math.abs(convertUnitValue(us.s3, "Btu/(lb_m*Δ°R)", "kJ/(kg*ΔK)", DIMENSIONS.SPECIFIC_HEAT_CAPACITY) - si.s3) < 1e-8);
    assert.ok(Math.abs(us.eta_th - si.eta_th) < 1e-12);
    assert.ok(Math.abs(us.x4 - si.x4) < 1e-12);
});
test("Ideal simple Rankine cycle rejects operating points outside its tested subcritical envelope", async () => {
    const topic = await loadTopic("powerplant_design_rankine_cycle");
    assert.throws(() => topic.createSystem({ inputs: { p_cond: 0.03 } }), /Condenser pressure/);
    assert.throws(() => topic.createSystem({ inputs: { p_boiler: 12 } }), /Boiler pressure/);
    assert.throws(() => topic.createSystem({ inputs: { T3: 650 } }), /Boiler outlet temperature/);
});
test("Rankine relations provide the component energy balances and ideal entropy constraints", async () => {
    const topic = await loadTopic("powerplant_design_rankine_cycle");
    const formulas = new Set(topic.equations.map(equation => equation.baseFormula));
    for (const formula of [
        "s2 = s1",
        "w_pump = h2 - h1",
        "q_boiler = h3 - h2",
        "s4 = s3",
        "w_turbine = h3 - h4",
        "q_condenser = h4 - h1",
        "w_net = w_turbine - w_pump",
        "eta_th = w_net / q_boiler",
        "q_boiler = w_net + q_condenser"
    ])
        assert.ok(formulas.has(formula), formula);
});
test("Powerplant demand hierarchy givens compose into a named-row table", () => {
    const hierarchy = {
        id: "central_station",
        name: "Central Station",
        peakLoad: 120,
        children: [
            { id: "feeder_a", name: "Feeder A-1", peakLoad: 70 },
            { id: "feeder_b", name: "Feeder A-2", peakLoad: 90 }
        ]
    };
    const generated = createDemandHierarchySystem(hierarchy, () => 0.8);
    const varsDb = createDemandHierarchyVarsDb(hierarchy);
    const givens = ["Max_Load", "Sum_Max_Loads", "DF", "P_peak_n1", "P_peak_n2"];
    const system = {
        ...generated.values,
        _u: Object.fromEntries(givens.map(key => [key, varsDb[key].unit]))
    };
    const document = buildProblemStatementDocument(givens, [], system, varsDb);
    const table = document.find(block => block.type === "table");
    assert.ok(table, "demand hierarchy givens should render as a table");
    assert.equal(table.caption, "Powerplant demand hierarchy");
    assert.deepEqual(table.columns.map(column => column.label), [
        "Demand node",
        "Coincident maximum demand",
        "Sum of child maximum demands",
        "Diversity factor"
    ]);
    assert.deepEqual(table.rows.map(row => row.cells[0].text), [
        "Central Station",
        "Feeder A-1",
        "Feeder A-2"
    ]);
    assert.equal(table.rows[0].cells.length, 4);
    assert.equal(table.rows[1].cells.length, 4);
});
test("Cengel Problem 9-50E independently validates the cold-air-standard Diesel cycle relations", async () => {
    const topic = await loadTopic("powerplant_design_diesel_cycle");
    assert.equal(topic.noun, "ideal air-standard Diesel cycle");
    // Çengel & Boles, Thermodynamics: An Engineering Approach, 5th ed. (2006),
    // Ch. 9, Problem 9-50E / solution, printed p. 542 / solution p. 9-26.
    // The published solution rounds 80°F to 540°R and uses room-temperature
    // constant specific heats. Do not substitute createDieselCycleSystem values.
    const r_k = 18.2;
    const T_1 = 540;
    const T_3 = 3000;
    const k = 1.4;
    const c_p = 0.240;
    const c_v = 0.171;
    // Independent state reconstruction from the specified compression and
    // cutoff conditions, followed by process energy balances.
    const T_2 = T_1 * r_k ** (k - 1);
    const r_c = T_3 / T_2;
    const r_e = r_k / r_c;
    const T_4 = T_3 / r_e ** (k - 1);
    const Q_A = c_p * (T_3 - T_2);
    const Q_R = c_v * (T_4 - T_1);
    const W_net = Q_A - Q_R;
    const e_th = W_net / Q_A;
    // The source rounds cp and cv independently (cp/cv = 1.4035, while k=1.4).
    // Thus the energy-balance efficiency and the closed-form cold-air formula
    // differ slightly before rounding; both reproduce the published 64.6%.
    const e_th_full = 1 - (1 / r_k ** (k - 1)) *
        ((r_c ** k - 1) / (k * (r_c - 1)));
    const state = {
        r_k, r_c, r_e, k, T_1, T_2, T_3, T_4,
        c_p, c_v, Q_A, Q_R, W_net, e_th,
        _u: {
            r_k: "dimless", r_c: "dimless", r_e: "dimless", k: "dimless",
            T_1: "°R", T_2: "°R", T_3: "°R", T_4: "°R",
            c_p: "Btu/(lb_m*Δ°R)", c_v: "Btu/(lb_m*Δ°R)",
            Q_A: "Btu/lb_m", Q_R: "Btu/lb_m", W_net: "Btu/lb_m",
            e_th: "dimless"
        }
    };
    const expected = [
        ["eq_diesel_rk", "r_k", r_k],
        ["eq_diesel_t2", "T_2", T_2],
        ["eq_diesel_t3", "T_3", T_3],
        ["eq_diesel_t4", "T_4", T_4],
        ["eq_diesel_qa", "Q_A", Q_A],
        ["eq_diesel_qr", "Q_R", Q_R],
        ["eq_diesel_wnet", "W_net", W_net],
        ["eq_diesel_eth_basic", "e_th", e_th],
        ["eq_diesel_eth_full", "e_th", e_th_full]
    ];
    const relations = new Map(topic.equations.map(relation => [relation.id, relation]));
    const closeDiesel = (actual, value, label, tolerance = 1e-9) => {
        assert.ok(Number.isFinite(actual), label + " must be finite");
        assert.ok(Math.abs(actual - value) <= Math.max(1, Math.abs(value)) * tolerance, label + ": expected " + value + ", received " + actual);
    };
    for (const [id, target, value] of expected) {
        const relation = relations.get(id);
        assert.ok(relation, "Missing Diesel relation " + id);
        const rhs = relation.baseFormula.split("=")[1]?.trim();
        assert.ok(rhs, "Malformed Diesel equality " + id);
        const evaluationState = id === "eq_diesel_eth_full"
            ? { ...state, e_th: e_th_full }
            : state;
        const result = evaluatePhysicalAST(parseMathAST(rhs), evaluationState, target, topic.varsDb, relation.requiredUnits || null);
        // Variable-exponent isentropic relations can be numerically valid while
        // the conservative dimensional analyzer reports "unknown" for k - 1.
        assert.notEqual(result.dimensionalAudit?.status, "inconsistent", id + " must not have a contradictory dimensional contract");
        closeDiesel(result.value, value, "compiled " + id);
    }
    // Source-rounded checkpoints: the solution rounds state 2 before reporting
    // the cutoff ratio and subsequent process results.
    closeDiesel(T_2, 1724, "published state-2 temperature", 0.001);
    closeDiesel(r_c, 1.741, "published cutoff ratio", 0.001);
    closeDiesel(T_4, 1173, "published state-4 temperature", 0.001);
    closeDiesel(Q_A, 306, "published heat input", 0.005);
    closeDiesel(Q_R, 108, "published heat rejection", 0.01);
    closeDiesel(e_th, 0.646, "published energy-balance thermal efficiency", 0.002);
    closeDiesel(e_th_full, 0.646, "published closed-form thermal efficiency", 0.002);
    closeDiesel(W_net, Q_A - Q_R, "cycle first-law energy closure");
    closeDiesel(e_th, 1 - Q_R / Q_A, "heat-engine efficiency identity");
    assert.ok(T_3 > T_2 && T_4 > T_1, "state temperatures follow the stated heat-addition/rejection sequence");
    assert.ok(Q_A > Q_R && W_net > 0 && e_th > 0 && e_th < 1, "cold-air-standard Diesel cycle has positive net work and bounded efficiency");
});
function sequenceRng(indices, lengths) {
    let cursor = 0;
    return () => (indices[cursor] + 0.25) / lengths[cursor++];
}
function assertDieselRelations(topic, state, expectedTargets) {
    const relations = new Map(topic.equations.map(relation => [relation.id, relation]));
    for (const [id, target, expected] of expectedTargets) {
        const relation = relations.get(id);
        assert.ok(relation, `Missing Diesel relation ${id}`);
        const rhs = relation.baseFormula.split("=")[1]?.trim();
        assert.ok(rhs, `Malformed Diesel relation ${id}`);
        const evaluated = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits || null);
        assert.ok(Number.isFinite(evaluated.value), `${id} must evaluate to a finite value`);
        assert.ok(Math.abs(evaluated.value - expected) <= Math.max(1, Math.abs(expected)) * 1e-9, `${id}: expected ${expected}, received ${evaluated.value}`);
        assert.notEqual(evaluated.dimensionalAudit?.status, "inconsistent", `${id} must not contradict its declared physical dimensions`);
    }
}
function assertSameDieselPhysicalState(topic, si, us) {
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        const projected = convertUnitValue(us[key], us._u[key], si._u[key], meta.dimension ?? null);
        assert.ok(Math.abs(projected - si[key]) <= Math.max(1, Math.abs(si[key])) * 1e-9, `${key} SI/US projection mismatch: ${projected} vs ${si[key]}`);
    }
}
test("stationary Diesel engine power, fuel-energy, and efficiency balances close independently", async () => {
    const topic = await loadTopic("powerplant_design_diesel_engine");
    assert.match(topic.noun, /diesel engine/i);
    const rng = sequenceRng([2, 2, 2, 1, 2], [5, 4, 4, 4, 4]);
    const si = createDieselEngineSystem({ sys: "SI", rng });
    const us = createDieselEngineSystem({
        sys: "US",
        rng: sequenceRng([2, 2, 2, 1, 2], [5, 4, 4, 4, 4])
    });
    // Recompute from the declared synthetic exercise inputs using independent
    // balance identities; do not reuse the generator's derived fields.
    const expected = {
        IP: si.BP / si.eta_m,
        FP: si.BP / si.eta_m - si.BP,
        Q_f: si.BP / si.eta_th,
        m_f: (si.BP / si.eta_th) / si.HV,
        eta_ith: (si.BP / si.eta_m) / (si.BP / si.eta_th),
        bsfc: (((si.BP / si.eta_th) / si.HV) * 3600) / si.BP,
        isfc: (((si.BP / si.eta_th) / si.HV) * 3600) / (si.BP / si.eta_m),
        EP: si.BP * si.eta_g
    };
    for (const [key, value] of Object.entries(expected)) {
        assert.ok(Math.abs(si[key] - value) <= Math.max(1, Math.abs(value)) * 1e-9, `${key} independent balance mismatch`);
    }
    assertDieselRelations(topic, si, [
        ["eq_de_power_bal", "IP", expected.IP],
        ["eq_de_etam", "eta_m", si.BP / expected.IP],
        ["eq_base_powerplant_fuel_energy_rate", "Q_f", expected.Q_f],
        ["eq_de_etath", "eta_th", si.BP / expected.Q_f],
        ["eq_de_etaith", "eta_ith", expected.eta_ith],
        ["eq_de_bsfc", "bsfc", expected.bsfc],
        ["eq_de_isfc", "isfc", expected.isfc],
        ["eq_de_ep", "EP", expected.EP]
    ]);
    assert.ok(si.IP > si.BP && si.FP > 0);
    assert.ok(si.eta_m > 0 && si.eta_m < 1);
    assert.ok(si.eta_th > 0 && si.eta_th < 1);
    assert.ok(si.eta_ith > si.eta_th && si.eta_ith < 1);
    assert.ok(si.EP > 0 && si.EP < si.BP);
    assertSameDieselPhysicalState(topic, si, us);
});
test("Diesel heat balance closes fuel-energy fractions and cooling-water heat transfer", async () => {
    const topic = await loadTopic("powerplant_design_diesel_heat_balance");
    const si = createDieselHeatBalanceSystem({
        sys: "SI",
        rng: sequenceRng([1, 1, 1, 1, 1], [4, 4, 4, 4, 4])
    });
    const us = createDieselHeatBalanceSystem({
        sys: "US",
        rng: sequenceRng([1, 1, 1, 1, 1], [4, 4, 4, 4, 4])
    });
    const heatFractions = {
        Q_ip: si.Q_f * si.pct_ip / 100,
        Q_cw: si.Q_f * si.pct_cw / 100,
        Q_exh: si.Q_f * si.pct_exh / 100,
        Q_rad: si.Q_f * (100 - si.pct_ip - si.pct_cw - si.pct_exh) / 100
    };
    const percentageTotal = si.pct_ip + si.pct_cw + si.pct_exh + si.pct_rad;
    assert.equal(percentageTotal, 100);
    for (const [key, value] of Object.entries(heatFractions)) {
        assert.ok(Math.abs(si[key] - value) <= Math.max(1, Math.abs(value)) * 1e-9, `${key} independent heat-fraction mismatch`);
        assert.ok(value >= 0, `${key} must be nonnegative`);
    }
    assert.ok(Math.abs(si.Q_f - (si.Q_ip + si.Q_cw + si.Q_exh + si.Q_rad)) <= si.Q_f * 1e-12, "fuel input must close against all heat destinations");
    const coolingWaterHeat = si.m_cw * si.cp_w * si.dT_cw;
    assert.ok(Math.abs(si.Q_cw - coolingWaterHeat) <= si.Q_cw * 1e-9, "cooling-water m_dot cp delta-T must independently close");
    assertDieselRelations(topic, si, [
        ["eq_dhb_balance", "Q_f", si.Q_ip + si.Q_cw + si.Q_exh + si.Q_rad],
        ["eq_dhb_cw", "Q_cw", coolingWaterHeat],
        ["eq_dhb_pct_ip", "pct_ip", si.Q_ip / si.Q_f * 100],
        ["eq_dhb_pct_cw", "pct_cw", si.Q_cw / si.Q_f * 100],
        ["eq_dhb_pct_exh", "pct_exh", si.Q_exh / si.Q_f * 100],
        ["eq_dhb_pct_rad", "pct_rad", si.Q_rad / si.Q_f * 100]
    ]);
    assertSameDieselPhysicalState(topic, si, us);
});
test("Diesel topic metadata distinguishes idealized and synthetic teaching models from empirical data", async () => {
    const cycle = await loadTopic("powerplant_design_diesel_cycle");
    const engine = await loadTopic("powerplant_design_diesel_engine");
    const heatBalance = await loadTopic("powerplant_design_diesel_heat_balance");
    assert.equal(cycle.modelClassification, "idealized-teaching-model");
    assert.equal(engine.modelClassification, "synthetic-teaching-model");
    assert.equal(heatBalance.modelClassification, "synthetic-teaching-model");
    for (const topic of [cycle, engine, heatBalance]) {
        assert.equal(topic.empiricalValidation, false);
        assert.ok(Object.isFrozen(topic.modelAssumptions));
        assert.ok(topic.modelAssumptions.length >= 2);
    }
    assert.match(cycle.modelAssumptions.join(" "), /constant specific heats/i);
    assert.match(engine.modelAssumptions.join(" "), /not measured/i);
    assert.match(heatBalance.modelAssumptions.join(" "), /constant/i);
});
function mixDieselProjection(topic, si, us, excludedTargets = []) {
    const mixed = { ...si, _u: { ...si._u } };
    const candidates = Object.keys(topic.varsDb).filter(key => typeof si[key] === "number" &&
        typeof us[key] === "number" &&
        si._u?.[key] &&
        us._u?.[key] &&
        si._u[key] !== us._u[key] &&
        !excludedTargets.includes(key));
    candidates.forEach((key, index) => {
        if (index % 2 === 0) {
            mixed[key] = us[key];
            mixed._u[key] = us._u[key];
        }
    });
    assert.ok(candidates.length >= 2, "mixed projection must actually contain alternate-unit variables");
    return mixed;
}
test("all three Diesel leaves preserve physical results under mixed-unit projections", async () => {
    const cycleTopic = await loadTopic("powerplant_design_diesel_cycle");
    const cycleSi = createDieselCycleSystem({ sys: "SI", rng: () => 0.5 });
    const cycleUs = createDieselCycleSystem({ sys: "US", rng: () => 0.5 });
    const cycleMixed = mixDieselProjection(cycleTopic, cycleSi, cycleUs, ["T_2", "T_4", "W_net"]);
    assertSameDieselPhysicalState(cycleTopic, cycleSi, cycleMixed);
    assertDieselRelations(cycleTopic, cycleMixed, [
        ["eq_diesel_t2", "T_2", cycleSi.T_2],
        ["eq_diesel_t4", "T_4", cycleSi.T_4],
        ["eq_diesel_wnet", "W_net", cycleSi.W_net]
    ]);
    const engineTopic = await loadTopic("powerplant_design_diesel_engine");
    const engineSi = createDieselEngineSystem({ sys: "SI", rng: () => 0.5 });
    const engineUs = createDieselEngineSystem({ sys: "US", rng: () => 0.5 });
    const engineMixed = mixDieselProjection(engineTopic, engineSi, engineUs, ["IP", "Q_f", "EP"]);
    assertSameDieselPhysicalState(engineTopic, engineSi, engineMixed);
    assertDieselRelations(engineTopic, engineMixed, [
        ["eq_de_power_bal", "IP", engineSi.IP],
        ["eq_base_powerplant_fuel_energy_rate", "Q_f", engineSi.Q_f],
        ["eq_de_ep", "EP", engineSi.EP]
    ]);
    const heatTopic = await loadTopic("powerplant_design_diesel_heat_balance");
    const heatSi = createDieselHeatBalanceSystem({ sys: "SI", rng: () => 0.5 });
    const heatUs = createDieselHeatBalanceSystem({ sys: "US", rng: () => 0.5 });
    const heatMixed = mixDieselProjection(heatTopic, heatSi, heatUs, ["Q_f", "Q_cw"]);
    assertSameDieselPhysicalState(heatTopic, heatSi, heatMixed);
    assertDieselRelations(heatTopic, heatMixed, [
        ["eq_dhb_balance", "Q_f", heatSi.Q_f],
        ["eq_dhb_cw", "Q_cw", heatSi.Q_cw]
    ]);
});
