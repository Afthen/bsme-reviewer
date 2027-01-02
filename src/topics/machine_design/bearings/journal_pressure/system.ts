import { BEARINGS_JOURNAL_PRESSURE_VARS_DB } from "./schema.js";
type UnitSystem = "SI" | "US";
interface Opts { readonly sys?: UnitSystem; }
export function createBearingsJournalPressureSystem({ sys = "SI" }: Opts = {}) {
  const W = 8000; const L = 60; const d = 50;
  const pb = W / (L * d);
  const _u = { W: "N", L: "mm", d: "mm", pb: "MPa" };
  const values = { W, L, d, pb };
  const _names: Readonly<Record<string, string>> = Object.fromEntries(
    Object.entries(BEARINGS_JOURNAL_PRESSURE_VARS_DB).map(([k, m]) => [k, (m as {nameAliases?:string[];name?:string}).nameAliases?.[0] ?? (m as {name?:string}).name ?? k])
  );
  return { sys, ...values, _u, _names };
}
