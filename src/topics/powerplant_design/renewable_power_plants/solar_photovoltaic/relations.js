/**
 * Photovoltaic input-to-output and energy-yield equations.
 */
import { defineRelation } from "../../../../core/relation_builder.js";
export const SOLAR_PV_RELATIONS = Object.freeze([
  defineRelation({id:"eq_solar_pv_dc_power",name:"PV Array DC Power",
    canonicalTex:"P_{DC}=GA\\eta_{module}",formula:"P_dc = G_solar * A_array * eta_module"}),
  defineRelation({
    id:"eq_solar_pv_ac_power",name:"Delivered AC Power",
    canonicalTex:"P_{AC}=P_{DC}\\eta_{inv}f_{derate}",
    formula:"P_ac = P_dc * eta_inverter * eta_derate",
    derivation:{title:"Apply inverter and balance-of-system conversion factors",
      nodes:[{id:"dc",equationId:"eq_solar_pv_dc_power"},{id:"ac",equationId:"eq_solar_pv_ac_power"}],
      edges:[{from:"dc",to:"ac",operation:"apply inverter efficiency and system derating"}]}
  }),
  defineRelation({id:"eq_solar_pv_energy",name:"PV Energy Yield",
    canonicalTex:"E_{gen}=P_{AC}t_{sun}",formula:"E_gen = P_ac * t_sun"})
]);
