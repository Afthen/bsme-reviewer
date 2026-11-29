/**
 * Actual Brayton relations: isentropic reference states, component efficiencies,
 * combustor pressure loss, cycle work, and performance.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const ACTUAL_BRAYTON_RELATIONS = Object.freeze([
  defineRelation({id:"eq_actual_brayton_p2",name:"Compressor Exit Pressure",canonicalTex:"P_2=P_1r_p",formula:"P_2 = P_1 * r_p"}),
  defineRelation({id:"eq_actual_brayton_p3",name:"Combustor Pressure Loss",canonicalTex:"P_3=P_2(1-\\Delta p_b)",formula:"P_3 = P_2 * (1 - dp_burner)"}),
  defineRelation({id:"eq_actual_brayton_p4",name:"Turbine Exit Pressure",canonicalTex:"P_4=P_1",formula:"P_4 = P_1"}),
  defineRelation({id:"eq_actual_brayton_t2s",name:"Isentropic Reference Compressor Exit Temperature",
    canonicalTex:"T_{2s}=T_1(P_2/P_1)^{(\\gamma-1)/\\gamma}",
    formula:"T_2s = T_1 * ((P_2 / P_1)^((gamma - 1) / gamma))"}),
  defineRelation({id:"eq_actual_brayton_t4s",name:"Isentropic Reference Turbine Exit Temperature",
    canonicalTex:"T_{4s}=T_3(P_4/P_3)^{(\\gamma-1)/\\gamma}",
    formula:"T_4s = T_3 * ((P_4 / P_3)^((gamma - 1) / gamma))"}),
  defineRelation({
    id:"eq_actual_brayton_t2a",name:"Actual Compressor Exit Temperature",
    canonicalTex:"T_{2a}=T_1+\\frac{T_{2s}-T_1}{\\eta_c}",
    formula:"T_2a = T_1 + (T_2s - T_1) / eta_c",
    derivation:{title:"Apply compressor isentropic efficiency to the reference state rise",
      nodes:[{id:"ideal",equationId:"eq_actual_brayton_t2s"},{id:"actual",equationId:"eq_actual_brayton_t2a"}],
      edges:[{from:"ideal",to:"actual",operation:"divide ideal temperature rise by compressor efficiency"}]}
  }),
  defineRelation({
    id:"eq_actual_brayton_t4a",name:"Actual Turbine Exit Temperature",
    canonicalTex:"T_{4a}=T_3-\\eta_t(T_3-T_{4s})",
    formula:"T_4a = T_3 - eta_t * (T_3 - T_4s)",
    derivation:{title:"Apply turbine isentropic efficiency to the reference temperature drop",
      nodes:[{id:"ideal",equationId:"eq_actual_brayton_t4s"},{id:"actual",equationId:"eq_actual_brayton_t4a"}],
      edges:[{from:"ideal",to:"actual",operation:"multiply ideal temperature drop by turbine efficiency"}]}
  }),
  defineRelation({id:"eq_actual_brayton_wc",name:"Actual Compressor Specific Work",canonicalTex:"w_c=c_p(T_{2a}-T_1)",formula:"w_c = c_p * (T_2a - T_1)"}),
  defineRelation({id:"eq_actual_brayton_wt",name:"Actual Turbine Specific Work",canonicalTex:"w_t=c_p(T_3-T_{4a})",formula:"w_t = c_p * (T_3 - T_4a)"}),
  defineRelation({
    id:"eq_actual_brayton_wnet",name:"Actual Net Specific Work",
    canonicalTex:"w_{net}=w_t-w_c",formula:"w_net = w_t - w_c",
    derivation:{title:"Subtract actual compressor work input from turbine work output",
      nodes:[{id:"turbine",equationId:"eq_actual_brayton_wt"},{id:"compressor",equationId:"eq_actual_brayton_wc"},
        {id:"net",equationId:"eq_actual_brayton_wnet"}],
      edges:[{from:"turbine",to:"net",operation:"subtract compressor work"},
        {from:"compressor",to:"net",operation:"subtract from turbine work"}]}
  }),
  defineRelation({id:"eq_actual_brayton_qin",name:"Actual Specific Heat Addition",canonicalTex:"q_{in}=c_p(T_3-T_{2a})",formula:"q_in = c_p * (T_3 - T_2a)"}),
  defineRelation({id:"eq_actual_brayton_qout",name:"Actual Specific Heat Rejection",canonicalTex:"q_{out}=c_p(T_{4a}-T_1)",formula:"q_out = c_p * (T_4a - T_1)"}),
  defineRelation({id:"eq_actual_brayton_eta",name:"Actual Brayton Thermal Efficiency",canonicalTex:"\\eta_{th}=\\frac{w_{net}}{q_{in}}",formula:"eta_th = w_net / q_in"}),
  defineRelation({id:"eq_actual_brayton_bwr",name:"Back-Work Ratio",canonicalTex:"BWR=\\frac{w_c}{w_t}",formula:"back_work_ratio = w_c / w_t"}),
  defineRelation({id:"eq_actual_brayton_power",name:"Actual Net Power",canonicalTex:"\\dot W_{net}=\\dot m w_{net}",formula:"P_net = m_dot * w_net"})
]);
