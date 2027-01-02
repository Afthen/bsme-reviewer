import { BRAKES_CLUTCHES_BRAKE_TORQUE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBrakesClutchesBrakeTorqueSystem({ sys = "SI" }: Opts = {}) {
  const mu = 0.35; const F = 2000; const ro = 150; const ri = 100;
  const rm = (ro + ri) / 2 / 1000;
  const T = mu * F * rm;
  const _u = { mu: "dimless", F: "N", ro: "mm", ri: "mm", T: "N-m" };
  const values = { mu, F, ro, ri, T };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BRAKES_CLUTCHES_BRAKE_TORQUE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
