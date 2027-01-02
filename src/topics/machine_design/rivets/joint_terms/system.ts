import { RIVETS_JOINT_TERMS_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createRivetsJointTermsSystem({ sys = "SI" }: Opts = {}) {
  const Pj = 150; const Ps = 200;
  const eta = Pj / Ps;
  const _u = { Pj: "kN", Ps: "kN", eta: "dimless" };
  const values = { Pj, Ps, eta };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(RIVETS_JOINT_TERMS_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
