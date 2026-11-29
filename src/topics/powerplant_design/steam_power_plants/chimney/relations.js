/**
 * Chimney buoyancy, ideal-gas density, continuity, and flow-loss relationships.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const CHIMNEY_RELATIONS = Object.freeze([
  defineRelation({id:"eq_chimney_gas_density",name:"Flue-Gas Density",
    canonicalTex:"\\rho_g=\\frac{P_{atm}}{R_gT_g}",formula:"rho_gas = P_atm / (R_g * T_gas)"}),
  defineRelation({id:"eq_chimney_air_density",name:"Ambient-Air Density",
    canonicalTex:"\\rho_a=\\frac{P_{atm}}{R_aT_a}",formula:"rho_air = P_atm / (R_air * T_air)"}),
  defineRelation({id:"eq_chimney_area",name:"Chimney Flow Area",
    canonicalTex:"A=\\frac{\\pi D^2}{4}",formula:"A_chimney = pi * (d_chimney^2) / 4"}),
  defineRelation({id:"eq_chimney_velocity",name:"Flue-Gas Mean Velocity",
    canonicalTex:"V_g=\\frac{\\dot m_g}{\\rho_gA}",formula:"V_gas = m_gas / (rho_gas * A_chimney)"}),
  defineRelation({
    id:"eq_chimney_theoretical_draft",name:"Theoretical Natural Draft",
    canonicalTex:"P_{draft}=gH(\\rho_a-\\rho_g)",
    formula:"P_draft = g * h_chimney * (rho_air - rho_gas)",
    derivation:{title:"Buoyancy pressure difference between ambient air and hot flue gas",
      nodes:[{id:"air",equationId:"eq_chimney_air_density"},
        {id:"gas",equationId:"eq_chimney_gas_density"},
        {id:"draft",equationId:"eq_chimney_theoretical_draft"}],
      edges:[{from:"air",to:"draft",operation:"compare ambient-air density"},
        {from:"gas",to:"draft",operation:"subtract flue-gas density"}]}
  }),
  defineRelation({
    id:"eq_chimney_pressure_loss",name:"Friction and Minor-Loss Pressure Drop",
    canonicalTex:"\\Delta P_{loss}=\\left(f\\frac{L}{D}+K\\right)\\frac{\\rho_gV_g^2}{2}",
    formula:"P_loss = (f * L_chimney / d_chimney + K_total) * rho_gas * (V_gas^2) / 2",
    derivation:{title:"Calculate resistance from gas velocity and total loss coefficient",
      nodes:[{id:"area",equationId:"eq_chimney_area"},
        {id:"velocity",equationId:"eq_chimney_velocity"},
        {id:"loss",equationId:"eq_chimney_pressure_loss"}],
      edges:[{from:"area",to:"loss",operation:"provide flow area for continuity"},
        {from:"velocity",to:"loss",operation:"evaluate velocity pressure"}]}
  }),
  defineRelation({
    id:"eq_chimney_available_draft",name:"Available Draft",
    canonicalTex:"P_{available}=P_{draft}-\\Delta P_{loss}",
    formula:"P_available = P_draft - P_loss",
    derivation:{title:"Subtract modeled flow losses from theoretical buoyancy draft",
      nodes:[{id:"draft",equationId:"eq_chimney_theoretical_draft"},
        {id:"loss",equationId:"eq_chimney_pressure_loss"},
        {id:"available",equationId:"eq_chimney_available_draft"}],
      edges:[{from:"draft",to:"available",operation:"subtract total flow loss"},
        {from:"loss",to:"available",operation:"subtract from theoretical draft"}]}
  })
]);
