import { RIVETS_SHEAR_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createRivetsShearSystem({ sys = "SI" }: Opts = {}) {
  const F = 60000; const n = 4; const d = 20;
  const A = Math.PI * d * d / 4;
  const tau = F / (n * A);
  const _u = { F: "N", n: "dimless", d: "mm", tau: "MPa" };
  const values = { F, n, d, tau };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(RIVETS_SHEAR_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
