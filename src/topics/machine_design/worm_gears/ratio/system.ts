import { WORM_GEARS_RATIO_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createWormGearsRatioSystem({ sys = "SI" }: Opts = {}) {
  const Ng = 40; const Nw = 2;
  const m = Ng / Nw;
  const _u = { Ng: "dimless", Nw: "dimless", m: "dimless" };
  const values = { Ng, Nw, m };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(WORM_GEARS_RATIO_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
