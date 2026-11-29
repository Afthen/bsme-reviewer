/**
 * Ideal Brayton state, work, heat, and performance equations.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const IDEAL_BRAYTON_RELATIONS = Object.freeze([
  defineRelation({id:"eq_brayton_ideal_p2",name:"Compressor Exit Pressure",canonicalTex:"P_2=P_1r_p",formula:"P_2 = P_1 * r_p"}),
  defineRelation({id:"eq_brayton_ideal_p3",name:"Constant-Pressure Heat Addition",canonicalTex:"P_3=P_2",formula:"P_3 = P_2"}),
  defineRelation({id:"eq_brayton_ideal_p4",name:"Constant-Pressure Heat Rejection",canonicalTex:"P_4=P_1",formula:"P_4 = P_1"}),
  defineRelation({id:"eq_brayton_ideal_t2",name:"Isentropic Compressor Exit Temperature",
    canonicalTex:"T_2=T_1r_p^{(\\gamma-1)/\\gamma}",
    formula:"T_2 = T_1 * (r_p^((gamma - 1) / gamma))"}),
  defineRelation({id:"eq_brayton_ideal_t4",name:"Isentropic Turbine Exit Temperature",
    canonicalTex:"T_4=T_3/r_p^{(\\gamma-1)/\\gamma}",
    formula:"T_4 = T_3 / (r_p^((gamma - 1) / gamma))"}),
  defineRelation({id:"eq_brayton_ideal_wc",name:"Compressor Specific Work",
    canonicalTex:"w_c=c_p(T_2-T_1)",formula:"w_c = c_p * (T_2 - T_1)"}),
  defineRelation({id:"eq_brayton_ideal_wt",name:"Turbine Specific Work",
    canonicalTex:"w_t=c_p(T_3-T_4)",formula:"w_t = c_p * (T_3 - T_4)"}),
  defineRelation({
    id:"eq_brayton_ideal_wnet",name:"Net Specific Work",
    canonicalTex:"w_{net}=w_t-w_c",formula:"w_net = w_t - w_c",
    derivation:{title:"Subtract compressor work input from turbine work output",
      nodes:[{id:"turbine",equationId:"eq_brayton_ideal_wt"},
        {id:"compressor",equationId:"eq_brayton_ideal_wc"},{id:"net",equationId:"eq_brayton_ideal_wnet"}],
      edges:[{from:"turbine",to:"net",operation:"subtract compressor work"},
        {from:"compressor",to:"net",operation:"subtract from turbine work"}]}
  }),
  defineRelation({id:"eq_brayton_ideal_qin",name:"Specific Heat Addition",
    canonicalTex:"q_{in}=c_p(T_3-T_2)",formula:"q_in = c_p * (T_3 - T_2)"}),
  defineRelation({id:"eq_brayton_ideal_qout",name:"Specific Heat Rejection",
    canonicalTex:"q_{out}=c_p(T_4-T_1)",formula:"q_out = c_p * (T_4 - T_1)"}),
  defineRelation({
    id:"eq_brayton_ideal_eta",name:"Brayton Thermal Efficiency",
    canonicalTex:"\\eta_{th}=\\frac{w_{net}}{q_{in}}",formula:"eta_th = w_net / q_in",
    derivation:{title:"Divide net work by heat supplied",
      nodes:[{id:"net",equationId:"eq_brayton_ideal_wnet"},
        {id:"heat",equationId:"eq_brayton_ideal_qin"},{id:"efficiency",equationId:"eq_brayton_ideal_eta"}],
      edges:[{from:"net",to:"efficiency",operation:"divide by heat supplied"},
        {from:"heat",to:"efficiency",operation:"supply the heat-input denominator"}]}
  }),
  defineRelation({id:"eq_brayton_ideal_power",name:"Net Cycle Power",
    canonicalTex:"\\dot W_{net}=\\dot m w_{net}",formula:"P_net = m_dot * w_net"})
]);
