/**
 * src/topics/machine_design/shafting/rigidity_torsion/system.js
 * Ground-truth generator for 3-Segment Stepped Shaft Torsional Rigidity vs. Shear Strength.
 */

import { SHAFT_RIGIDITY_TORSION_VARS_DB } from "@topics/machine_design/shafting/rigidity_torsion/schema.js";
import { convertUnitValue } from "@cas/units/index.js";

// User-supplied application reference data. Source marker [2] is retained as
// provided; bibliographic details were not supplied. k values are reference
// metadata only and are not part of the governing equation inventory.
export const SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE = Object.freeze({
  main: Object.freeze({
    id: "main",
    label: "Main",
    description: "Main power-transmitting shafts (heavy shock, large bending, keyways)",
    allowableShearStressPsi: 4000,
    calculatedK: 80.25,
    standardK: 80,
    source: "[2]"
  }),
  line: Object.freeze({
    id: "line",
    label: "Line",
    description: "Lineshafts carrying pulleys (moderate bending)",
    allowableShearStressPsi: 6000,
    calculatedK: 53.5,
    standardK: 53.5,
    source: "[2]"
  }),
  short: Object.freeze({
    id: "short",
    label: "Short",
    description: "Small, short shafts / countershafts (minimal bending, bearings close together)",
    allowableShearStressPsi: 8500,
    calculatedK: 37.76,
    standardK: 38,
    source: "[2]"
  })
});

export type ShaftApplication = keyof typeof SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE;

export interface ShaftRigidityTorsionSystemOptions {
  readonly sys?: "SI" | "US";
  readonly application?: ShaftApplication;
}

export function createShaftRigidityTorsionSystem({ sys = "SI", application = "main" }: ShaftRigidityTorsionSystemOptions = {}) {
  if (sys !== "SI" && sys !== "US") throw new RangeError(`Unsupported shaft system: ${sys}`);
  const applicationData = SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE[application];
  if (!applicationData) throw new RangeError(`Unsupported shaft application: ${application}`);
  const isUS = sys === "US";

  let n_op: number, omega: number, P: number, T: number, G: number;
  let L_1: number, L_2: number, L_3: number, L_tot: number, d_1: number, d_2: number, d_3: number, J_1: number, J_2: number, J_3: number;
  let theta_1: number, theta_2: number, theta_3: number, theta_tot: number, k_t: number, J_eq: number, d_eq: number;
  let theta_allow: number, J_rig: number, d_rig_T: number, tau_allow: number, Z_p_str: number, d_str_T: number, n_theta: number, _u: Record<string, string>;

  n_op = 750.0; // rpm
  omega = convertUnitValue(n_op, "rpm", "rad/s"); // rad/s
  theta_allow = 0.025; // rad (~1.43° across stepped span)

  if (isUS) {
    P = 60.0; // hp
    T = convertUnitValue(convertUnitValue(P, "hp", "W") / omega, "N-m", "lb_f-in"); // lb_f-in
    G = 11500.0; // ksi
    const G_psi = convertUnitValue(G, "ksi", "psi");

    L_1 = 12.0; // in
    L_2 = 20.0; // in
    L_3 = 16.0; // in
    L_tot = L_1 + L_2 + L_3; // 48.0 in

    d_1 = 1.65; // in
    d_2 = 2.05; // in
    d_3 = 1.75; // in
    J_1 = (Math.PI * Math.pow(d_1, 4)) / 32;
    J_2 = (Math.PI * Math.pow(d_2, 4)) / 32;
    J_3 = (Math.PI * Math.pow(d_3, 4)) / 32;

    theta_1 = (T * L_1) / (G_psi * J_1);
    theta_2 = (T * L_2) / (G_psi * J_2);
    theta_3 = (T * L_3) / (G_psi * J_3);
    theta_tot = theta_1 + theta_2 + theta_3;
    k_t = T / theta_tot; // lb_f-in/rad

    J_eq = (T * L_tot) / (G_psi * theta_tot);
    d_eq = Math.pow((32 * J_eq) / Math.PI, 0.25);

    J_rig = (T * L_tot) / (G_psi * theta_allow);
    d_rig_T = Math.pow((32 * J_rig) / Math.PI, 0.25);

    tau_allow = applicationData.allowableShearStressPsi; // psi; source [2]
    Z_p_str = T / tau_allow;
    d_str_T = Math.cbrt((16 * Z_p_str) / Math.PI);
    n_theta = theta_allow / theta_tot;

    _u = {
      n_op: "rpm", omega: "rad/s", P: "hp", T: "lb_f-in", G: "ksi",
      L_1: "in", L_2: "in", L_3: "in", L_tot: "in",
      d_1: "in", d_2: "in", d_3: "in", J_1: "in^4", J_2: "in^4", J_3: "in^4",
      theta_1: "rad", theta_2: "rad", theta_3: "rad", theta_tot: "rad",
      k_t: "lb_f-in/rad", J_eq: "in^4", d_eq: "in",
      theta_allow: "rad", J_rig: "in^4", d_rig_T: "in",
      tau_allow: "psi", Z_p_str: "in^3", d_str_T: "in", n_theta: "dimless"
    };
  } else {
    P = 45.0; // kW
    T = convertUnitValue(P, "kW", "W") / omega; // N-m
    G = 80.0; // GPa
    const G_mpa = convertUnitValue(G, "GPa", "MPa");

    L_1 = 300.0; // mm
    L_2 = 500.0; // mm
    L_3 = 400.0; // mm
    L_tot = L_1 + L_2 + L_3; // 1200.0 mm

    d_1 = 42.0; // mm
    d_2 = 52.0; // mm
    d_3 = 45.0; // mm
    J_1 = (Math.PI * Math.pow(d_1, 4)) / 32;
    J_2 = (Math.PI * Math.pow(d_2, 4)) / 32;
    J_3 = (Math.PI * Math.pow(d_3, 4)) / 32;

    const T_nmm = convertUnitValue(T, "N-m", "N-mm");
    theta_1 = (T_nmm * L_1) / (G_mpa * J_1);
    theta_2 = (T_nmm * L_2) / (G_mpa * J_2);
    theta_3 = (T_nmm * L_3) / (G_mpa * J_3);
    theta_tot = theta_1 + theta_2 + theta_3;
    k_t = T / theta_tot; // N-m/rad

    J_eq = (T_nmm * L_tot) / (G_mpa * theta_tot);
    d_eq = Math.pow((32 * J_eq) / Math.PI, 0.25);

    J_rig = (T_nmm * L_tot) / (G_mpa * theta_allow);
    d_rig_T = Math.pow((32 * J_rig) / Math.PI, 0.25);

    tau_allow = convertUnitValue(applicationData.allowableShearStressPsi, "psi", "MPa"); // source [2]
    Z_p_str = T_nmm / tau_allow; // mm^3
    d_str_T = Math.cbrt((16 * Z_p_str) / Math.PI);
    n_theta = theta_allow / theta_tot;

    _u = {
      n_op: "rpm", omega: "rad/s", P: "kW", T: "N-m", G: "GPa",
      L_1: "mm", L_2: "mm", L_3: "mm", L_tot: "mm",
      d_1: "mm", d_2: "mm", d_3: "mm", J_1: "mm^4", J_2: "mm^4", J_3: "mm^4",
      theta_1: "rad", theta_2: "rad", theta_3: "rad", theta_tot: "rad",
      k_t: "N-m/rad", J_eq: "mm^4", d_eq: "mm",
      theta_allow: "rad", J_rig: "mm^4", d_rig_T: "mm",
      tau_allow: "MPa", Z_p_str: "mm^3", d_str_T: "mm", n_theta: "dimless"
    };
  }

  const _names: Record<string, string> = {};
  for (const [k, meta] of Object.entries(SHAFT_RIGIDITY_TORSION_VARS_DB)) {
    _names[k] = meta.nameAliases?.[0] || meta.name;
  }

  return {
    sys,
    n_op, omega, P, T, G,
    L_1, L_2, L_3, L_tot, d_1, d_2, d_3, J_1, J_2, J_3,
    theta_1, theta_2, theta_3, theta_tot, k_t, J_eq, d_eq,
    theta_allow, J_rig, d_rig_T, tau_allow, Z_p_str, d_str_T, n_theta,
    _names, _u,
    shaft_application: applicationData.id,
    shaft_application_name: applicationData.label,
    shaft_application_description: applicationData.description,
    _applicationReference: {
      calculatedK: applicationData.calculatedK,
      standardK: applicationData.standardK,
      source: applicationData.source
    }
  };
}
