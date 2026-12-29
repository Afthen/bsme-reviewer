/**
 * First-law equations for one explicit plant boundary.
 * Gross generation is an exit; auxiliary consumption is subtracted afterward
 * to obtain net export and is not double-counted as a plant energy loss.
 */
import { defineRelation } from "@core/knowledge/relation_builder.js";
import { PP_FUEL_ENERGY_RATE } from "@topics/powerplant_design/common/physical_relations.js";
export const POWERPLANT_ENERGY_BALANCE_RELATIONS = Object.freeze([
    PP_FUEL_ENERGY_RATE,
    defineRelation({
        id: "eq_plant_first_law_balance", name: "Plant First-Law Energy Balance",
        canonicalTex: "\\dot Q_f=\\dot W_{gross}+\\dot Q_{cond}+\\dot Q_{stack}+\\dot Q_{other}",
        formula: "Q_f = P_gross + Q_cond + Q_stack + Q_other",
        derivation: { title: "Account for the energy-rate exits from the chosen plant boundary",
            nodes: [{ id: "fuel", equationId: "eq_base_powerplant_fuel_energy_rate" },
                { id: "balance", equationId: "eq_plant_first_law_balance" }],
            edges: [{ from: "fuel", to: "balance", operation: "balance fuel input against gross power and heat exits" }] }
    }),
    defineRelation({ id: "eq_plant_net_power", name: "Net Plant Power",
        canonicalTex: "\\dot W_{net}=\\dot W_{gross}-\\dot W_{aux}", formula: "P_net = P_gross - P_aux" }),
    defineRelation({ id: "eq_plant_gross_efficiency", name: "Gross Plant Thermal Efficiency",
        canonicalTex: "\\eta_{gross}=\\frac{\\dot W_{gross}}{\\dot Q_f}", formula: "eta_gross = P_gross / Q_f" }),
    defineRelation({
        id: "eq_plant_net_efficiency", name: "Net Plant Thermal Efficiency",
        canonicalTex: "\\eta_{net}=\\frac{\\dot W_{net}}{\\dot Q_f}", formula: "eta_net = P_net / Q_f",
        derivation: { title: "Calculate net thermal efficiency after auxiliary consumption",
            nodes: [{ id: "net", equationId: "eq_plant_net_power" },
                { id: "fuel", equationId: "eq_base_powerplant_fuel_energy_rate" },
                { id: "efficiency", equationId: "eq_plant_net_efficiency" }],
            edges: [{ from: "net", to: "efficiency", operation: "divide net export by fuel energy input" },
                { from: "fuel", to: "efficiency", operation: "supply fuel energy-rate denominator" }] }
    })
]);
