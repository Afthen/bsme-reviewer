import { WORM_GEARS_EFFICIENCY_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createWormGearsEfficiencySystem({ sys = "SI" }: Opts = {}) {
  const lambdaDeg = 11.3; const mu = 0.05;
  const lambda = lambdaDeg * Math.PI / 180;
  const phi = Math.atan(mu);
  const eta = Math.tan(lambda) / Math.tan(lambda + phi);
  const _u = { lambda: "deg", mu: "dimless", eta: "dimless" };
  const values = { lambda: lambdaDeg, mu, eta };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(WORM_GEARS_EFFICIENCY_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
