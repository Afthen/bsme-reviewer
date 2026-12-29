/**
 * Ideal Brayton state, work, heat, and performance equations.
 * Absolute state temperatures use K in SI and °R in US.
 */
import { defineRelation, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
export const IDEAL_BRAYTON_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_brayton_ideal_p2", name: "Compressor Exit Pressure",
        canonicalTex: "P_2=P_1r_p", formula: "P_2 = P_1 * r_p",
        ...systemUnitVariants("P_2 = P_1 * r_p", { P_1: "kPa", r_p: "dimless", P_2: "kPa" }, { P_1: "psi", r_p: "dimless", P_2: "psi" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_p3", name: "Constant-Pressure Heat Addition",
        canonicalTex: "P_3=P_2", formula: "P_3 = P_2",
        ...systemUnitVariants("P_3 = P_2", { P_2: "kPa", P_3: "kPa" }, { P_2: "psi", P_3: "psi" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_p4", name: "Constant-Pressure Heat Rejection",
        canonicalTex: "P_4=P_1", formula: "P_4 = P_1",
        ...systemUnitVariants("P_4 = P_1", { P_1: "kPa", P_4: "kPa" }, { P_1: "psi", P_4: "psi" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_t2", name: "Isentropic Compressor Exit Temperature",
        canonicalTex: "T_2=T_1r_p^{(\\gamma-1)/\\gamma}",
        formula: "T_2 = T_1 * (r_p^((gamma - 1) / gamma))",
        ...systemUnitVariants("T_2 = T_1 * (r_p^((gamma - 1) / gamma))", { T_1: "K", r_p: "dimless", gamma: "dimless", T_2: "K" }, { T_1: "°R", r_p: "dimless", gamma: "dimless", T_2: "°R" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_t4", name: "Isentropic Turbine Exit Temperature",
        canonicalTex: "T_4=T_3/r_p^{(\\gamma-1)/\\gamma}",
        formula: "T_4 = T_3 / (r_p^((gamma - 1) / gamma))",
        ...systemUnitVariants("T_4 = T_3 / (r_p^((gamma - 1) / gamma))", { T_3: "K", r_p: "dimless", gamma: "dimless", T_4: "K" }, { T_3: "°R", r_p: "dimless", gamma: "dimless", T_4: "°R" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_wc", name: "Compressor Specific Work",
        canonicalTex: "w_c=c_p(T_2-T_1)", formula: "w_c = c_p * (T_2 - T_1)",
        ...systemUnitVariants("w_c = c_p * (T_2 - T_1)", { c_p: "kJ/(kg*ΔK)", T_2: "K", T_1: "K", w_c: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_2: "°R", T_1: "°R", w_c: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_wt", name: "Turbine Specific Work",
        canonicalTex: "w_t=c_p(T_3-T_4)", formula: "w_t = c_p * (T_3 - T_4)",
        ...systemUnitVariants("w_t = c_p * (T_3 - T_4)", { c_p: "kJ/(kg*ΔK)", T_3: "K", T_4: "K", w_t: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_4: "°R", w_t: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_wnet", name: "Net Specific Work",
        canonicalTex: "w_{net}=w_t-w_c", formula: "w_net = w_t - w_c",
        ...systemUnitVariants("w_net = w_t - w_c", { w_t: "kJ/kg", w_c: "kJ/kg", w_net: "kJ/kg" }, { w_t: "Btu/lb_m", w_c: "Btu/lb_m", w_net: "Btu/lb_m" }),
        derivation: { title: "Subtract compressor work input from turbine work output",
            nodes: [{ id: "turbine", equationId: "eq_brayton_ideal_wt" },
                { id: "compressor", equationId: "eq_brayton_ideal_wc" }, { id: "net", equationId: "eq_brayton_ideal_wnet" }],
            edges: [{ from: "turbine", to: "net", operation: "subtract compressor work" },
                { from: "compressor", to: "net", operation: "subtract from turbine work" }] }
    }),
    defineRelation({
        id: "eq_brayton_ideal_qin", name: "Specific Heat Addition",
        canonicalTex: "q_{in}=c_p(T_3-T_2)", formula: "q_in = c_p * (T_3 - T_2)",
        ...systemUnitVariants("q_in = c_p * (T_3 - T_2)", { c_p: "kJ/(kg*ΔK)", T_3: "K", T_2: "K", q_in: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_2: "°R", q_in: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_qout", name: "Specific Heat Rejection",
        canonicalTex: "q_{out}=c_p(T_4-T_1)", formula: "q_out = c_p * (T_4 - T_1)",
        ...systemUnitVariants("q_out = c_p * (T_4 - T_1)", { c_p: "kJ/(kg*ΔK)", T_4: "K", T_1: "K", q_out: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_4: "°R", T_1: "°R", q_out: "Btu/lb_m" })
    }),
    defineRelation({
        id: "eq_brayton_ideal_eta", name: "Brayton Thermal Efficiency",
        canonicalTex: "\\eta_{th}=\\frac{w_{net}}{q_{in}}", formula: "eta_th = w_net / q_in",
        ...systemUnitVariants("eta_th = w_net / q_in", { w_net: "kJ/kg", q_in: "kJ/kg", eta_th: "dimless" }, { w_net: "Btu/lb_m", q_in: "Btu/lb_m", eta_th: "dimless" }),
        derivation: { title: "Divide net work by heat supplied",
            nodes: [{ id: "net", equationId: "eq_brayton_ideal_wnet" },
                { id: "heat", equationId: "eq_brayton_ideal_qin" }, { id: "efficiency", equationId: "eq_brayton_ideal_eta" }],
            edges: [{ from: "net", to: "efficiency", operation: "divide by heat supplied" },
                { from: "heat", to: "efficiency", operation: "supply the heat-input denominator" }] }
    }),
    defineRelation({
        id: "eq_brayton_ideal_power", name: "Net Cycle Power",
        canonicalTex: "\\dot W_{net}=\\dot m w_{net}", formula: "P_net = m_dot * w_net",
        ...systemUnitVariants("P_net = m_dot * w_net", { m_dot: "kg/s", w_net: "kJ/kg", P_net: "kW" }, { m_dot: "lb_m/s", w_net: "Btu/lb_m", P_net: "Btu/s" })
    })
]);
