/**
 * Historical ASA B17C-1927 transmission shafting ground truth.
 *
 * Both requested output systems use the same SI calculation path. The selected
 * scenario retains its own material and loading inputs; US inputs are converted
 * to SI before the code equations are evaluated, then the completed state is
 * projected to the requested representation.
 */
import { SHAFT_ASME_VARS_DB } from "@topics/machine_design/shafting/asme_design/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    P: "hp", T: "lb_f-in", M_h: "lb_f-in", M_v: "lb_f-in", M: "lb_f-in",
    S_y: "psi", S_ut: "psi", S_sy_lim: "psi", S_s0: "psi", S_s: "psi",
    M_f: "lb_f-in", T_f: "lb_f-in", T_e: "lb_f-in", M_e: "lb_f-in",
    Z_p: "in^3", d: "in", d_o: "in", d_i: "in",
    tau_nom: "psi", sigma_nom: "psi"
});
export function createShaftAsmeSystem({ sys = "SI" } = {}) {
    const n_op = 1150.0; // rpm
    const omega = convertUnitValue(n_op, "rpm", "rad/s");
    const C_m = 1.5;
    const C_t = 1.0;
    const k_key = 0.75;
    const k_d = 0.5;
    // Keep the existing scenario-specific inputs, but normalize them at the
    // boundary so all code equations below are evaluated in canonical SI.
    const source = sys === "US"
        ? {
            S_ut: convertUnitValue(91000.0, "psi", "MPa"),
            S_y: convertUnitValue(77000.0, "psi", "MPa"),
            M_h: convertUnitValue(3000.0, "lb_f-in", "N-m"),
            M_v: convertUnitValue(4000.0, "lb_f-in", "N-m"),
            T: convertUnitValue(6500.0, "lb_f-in", "N-m")
        }
        : {
            S_ut: 625.0, // MPa
            S_y: 530.0, // MPa
            M_h: 360.0, // N-m
            M_v: 480.0, // N-m
            T: 750.0 // N-m
        };
    const { S_ut, S_y, M_h, M_v, T } = source;
    const S_sy_lim = 0.30 * S_y;
    const S_s0 = Math.min(S_sy_lim, 0.18 * S_ut);
    const S_s = k_key * S_s0;
    const M = Math.hypot(M_h, M_v);
    const P = convertUnitValue(T * omega, "N-m/s", "kW");
    const M_f = C_m * M;
    const T_f = C_t * T;
    const T_e = Math.hypot(M_f, T_f);
    const M_e = 0.5 * (M_f + T_e);
    const Z_p = convertUnitValue(T_e / S_s, "N-m/MPa", "mm^3");
    const d = Math.cbrt((16 * Z_p) / Math.PI);
    const d_o = d / Math.cbrt(1 - Math.pow(k_d, 4));
    const d_i = k_d * d_o;
    const tau_nom = convertUnitValue(T, "N-m", "N-mm") / Z_p;
    const sigma_nom = (32 * convertUnitValue(M, "N-m", "N-mm")) / (Math.PI * Math.pow(d, 3));
    return projectTopicSystem(SHAFT_ASME_VARS_DB, {
        n_op, omega, P, T, M_h, M_v, M,
        S_y, S_ut, S_sy_lim, S_s0, k_key, S_s,
        C_m, C_t, M_f, T_f, T_e, M_e, Z_p, d, d_o, d_i, k_d,
        tau_nom, sigma_nom
    }, sys, US_UNITS);
}
