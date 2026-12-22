import { defineRelation } from "../../../../core/relation_builder.js";
export const PIPING_HYDRAULICS_RELATIONS = Object.freeze([
    defineRelation({ id: "eq_pp_pipe_area", name: "Circular Pipe Flow Area", canonicalTex: "A=\\frac{\\pi D^2}{4}", formula: "A = (pi * (D^2)) / 4" }),
    defineRelation({ id: "eq_pp_pipe_velocity", name: "Mean Velocity from Volumetric Flow", canonicalTex: "V=\\frac{Q}{A}", formula: "V = Q / A" }),
    defineRelation({ id: "eq_pp_pipe_reynolds", name: "Pipe Reynolds Number", canonicalTex: "Re=\\frac{\\rho V D}{\\mu}", formula: "Re = (rho * V * D) / mu" }),
    defineRelation({ id: "eq_pp_pipe_major_loss", name: "Darcy-Weisbach Major Head Loss", canonicalTex: "h_f=f_D\\frac{L}{D}\\frac{V^2}{2g}", formula: "h_f = f_D * (L / D) * ((V^2) / (2 * g))" }),
    defineRelation({ id: "eq_pp_pipe_minor_loss", name: "Combined Fitting and Valve Head Loss", canonicalTex: "h_m=K\\frac{V^2}{2g}", formula: "h_m = K_total * ((V^2) / (2 * g))" }),
    defineRelation({ id: "eq_pp_pipe_total_head", name: "Total Pipe-System Head Loss", canonicalTex: "H_L=h_f+h_m", formula: "H_total = h_f + h_m" }),
    defineRelation({ id: "eq_pp_pipe_pump_power", name: "Pump Input Power from Hydraulic Duty", canonicalTex: "P_{pump}=\\frac{\\rho g Q H_L}{\\eta_p}", formula: "P_pump = (rho * g * Q * H_total) / eta_p" })
]);
