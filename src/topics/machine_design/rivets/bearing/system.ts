import { RIVETS_BEARING_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createRivetsBearingSystem({ sys = "SI" }: Opts = {}) {
  const F = 60000; const n = 4; const d = 20; const t = 12;
  const sigmab = F / (n * d * t);
  const _u = { F: "N", n: "dimless", d: "mm", t: "mm", sigmab: "MPa" };
  const values = { F, n, d, t, sigmab };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(RIVETS_BEARING_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
