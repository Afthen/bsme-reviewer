/**
 * Actual Brayton equations with fixed-cp air-standard assumptions, actual efficiencies,
 * and explicit combustor pressure loss. Absolute temperature uses K / °R.
 */
import { defineRelation, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
export const ACTUAL_BRAYTON_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_actual_brayton_p2", name: "Compressor Exit Pressure", canonicalTex: "P_2=P_1r_p",
        formula: "P_2 = P_1 * r_p",
        ...systemUnitVariants("P_2 = P_1 * r_p", { P_1: "kPa", r_p: "dimless", P_2: "kPa" }, { P_1: "psi", r_p: "dimless", P_2: "psi" })
    }),
    defineRelation({
        id: "eq_actual_brayton_p3", name: "Combustor Pressure Loss", canonicalTex: "P_3=P_2(1-\\Delta p_b)",
        formula: "P_3 = P_2 * (1 - dp_burner)",
        ...systemUnitVariants("P_3 = P_2 * (1 - dp_burner)", { P_2: "kPa", dp_burner: "dimless", P_3: "kPa" }, { P_2: "psi", dp_burner: "dimless", P_3: "psi" })
    }),
    defineRelation({
        id: "eq_actual_brayton_p4", name: "Turbine Exit Pressure", canonicalTex: "P_4=P_1",
        formula: "P_4 = P_1",
        ...systemUnitVariants("P_4 = P_1", { P_1: "kPa", P_4: "kPa" }, { P_1: "psi", P_4: "psi" })
    }),
    defineRelation({
        id: "eq_actual_brayton_t2s", name: "Isentropic Reference Compressor Exit Temperature",
        canonicalTex: "T_{2s}=T_1(P_2/P_1)^{(\\gamma-1)/\\gamma}",
        formula: "T_2s = T_1 * ((P_2 / P_1)^((gamma - 1) / gamma))",
        ...systemUnitVariants("T_2s = T_1 * ((P_2 / P_1)^((gamma - 1) / gamma))", { T_1: "K", P_1: "kPa", P_2: "kPa", gamma: "dimless", T_2s: "K" }, { T_1: "°R", P_1: "psi", P_2: "psi", gamma: "dimless", T_2s: "°R" })
    }),
    defineRelation({
        id: "eq_actual_brayton_t4s", name: "Isentropic Reference Turbine Exit Temperature",
        canonicalTex: "T_{4s}=T_3(P_4/P_3)^{(\\gamma-1)/\\gamma}",
        formula: "T_4s = T_3 * ((P_4 / P_3)^((gamma - 1) / gamma))",
        ...systemUnitVariants("T_4s = T_3 * ((P_4 / P_3)^((gamma - 1) / gamma))", { T_3: "K", P_3: "kPa", P_4: "kPa", gamma: "dimless", T_4s: "K" }, { T_3: "°R", P_3: "psi", P_4: "psi", gamma: "dimless", T_4s: "°R" })
    }),
    defineRelation({
        id: "eq_actual_brayton_t2a", name: "Actual Compressor Exit Temperature",
        canonicalTex: "T_{2a}=T_1+\\frac{T_{2s}-T_1}{\\eta_c}",
        formula: "T_2a = T_1 + (T_2s - T_1) / eta_c",
        ...systemUnitVariants("T_2a = T_1 + (T_2s - T_1) / eta_c", { T_1: "K", T_2s: "K", eta_c: "dimless", T_2a: "K" }, { T_1: "°R", T_2s: "°R", eta_c: "dimless", T_2a: "°R" }),
        derivation: { title: "Apply compressor isentropic efficiency to the reference state rise",
            nodes: [{ id: "ideal", equationId: "eq_actual_brayton_t2s" }, { id: "actual", equationId: "eq_actual_brayton_t2a" }],
            edges: [{ from: "ideal", to: "actual", operation: "divide ideal temperature rise by compressor efficiency" }] }
    }),
    defineRelation({
        id: "eq_actual_brayton_t4a", name: "Actual Turbine Exit Temperature",
        canonicalTex: "T_{4a}=T_3-\\eta_t(T_3-T_{4s})",
        formula: "T_4a = T_3 - eta_t * (T_3 - T_4s)",
        ...systemUnitVariants("T_4a = T_3 - eta_t * (T_3 - T_4s)", { T_3: "K", T_4s: "K", eta_t: "dimless", T_4a: "K" }, { T_3: "°R", T_4s: "°R", eta_t: "dimless", T_4a: "°R" }),
        derivation: { title: "Apply turbine isentropic efficiency to the reference temperature drop",
            nodes: [{ id: "ideal", equationId: "eq_actual_brayton_t4s" }, { id: "actual", equationId: "eq_actual_brayton_t4a" }],
            edges: [{ from: "ideal", to: "actual", operation: "multiply ideal temperature drop by turbine efficiency" }] }
    }),
    defineRelation({
        id: "eq_actual_brayton_wc", name: "Actual Compressor Specific Work",
        canonicalTex: "w_c=c_p(T_{2a}-T_1)", formula: "w_c = c_p * (T_2a - T_1)",
        ...systemUnitVariants("w_c = c_p * (T_2a - T_1)", { c_p: "kJ/(kg*ΔK)", T_2a: "K", T_1: "K", w_c: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_2a: "°R", T_1: "°R", w_c: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_actual_brayton_wt", name: "Actual Turbine Specific Work",
        canonicalTex: "w_t=c_p(T_3-T_{4a})", formula: "w_t = c_p * (T_3 - T_4a)",
        ...systemUnitVariants("w_t = c_p * (T_3 - T_4a)", { c_p: "kJ/(kg*ΔK)", T_3: "K", T_4a: "K", w_t: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_4a: "°R", w_t: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_actual_brayton_wnet", name: "Actual Net Specific Work",
        canonicalTex: "w_{net}=w_t-w_c", formula: "w_net = w_t - w_c",
        ...systemUnitVariants("w_net = w_t - w_c", { w_t: "kJ/kg", w_c: "kJ/kg", w_net: "kJ/kg" }, { w_t: "Btu/lb_m", w_c: "Btu/lb_m", w_net: "Btu/lb_m" }),
        derivation: { title: "Subtract actual compressor work input from turbine work output",
            nodes: [{ id: "turbine", equationId: "eq_actual_brayton_wt" }, { id: "compressor", equationId: "eq_actual_brayton_wc" },
                { id: "net", equationId: "eq_actual_brayton_wnet" }],
            edges: [{ from: "turbine", to: "net", operation: "subtract compressor work" },
                { from: "compressor", to: "net", operation: "subtract from turbine work" }] }
    }),
    defineRelation({
        id: "eq_actual_brayton_qin", name: "Actual Specific Heat Addition",
        canonicalTex: "q_{in}=c_p(T_3-T_{2a})", formula: "q_in = c_p * (T_3 - T_2a)",
        ...systemUnitVariants("q_in = c_p * (T_3 - T_2a)", { c_p: "kJ/(kg*ΔK)", T_3: "K", T_2a: "K", q_in: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_2a: "°R", q_in: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_actual_brayton_qout", name: "Actual Specific Heat Rejection",
        canonicalTex: "q_{out}=c_p(T_{4a}-T_1)", formula: "q_out = c_p * (T_4a - T_1)",
        ...systemUnitVariants("q_out = c_p * (T_4a - T_1)", { c_p: "kJ/(kg*ΔK)", T_4a: "K", T_1: "K", q_out: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_4a: "°R", T_1: "°R", q_out: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_actual_brayton_eta", name: "Actual Brayton Thermal Efficiency",
        canonicalTex: "\\eta_{th}=\\frac{w_{net}}{q_{in}}", formula: "eta_th = w_net / q_in",
        ...systemUnitVariants("eta_th = w_net / q_in", { w_net: "kJ/kg", q_in: "kJ/kg", eta_th: "dimless" }, { w_net: "Btu/lb_m", q_in: "Btu/lb_m", eta_th: "dimless" })
    }),
    defineRelation({
        id: "eq_actual_brayton_bwr", name: "Back-Work Ratio",
        canonicalTex: "BWR=\\frac{w_c}{w_t}", formula: "back_work_ratio = w_c / w_t",
        ...systemUnitVariants("back_work_ratio = w_c / w_t", { w_c: "kJ/kg", w_t: "kJ/kg", back_work_ratio: "dimless" }, { w_c: "Btu/lb_m", w_t: "Btu/lb_m", back_work_ratio: "dimless" })
    }),
    defineRelation({
        id: "eq_actual_brayton_power", name: "Actual Net Power",
        canonicalTex: "\\dot W_{net}=\\dot m w_{net}", formula: "P_net = m_dot * w_net",
        ...systemUnitVariants("P_net = m_dot * w_net", { m_dot: "kg/s", w_net: "kJ/kg", P_net: "kW" }, { m_dot: "lb_m/s", w_net: "Btu/lb_m", P_net: "Btu/s" })
    })
]);
