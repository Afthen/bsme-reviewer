/**
 * Load-curve identities and plant operating ratios.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const VARIABLE_LOADS_RELATIONS = Object.freeze([
  defineRelation({id:"eq_load_period_1_energy",name:"Energy in Load Period 1",canonicalTex:"E_1=P_1t_1",formula:"E_1 = P_1 * t_1"}),
  defineRelation({id:"eq_load_period_2_energy",name:"Energy in Load Period 2",canonicalTex:"E_2=P_2t_2",formula:"E_2 = P_2 * t_2"}),
  defineRelation({id:"eq_load_period_3_energy",name:"Energy in Load Period 3",canonicalTex:"E_3=P_3t_3",formula:"E_3 = P_3 * t_3"}),
  defineRelation({
    id:"eq_load_total_energy",name:"Total Energy from the Load Curve",
    canonicalTex:"E_{total}=E_1+E_2+E_3",formula:"E_total = E_1 + E_2 + E_3",
    derivation:{title:"Integrate the piecewise-constant load curve",
      nodes:[
        {id:"p1",equationId:"eq_load_period_1_energy"},
        {id:"p2",equationId:"eq_load_period_2_energy"},
        {id:"p3",equationId:"eq_load_period_3_energy"},
        {id:"total",equationId:"eq_load_total_energy"}
      ],
      edges:[
        {from:"p1",to:"total",operation:"sum interval energy"},
        {from:"p2",to:"total",operation:"sum interval energy"},
        {from:"p3",to:"total",operation:"sum interval energy"}
      ]}
  }),
  defineRelation({id:"eq_load_total_time",name:"Total Load-Curve Duration",canonicalTex:"t_{total}=t_1+t_2+t_3",formula:"t_total = t_1 + t_2 + t_3"}),
  defineRelation({
    id:"eq_load_average",name:"Average Load from Generated Energy",
    canonicalTex:"P_{avg}=\\frac{E_{total}}{t_{total}}",formula:"P_avg = E_total / t_total",
    derivation:{title:"Average power is energy divided by the same operating period",
      nodes:[
        {id:"energy",equationId:"eq_load_total_energy"},
        {id:"duration",equationId:"eq_load_total_time"},
        {id:"average",equationId:"eq_load_average"}
      ],
      edges:[
        {from:"energy",to:"average",operation:"divide energy by total duration"},
        {from:"duration",to:"average",operation:"define the averaging interval"}
      ]}
  }),
  defineRelation({id:"eq_load_factor",name:"Load Factor",canonicalTex:"LF=\\frac{P_{avg}}{P_{max}}",formula:"LF = P_avg / P_max"}),
  defineRelation({id:"eq_load_capacity_factor",name:"Capacity Factor",canonicalTex:"CF=\\frac{E_{total}}{P_{rated}t_{total}}",formula:"CF = E_total / (P_rated * t_total)"}),
  defineRelation({id:"eq_load_reserve",name:"Reserve Capacity",canonicalTex:"P_{reserve}=P_{rated}-P_{max}",formula:"P_reserve = P_rated - P_max"}),
  defineRelation({id:"eq_load_reserve_margin",name:"Reserve Margin",canonicalTex:"RM=\\frac{P_{reserve}}{P_{max}}",formula:"reserve_margin = P_reserve / P_max"}),
  defineRelation({id:"eq_load_demand_factor",name:"Demand Factor",canonicalTex:"DF_{demand}=\\frac{P_{max}}{P_{connected}}",formula:"demand_factor = P_max / P_connected"}),
  defineRelation({id:"eq_load_diversity_factor",name:"Diversity Factor",canonicalTex:"DF=\\frac{\\sum P_{max,i}}{P_{max}}",formula:"diversity_factor = sum_individual_max / P_max"})
]);
