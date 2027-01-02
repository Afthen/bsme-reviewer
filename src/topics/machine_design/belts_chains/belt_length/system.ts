import { BELTS_CHAINS_BELT_LENGTH_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBeltsChainsBeltLengthSystem({ sys = "SI" }: Opts = {}) {
  const D1 = 100; const D2 = 300; const C = 800;
  const L = 2*C + Math.PI*(D1+D2)/2 + Math.pow(D2-D1,2)/(4*C);
  const theta = 180 - (360/Math.PI)*Math.asin((D2-D1)/(2*C));
  const _u = { D1: "mm", D2: "mm", C: "mm", L: "mm", theta: "deg" };
  const values = { D1, D2, C, L, theta };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BELTS_CHAINS_BELT_LENGTH_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
