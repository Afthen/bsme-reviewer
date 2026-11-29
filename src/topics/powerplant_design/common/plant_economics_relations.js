/**
 * Canonical plant-economics identities shared by load-curve and plant-performance topics.
 */
import { defineRelation } from "../../../core/relation_builder.js";

export const PLANT_ECONOMICS_RELATIONS = Object.freeze([
  defineRelation({
    id: "eq_pe_lf",
    name: "Load Factor",
    canonicalTex: "LF = \\frac{P_{avg}}{P_{max}}",
    formula: "LF = Avg_Load / Max_Load"
  }),
  defineRelation({
    id: "eq_pe_cf",
    name: "Capacity Factor",
    canonicalTex: "CF = \\frac{P_{avg}}{C_{rated}}",
    formula: "CF = Avg_Load / Rated_Cap"
  }),
  defineRelation({
    id: "eq_pe_coincident_peak",
    name: "Coincident Maximum Demand from the Load Curve",
    canonicalTex: "P_{total,max}=P_{max}",
    formula: "P_total_max = Max_Load"
  }),
  defineRelation({
    id: "eq_pe_df",
    name: "Diversity Factor",
    canonicalTex: "DF = \\frac{\\sum P_{max,i}}{P_{total,max}}",
    formula: "DF = Sum_Max_Loads / P_total_max"
  }),
  defineRelation({
    id: "eq_pe_avg",
    name: "Average Load from Energy over the Calendar Period",
    canonicalTex: "P_{avg} = \\frac{E_{total}}{t_{period}}",
    formula: "Avg_Load = E_total / Hours_Period"
  }),
  defineRelation({
    id: "eq_pe_use_factor",
    name: "Use Factor",
    canonicalTex: "UF = \\frac{E_{total}}{C_{rated}t_{op}}",
    formula: "Use_Factor = E_total / (Rated_Cap * Hours_Op)"
  }),
  defineRelation({
    id: "eq_pe_reserve_capacity",
    name: "Reserve Capacity",
    canonicalTex: "P_{reserve} = C_{rated} - P_{max}",
    formula: "Reserve_Cap = Rated_Cap - Max_Load"
  }),
  defineRelation({
    id: "eq_pe_reserve_factor",
    name: "Reserve Factor",
    canonicalTex: "RF = \\frac{C_{rated}}{P_{max}}",
    formula: "Reserve_Factor = Rated_Cap / Max_Load"
  }),
  defineRelation({
    id: "eq_pe_reserve_margin",
    name: "Reserve Margin",
    canonicalTex: "RM = \\frac{P_{reserve}}{P_{max}}",
    formula: "Reserve_Margin = Reserve_Cap / Max_Load"
  }),
  defineRelation({
    id: "eq_pe_demand_factor",
    name: "Demand Factor",
    canonicalTex: "DF_{demand} = \\frac{P_{max}}{P_{connected}}",
    formula: "Demand_Factor = Max_Load / P_connected"
  })
]);
