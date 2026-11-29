/**
 * Wind kinetic-power flux, aerodynamic capture, and electrical conversion equations.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const WIND_POWER_RELATIONS = Object.freeze([
  defineRelation({id:"eq_wind_rotor_area",name:"Rotor Swept Area",
    canonicalTex:"A=\\frac{\\pi D^2}{4}",formula:"A_rotor = pi * (D_rotor^2) / 4"}),
  defineRelation({
    id:"eq_wind_available_power",name:"Available Wind Kinetic Power",
    canonicalTex:"P_{wind}=\\frac{1}{2}\\rho AV^3",
    formula:"P_wind = rho_air * A_rotor * (V_wind^3) / 2",
    derivation:{title:"Evaluate kinetic-energy flux through the rotor swept area",
      nodes:[{id:"area",equationId:"eq_wind_rotor_area"},{id:"power",equationId:"eq_wind_available_power"}],
      edges:[{from:"area",to:"power",operation:"use the rotor swept cross-section"}]}
  }),
  defineRelation({id:"eq_wind_shaft_power",name:"Aerodynamic Shaft Power",
    canonicalTex:"P_{shaft}=C_pP_{wind}",formula:"P_shaft = C_p * P_wind"}),
  defineRelation({
    id:"eq_wind_electrical_power",name:"Electrical Output after Drivetrain and Generator",
    canonicalTex:"P_e=P_{shaft}\\eta_{drive}\\eta_{gen}",
    formula:"P_e = P_shaft * eta_drive * eta_gen",
    derivation:{title:"Apply drivetrain and generator conversion efficiencies",
      nodes:[{id:"shaft",equationId:"eq_wind_shaft_power"},{id:"electric",equationId:"eq_wind_electrical_power"}],
      edges:[{from:"shaft",to:"electric",operation:"apply drivetrain and generator efficiencies"}]}
  }),
  defineRelation({id:"eq_wind_radius",name:"Rotor Radius",canonicalTex:"R=D/2",formula:"R_rotor = D_rotor / 2"}),
  defineRelation({id:"eq_wind_tip_speed_ratio",name:"Tip-Speed Ratio",
    canonicalTex:"\\lambda=\\frac{\\omega R}{V}",formula:"lambda_tip = omega * R_rotor / V_wind"}),
  defineRelation({id:"eq_wind_energy",name:"Electrical Energy over Operating Interval",
    canonicalTex:"E_{gen}=P_et",formula:"E_gen = P_e * t_op"}),
  defineRelation({id:"eq_wind_capacity_factor",name:"Capacity Factor over Operating Interval",
    canonicalTex:"CF=\\frac{E_{gen}}{P_{rated}t}",formula:"CF = E_gen / (P_rated * t_op)"})
]);
