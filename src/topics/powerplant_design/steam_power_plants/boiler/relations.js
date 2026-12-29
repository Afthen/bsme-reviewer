/**
 * Boiler performance equations; fuel input and stream enthalpy rise are shared identities.
 */
import { defineRelation } from "@core/knowledge/relation_builder.js";
import { PP_FUEL_ENERGY_RATE, PP_FLOW_ENERGY_RATE } from "@topics/powerplant_design/common/physical_relations.js";
const boilerHorsepowerUnits = {
    formula: "BHP_boiler = Q_flow",
    requiredUnits: { Q_flow: "kW", BHP_boiler: "kW" },
    variants: {
        SI: { formula: "BHP_boiler = Q_flow", requiredUnits: { Q_flow: "kW", BHP_boiler: "kW" } },
        US: { formula: "BHP_boiler = Q_flow", requiredUnits: { Q_flow: "Btu/s", BHP_boiler: "Btu/s" } }
    }
};
export const BOILER_RELATIONS = Object.freeze([
    PP_FUEL_ENERGY_RATE,
    PP_FLOW_ENERGY_RATE,
    defineRelation({ id: "eq_boiler_fee", name: "Factor of Equivalent Evaporation",
        canonicalTex: "FEE=\\frac{h_{out}-h_{in}}{h_{fg,ref}}",
        formula: "FEE = (h_out - h_in) / h_fg_ref" }),
    defineRelation({
        id: "eq_boiler_equivalent_evaporation", name: "Equivalent Evaporation Rate",
        canonicalTex: "\\dot m_{eq}=\\dot m_{flow}FEE",
        formula: "E_eq = m_flow * FEE",
        derivation: { title: "Convert actual steam flow to the reference evaporation condition",
            nodes: [{ id: "fee", equationId: "eq_boiler_fee" }, { id: "equivalent", equationId: "eq_boiler_equivalent_evaporation" }],
            edges: [{ from: "fee", to: "equivalent", operation: "multiply actual steam flow by equivalent evaporation factor" }] }
    }),
    defineRelation({
        id: "eq_boiler_horsepower", name: "Boiler Horsepower Rating",
        canonicalTex: "BHP_{boiler}=\\dot Q_{flow}",
        ...boilerHorsepowerUnits
    }),
    defineRelation({
        id: "eq_boiler_efficiency", name: "Direct Boiler Thermal Efficiency",
        canonicalTex: "\\eta_B=\\frac{\\dot Q_{flow}}{\\dot Q_f}",
        formula: "eta_B = Q_flow / Q_f",
        derivation: { title: "Compare useful steam energy-rate increase with fuel energy input",
            nodes: [{ id: "fuel", equationId: "eq_base_powerplant_fuel_energy_rate" },
                { id: "steam", equationId: "eq_base_powerplant_flow_energy_rate" },
                { id: "efficiency", equationId: "eq_boiler_efficiency" }],
            edges: [{ from: "fuel", to: "efficiency", operation: "divide useful output by fuel input" },
                { from: "steam", to: "efficiency", operation: "use the useful steam enthalpy-rate increase" }] }
    })
]);
