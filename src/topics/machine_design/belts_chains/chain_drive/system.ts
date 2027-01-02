import { BELTS_CHAINS_CHAIN_DRIVE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBeltsChainsChainDriveSystem({ sys = "SI" }: Opts = {}) {
  const p = 12.7; const z = 18; const n = 1200;
  const v = p * z * n / 60000;
  const _u = { p: "mm", z: "dimless", n: "rpm", v: "m/s" };
  const values = { p, z, n, v };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BELTS_CHAINS_CHAIN_DRIVE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
