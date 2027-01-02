import { BEARINGS_BACKWARD_SIZING_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBearingsBackwardSizingSystem({ sys = "SI" }: Opts = {}) {
  const P = 2.5; const n = 1200; const L10h = 5000;
  const L10 = (60 * n * L10h) / 1e6;
  const Creq = P * Math.pow(L10, 1/3);
  const _u = { P: "kN", n: "rpm", L10h: "h", L10: "million rev", Creq: "kN" };
  const values = { P, n, L10h, L10, Creq };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(
    Object.entries(BEARINGS_BACKWARD_SIZING_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k])
  );
  return { sys, ...values, _u, _names };
}
