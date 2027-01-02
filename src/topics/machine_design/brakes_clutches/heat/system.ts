import { BRAKES_CLUTCHES_HEAT_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBrakesClutchesHeatSystem({ sys = "SI" }: Opts = {}) {
  const I = 5.0; const n = 1200; const t = 4.0;
  const omega = 2*Math.PI*n/60;
  const E = 0.5*I*omega*omega/1000;
  const rate = E/t;
  const _u = { I: "kg-m2", n: "rpm", t: "s", E: "kJ", rate: "kW" };
  const values = { I, n, t, E, rate };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BRAKES_CLUTCHES_HEAT_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
