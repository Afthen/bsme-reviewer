/**
 * Independent straight-bevel gear ground truth for intersecting right-angle
 * shafts. The generated face width satisfies b <= min(R/3, 8m).
 */
import { BEVEL_GEAR_VARS_DB } from "./schema.js";
import { convertUnitValue } from "../../../cas/units/index.js";

export function createBevelGearSystem({ sys = null } = {}) {
  const selectedSys = sys || (Math.random() < 0.5 ? "SI" : "US");
  if (selectedSys !== "SI" && selectedSys !== "US") {
    throw new RangeError("Bevel gears support SI and US systems.");
  }
  const isSI = selectedSys === "SI";
  const T_1 = [18, 20, 22, 24, 26, 28, 30][Math.floor(Math.random() * 7)];
  const ratio = [2, 2.5, 3, 4][Math.floor(Math.random() * 4)];
  const T_2 = Math.round(T_1 * ratio);
  const VR = T_2 / T_1;
  const Sigma = 90;
  const delta1Rad = Math.atan(T_1 / T_2);
  const delta2Rad = Math.PI / 2 - delta1Rad;
  const delta1 = convertUnitValue(delta1Rad, "rad", "deg");
  const delta2 = convertUnitValue(delta2Rad, "rad", "deg");
  const phi = 20;
  const phiRad = convertUnitValue(phi, "deg", "rad");
  const n_1 = [600, 900, 1200, 1500, 1800][Math.floor(Math.random() * 5)];
  const n_2 = n_1 / VR;

  let m, P_d, D_P1, D_P2, R, b, D_m1, D_m2, M_t, W_t, W_r, W_a;
  let _u;
  if (isSI) {
    m = [2, 2.5, 3, 4, 5, 6][Math.floor(Math.random() * 6)];
    P_d = convertUnitValue(1 / m, "teeth/mm", "teeth/in");
    D_P1 = m * T_1;
    D_P2 = m * T_2;
    R = D_P1 / (2 * Math.sin(delta1Rad));
    b = Math.min(R / 4, 8 * m);
    D_m1 = convertUnitValue(D_P1 - b * Math.sin(delta1Rad), "mm", "m");
    D_m2 = convertUnitValue(D_P2 - b * Math.sin(delta2Rad), "mm", "m");
    M_t = [60, 80, 100, 120, 160][Math.floor(Math.random() * 5)];
    W_t = (2 * M_t) / D_m1;
    _u = {
      T_1: "teeth", T_2: "teeth", m: "mm", P_d: "teeth/in", D_P1: "mm", D_P2: "mm",
      Sigma: "deg", delta1: "deg", delta2: "deg", R: "mm", b: "mm",
      D_m1: "m", D_m2: "m", n_1: "rpm", n_2: "rpm",
      phi: "deg", M_t: "N*m", W_t: "N", W_r: "N", W_a: "N", VR: "dimless"
    };
  } else {
    P_d = [3, 4, 5, 6, 8, 10][Math.floor(Math.random() * 6)];
    m = convertUnitValue(1 / P_d, "in/teeth", "mm/teeth");
    D_P1 = T_1 / P_d;
    D_P2 = T_2 / P_d;
    R = D_P1 / (2 * Math.sin(delta1Rad));
    b = Math.min(R / 4, convertUnitValue(8 * m, "mm", "in"));
    D_m1 = D_P1 - b * Math.sin(delta1Rad);
    D_m2 = D_P2 - b * Math.sin(delta2Rad);
    M_t = [600, 800, 1000, 1200, 1500][Math.floor(Math.random() * 5)];
    W_t = (2 * M_t) / D_m1;
    _u = {
      T_1: "teeth", T_2: "teeth", m: "mm", P_d: "teeth/in", D_P1: "in", D_P2: "in",
      Sigma: "deg", delta1: "deg", delta2: "deg", R: "in", b: "in",
      D_m1: "in", D_m2: "in", n_1: "rpm", n_2: "rpm",
      phi: "deg", M_t: "lb-in", W_t: "lb", W_r: "lb", W_a: "lb", VR: "dimless"
    };
  }
  W_r = W_t * Math.tan(phiRad) * Math.cos(delta1Rad);
  W_a = W_t * Math.tan(phiRad) * Math.sin(delta1Rad);

  const _names = Object.fromEntries(
    Object.entries(BEVEL_GEAR_VARS_DB).map(([key, meta]) => [key, meta.name])
  );
  return {
    sys: selectedSys, T_1, T_2, m, P_d, D_P1, D_P2, Sigma, delta1, delta2,
    R, b, D_m1, D_m2, VR, n_1, n_2, phi, M_t, W_t, W_r, W_a, _u, _names
  };
}
