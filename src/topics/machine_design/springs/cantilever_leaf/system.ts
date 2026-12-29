/**
 * src/topics/machine_design/springs/cantilever_leaf/system.js
 * Ground truth generator for a graduated-length multi-leaf cantilever spring.
 * The US fixture is transcribed from an unauthenticated public slide reproduction;
 * treat it as illustrative, not as a verified institutional lecture example. The SI
 * fixture is a separate illustrative case, not a unit-converted counterpart of US.
 */

import { CANTILEVER_LEAF_VARS_DB } from "@topics/machine_design/springs/cantilever_leaf/schema.js";
import { convertUnitValue } from "@cas/units/index.js";

import type { SpringNumericSystem, SpringSystemOptions } from "@topics/machine_design/springs/types.js";

export function createCantileverLeafSystem({ sys = "SI" }: SpringSystemOptions = {}): SpringNumericSystem {
  const isUS = sys === "US";

  let F: number, L: number, delta: number, S: number, n_leaves: number, b: number, t: number, E: number, k: number, M: number, I: number, Z: number, SPE: number;
  let _u: Record<string, string>;

  if (isUS) {
    // Illustrative six-leaf US fixture transcribed from an unauthenticated slide reproduction.
    n_leaves = 6;
    L = 13.0; // in
    F = 375.0; // lb
    delta = 1.25; // in
    S = 50000.0; // psi
    E = 30e6; // psi (steel)

    // delta = S*L^2 / (t*E) => t = S*L^2 / (delta*E)
    t = (S * Math.pow(L, 2)) / (delta * E); // 0.22533 in (~0.225 in)
    // S = 6*F*L / (n*b*t^2) => b = 6*F*L / (n*S*t^2)
    b = (6 * F * L) / (n_leaves * S * Math.pow(t, 2)); // ~1.926 in
    k = F / delta; // 300 lb/in
    M = F * L; // lb-in
    I = (n_leaves * b * Math.pow(t, 3)) / 12; // in^4
    Z = I / (t / 2); // in^3
    SPE = 0.5 * F * delta; // in-lb

    _u = {
      F: "lb_f", delta: "in", S: "psi", L: "in",
      b: "in", t: "in", n_leaves: "dimless", E: "psi", k: "lb_f/in",
      SPE: "in-lb", M: "lb-in", I: "in^4", Z: "in^3"
    };
  } else {
    // Separate illustrative SI fixture; it is not the same physical scenario as the US fixture.
    n_leaves = 6;
    L = 350.0; // mm
    F = 1800.0; // N
    S = 350.0; // MPa
    E = 207.0; // GPa = 207000 MPa
    delta = 30.0; // mm

    const E_mmpa = convertUnitValue(E, "GPa", "MPa");
    t = (S * Math.pow(L, 2)) / (delta * E_mmpa); // mm
    b = (6 * F * L) / (n_leaves * S * Math.pow(t, 2)); // mm
    k = F / delta; // N/mm
    M = convertUnitValue(F * L, "N*mm", "N-m"); // N-m
    I = (n_leaves * b * Math.pow(t, 3)) / 12; // mm^4
    Z = I / (t / 2); // mm^3
    SPE = convertUnitValue(0.5 * F * delta, "N*mm", "J"); // J

    _u = {
      F: "N", delta: "mm", S: "MPa", L: "mm",
      b: "mm", t: "mm", n_leaves: "dimless", E: "GPa", k: "N/mm",
      SPE: "J", M: "N-m", I: "mm^4", Z: "mm^3"
    };
  }

  const _names: Record<string, string> = {};
  for (const [key, meta] of Object.entries(CANTILEVER_LEAF_VARS_DB)) {
    _names[key] = meta.nameAliases?.[0] || meta.name;
  }

  return { sys, F, delta, S, L, b, t, n_leaves, E, k, M, I, Z, SPE, _names, _u };
}
