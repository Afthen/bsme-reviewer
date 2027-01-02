import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  h_f: "Btu/lb_m",
  h_g: "Btu/lb_m",
  h_fg: "Btu/lb_m",
  rho_f: "lb_m/ft^3",
  rho_g: "lb_m/ft^3",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const h_f = 186.70;
  const h_g = 392.66;
  const h_fg = 392.66 - 186.70;
  const rho_f = 1327.13;
  const rho_g = 10.04;
  const rho_ratio = 1327.13 / 10.04;
  return projectTopicSystem(VARS, { h_f, h_g, h_fg, rho_f, rho_g, rho_ratio }, sys, US_UNITS);
}
