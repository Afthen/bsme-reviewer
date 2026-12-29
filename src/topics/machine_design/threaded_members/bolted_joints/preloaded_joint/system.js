/**
 * Independent preloaded-joint ground truth (one bolt; axial tension only).
 */
import { PRELOADED_JOINT_VARS_DB } from "@topics/machine_design/threaded_members/bolted_joints/preloaded_joint/schema.js";
export function createPreloadedJointSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    // Same load-sharing model; each branch uses independent native-unit inputs.
    const k_b = isUS ? 1000000 : 200000; // illustrative native-unit stiffness input
    const k_m = isUS ? 4000000 : 800000; // chosen so the example joint stiffness constant is C = 0.2
    const C = k_b / (k_b + k_m);
    const F_i = isUS ? 6700 : 30000; // lb_f or N
    const P = isUS ? 2250 : 10000; // lb_f or N
    const F_b = F_i + C * P;
    const F_m = F_i - (1 - C) * P;
    const P_sep = F_i / (1 - C);
    const A_t = isUS ? 0.38 : 245; // in^2 or mm^2; selected-thread tensile-stress area
    const S_p = isUS ? 87000 : 600; // psi or MPa; illustrative proof strength
    const F_p = S_p * A_t;
    const sigma_b = F_b / A_t;
    const n_p = F_p / F_b;
    const n_sep = P_sep / P;
    const _u = isUS ? {
        k_b: "lb_f/in", k_m: "lb_f/in", C: "dimless",
        F_i: "lb_f", P: "lb_f", F_b: "lb_f", F_m: "lb_f", P_sep: "lb_f",
        A_t: "in^2", S_p: "psi", F_p: "lb_f", sigma_b: "psi",
        n_p: "dimless", n_sep: "dimless"
    } : {
        k_b: "N/mm", k_m: "N/mm", C: "dimless",
        F_i: "N", P: "N", F_b: "N", F_m: "N", P_sep: "N",
        A_t: "mm^2", S_p: "MPa", F_p: "N", sigma_b: "MPa",
        n_p: "dimless", n_sep: "dimless"
    };
    const values = { k_b, k_m, C, F_i, P, F_b, F_m, P_sep, A_t, S_p, F_p, sigma_b, n_p, n_sep };
    const _names = Object.fromEntries(Object.entries(PRELOADED_JOINT_VARS_DB)
        .map(([key, meta]) => [key, meta.nameAliases?.[0] || meta.name]));
    return { sys, ...values, _u, _names };
}
