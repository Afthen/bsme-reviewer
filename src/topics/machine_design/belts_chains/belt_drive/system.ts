import { BELTS_CHAINS_BELT_DRIVE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBeltsChainsBeltDriveSystem({ sys = "SI" }: Opts = {}) {
  const D = 0.25; const n = 1200;
  const v = Math.PI * D * n / 60;
  const P = 15;
  const dT = (P * 1000) / v;
  const _u = { D: "m", n: "rpm", v: "m/s", P: "kW", dT: "N" };
  const values = { D, n, v, P, dT };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BELTS_CHAINS_BELT_DRIVE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
