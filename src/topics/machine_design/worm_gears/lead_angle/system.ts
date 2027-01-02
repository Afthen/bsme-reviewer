import { WORM_GEARS_LEAD_ANGLE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createWormGearsLeadAngleSystem({ sys = "SI" }: Opts = {}) {
  const z1 = 2; const m = 5; const dw = 50;
  const l = z1 * Math.PI * m;
  const tanLambda = l / (Math.PI * dw);
  const lambda = Math.atan(tanLambda) * 180 / Math.PI;
  const _u = { z1: "dimless", m: "mm", dw: "mm", lambda: "deg" };
  const values = { z1, m, dw, lambda };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(WORM_GEARS_LEAD_ANGLE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k]));
  return { sys, ...values, _u, _names };
}
