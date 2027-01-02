import { BRAKES_CLUTCHES_CLUTCH_TORQUE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBrakesClutchesClutchTorqueSystem({ sys = "SI" }: Opts = {}) {
  const mu = 0.35; const F = 2000; const ro = 0.15; const ri = 0.10;
  const term = (Math.pow(ro,3)-Math.pow(ri,3))/(Math.pow(ro,2)-Math.pow(ri,2));
  const T = (2/3)*mu*F*term;
  const _u = { mu: "dimless", F: "N", ro: "m", ri: "m", T: "N-m" };
  const values = { mu, F, ro, ri, T };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BRAKES_CLUTCHES_CLUTCH_TORQUE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
