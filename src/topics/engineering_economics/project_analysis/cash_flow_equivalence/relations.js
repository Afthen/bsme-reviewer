import { defineRelation } from "../../../../core/knowledge/relation_builder.js";
export const CASH_FLOW_RELATIONS = Object.freeze([
    defineRelation({ id: "eq_eco_future_worth", name: "Future Worth of a Single Present Amount", canonicalTex: "F=P(1+i)^n", formula: "F = P * ((1 + i)^n)" }),
    defineRelation({ id: "eq_eco_annual_worth", name: "Equivalent Uniform Annual Capital Recovery", canonicalTex: "A=P\\frac{i(1+i)^n}{(1+i)^n-1}", formula: "A_annual = (P * i * ((1 + i)^n)) / (((1 + i)^n) - 1)" }),
    defineRelation({ id: "eq_eco_straight_line_depreciation", name: "Annual Straight-Line Depreciation", canonicalTex: "D=\\frac{P-S}{n}", formula: "D_annual = (P - S) / n" }),
    defineRelation({ id: "eq_eco_book_value", name: "Book Value after Straight-Line Depreciation", canonicalTex: "BV=P-Dn", formula: "BV = P - D_annual * n" }),
    defineRelation({ id: "eq_eco_net_present_worth", name: "Net Present Worth", canonicalTex: "NPV=PW_B-P", formula: "NPV = PV_benefits - P" })
]);
