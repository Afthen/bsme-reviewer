import { BEARINGS_RATING_LIFE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBearingsRatingLifeSystem({ sys = "SI" }: Opts = {}) {
  const C = 14.8; const P = 2.96; const p = 3; const n = 1500;
  const L10 = Math.pow(C / P, p);
  const L10h = (1e6 / (60 * n)) * L10;
  const _u = { C: "kN", P: "kN", p: "dimless", n: "rpm", L10: "million rev", L10h: "h" };
  const values = { C, P, p, n, L10, L10h };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(
    Object.entries(BEARINGS_RATING_LIFE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k])
  );
  return { sys, ...values, _u, _names };
}
