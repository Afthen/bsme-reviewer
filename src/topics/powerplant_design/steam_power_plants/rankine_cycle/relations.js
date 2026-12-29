/**
 * Canonical specific-work and heat balances for the ideal simple Rankine cycle.
 */
import { defineRelation } from "../../../../core/knowledge/relation_builder.js";
export const RANKINE_CYCLE_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_rankine_pump_isentropic",
        name: "Ideal Isentropic Pump",
        formula: "s2 = s1",
        canonicalTex: "s_2=s_1",
        principle: "An ideal adiabatic pump has no entropy change."
    }),
    defineRelation({
        id: "eq_rankine_pump_work",
        name: "Specific Pump Work Input",
        formula: "w_pump = h2 - h1",
        canonicalTex: "w_p=h_2-h_1"
    }),
    defineRelation({
        id: "eq_rankine_boiler_heat",
        name: "Specific Boiler Heat Input",
        formula: "q_boiler = h3 - h2",
        canonicalTex: "q_{in}=h_3-h_2"
    }),
    defineRelation({
        id: "eq_rankine_turbine_isentropic",
        name: "Ideal Isentropic Turbine",
        formula: "s4 = s3",
        canonicalTex: "s_4=s_3",
        principle: "An ideal adiabatic turbine has no entropy change."
    }),
    defineRelation({
        id: "eq_rankine_turbine_work",
        name: "Specific Turbine Work Output",
        formula: "w_turbine = h3 - h4",
        canonicalTex: "w_t=h_3-h_4"
    }),
    defineRelation({
        id: "eq_rankine_condenser_heat",
        name: "Specific Condenser Heat Rejection",
        formula: "q_condenser = h4 - h1",
        canonicalTex: "q_{out}=h_4-h_1"
    }),
    defineRelation({
        id: "eq_rankine_net_work",
        name: "Specific Net Cycle Work",
        formula: "w_net = w_turbine - w_pump",
        canonicalTex: "w_{net}=w_t-w_p"
    }),
    defineRelation({
        id: "eq_rankine_thermal_efficiency",
        name: "Ideal Rankine Cycle Thermal Efficiency",
        formula: "eta_th = w_net / q_boiler",
        canonicalTex: "\\eta_{th}=\\frac{w_{net}}{q_{in}}"
    }),
    defineRelation({
        id: "eq_rankine_energy_closure",
        name: "Overall Cycle Energy Closure",
        formula: "q_boiler = w_net + q_condenser",
        canonicalTex: "q_{in}=w_{net}+q_{out}",
        solverCapable: false,
        principle: "The boiler heat input is balanced by net work and condenser heat rejection."
    })
]);
