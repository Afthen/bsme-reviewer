import { defineRelation } from "@core/knowledge/relation_builder.js";
export const PROJECT_STUDY_2_RELATIONS=Object.freeze([
 defineRelation({id:"eq_market_arithmetic_growth",name:"Arithmetic Market Growth Projection",canonicalTex:"D_n=D_0(1+gn)",formula:"Dn = D0 * (1 + g * n)"}),
 defineRelation({id:"eq_market_geometric_growth",name:"Geometric Market Growth Projection",canonicalTex:"D_{n,g}=D_0(1+g)^n",formula:"Dn_geom = D0 * ((1 + g)^n)"}),
 defineRelation({id:"eq_tpc_fixed_capital",name:"Fixed Capital Investment",canonicalTex:"FCI=E+I+C+L",formula:"FCI = E + I + C + L"}),
 defineRelation({id:"eq_tpc_total",name:"Total Project Cost",canonicalTex:"TPC=FCI+WCI",formula:"TPC = FCI + WCI"}),
 defineRelation({id:"eq_equip_six_tenths",name:"Six-Tenths Equipment Cost Scaling",canonicalTex:"C_2=C_1\\left(\\frac{Q_2}{Q_1}\\right)^{0.6}",formula:"C2 = C1 * ((Q2 / Q1)^0.6)"}),
 defineRelation({id:"eq_equip_cost_index",name:"Cost Index Escalation",canonicalTex:"C_{2,i}=C_1\\frac{I_2}{I_1}",formula:"C2_index = C1 * (I2 / I1)"}),
 defineRelation({id:"eq_fin_payback",name:"Simple Payback Period",canonicalTex:"PP=\\frac{I}{A}",formula:"PP = Inv / A"}),
 defineRelation({id:"eq_fin_roi",name:"Return on Investment",canonicalTex:"ROI=\\frac{P}{I}\\times100",formula:"ROI = Profit / Inv"}),
 defineRelation({id:"eq_fin_present_worth",name:"Present Worth of a Uniform Series with Salvage",canonicalTex:"PW=-P+A\\frac{1-(1+i)^{-n}}{i}+S(1+i)^{-n}",formula:"PW = -Inv + A * ((1 - (1 + i)^(-n)) / i) + S * ((1 + i)^(-n))"}),
 defineRelation({id:"eq_fin_break_even",name:"Break-Even Quantity",canonicalTex:"BEP=\\frac{F}{p-v}",formula:"BEP = F / (price - v)"}),
 defineRelation({id:"eq_fin_deferred_annuity",name:"Deferred Annuity Present Worth",canonicalTex:"PW_d=A\\frac{1-(1+i)^{-n}}{i}(1+i)^{-d}",formula:"PW_deferred = A * ((1 - (1 + i)^(-n)) / i) * ((1 + i)^(-d))"}),
 defineRelation({id:"eq_fin_capitalized_cost",name:"Capitalized Cost",canonicalTex:"CC=P+\\frac{A}{i}",formula:"CC = Inv + A / i"}),
 defineRelation({id:"eq_fin_depreciation",name:"Straight-Line Depreciation",canonicalTex:"D=\\frac{P-S}{n}",formula:"D = (Inv - S) / n"}),
 defineRelation({id:"eq_fin_replacement_euac",name:"Equivalent Uniform Annual Cost of Replacement",canonicalTex:"EUAC=P\\frac{i(1+i)^n}{(1+i)^n-1}-S\\frac{i}{(1+i)^n-1}+AOC",formula:"EUAC = Inv * (i * (1 + i)^n / ((1 + i)^n - 1)) - S * (i / ((1 + i)^n - 1)) + AOC"})
]);
