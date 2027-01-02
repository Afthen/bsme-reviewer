import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_prop_latent",
    name: "Latent Heat from Saturation Enthalpies",
    canonicalTex: "h_{fg}=h_g-h_f",
    formula: "h_fg = h_g - h_f",
    ...systemUnitVariants("h_fg = h_g - h_f", {"h_f": "kJ/kg", "h_g": "kJ/kg", "h_fg": "kJ/kg"}, {"h_f": "Btu/lb_m", "h_g": "Btu/lb_m", "h_fg": "Btu/lb_m"})
  }),
  defineRelation({
    id: "eq_refrig_prop_rho_ratio",
    name: "Liquid-to-Vapor Density Ratio",
    canonicalTex: "\\rho_{ratio}=\\frac{\\rho_f}{\\rho_g}",
    formula: "rho_ratio = rho_f / rho_g",
    ...systemUnitVariants("rho_ratio = rho_f / rho_g", {"rho_f": "kg/m^3", "rho_g": "kg/m^3", "rho_ratio": "dimless"}, {"rho_f": "lb_m/ft^3", "rho_g": "lb_m/ft^3", "rho_ratio": "dimless"})
  }),
]);
