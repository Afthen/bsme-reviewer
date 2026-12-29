/**
 * Independent SI/US ground truth for a rigid flange coupling.
 * Equal bolt-load sharing and nominal elastic stress formulas are assumed.
 */
import { FLANGE_COUPLING_VARS_DB } from "@topics/machine_design/couplings/rigid/flange_coupling/schema.js";
import { createCouplingBaseState } from "@topics/machine_design/couplings/common/system_base.js";
export function createFlangeCouplingSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const base = createCouplingBaseState({ sys });
    const { T_des } = base;
    const N_b = 6;
    const D_pc_f = isUS ? 4.75 : 120.0;
    const r_b_f = D_pc_f / 2;
    const scale = isUS ? 1 : 1000;
    const F_b = (T_des * scale) / (N_b * r_b_f);
    const d_b = isUS ? 0.375 : 10.0;
    const A_b = (Math.PI * d_b ** 2) / 4;
    const tau_b = F_b / A_b;
    const D_h = isUS ? 2.1 : 55.0;
    const d_sh = isUS ? 1.375 : 35.0;
    const J_h = (Math.PI * (D_h ** 4 - d_sh ** 4)) / 32;
    const tau_h = (T_des * scale * (D_h / 2)) / J_h;
    const t_f = isUS ? 0.5 : 12.0;
    const tau_f = (2 * T_des * scale) / (Math.PI * D_h ** 2 * t_f);
    const F_key = (2 * T_des * scale) / d_sh;
    const _u = {
        ...base._u, N_b: "dimless",
        D_pc_f: isUS ? "in" : "mm", r_b_f: isUS ? "in" : "mm",
        F_b: isUS ? "lb_f" : "N", d_b: isUS ? "in" : "mm",
        A_b: isUS ? "in^2" : "mm^2", tau_b: isUS ? "psi" : "MPa",
        D_h: isUS ? "in" : "mm", d_sh: isUS ? "in" : "mm",
        J_h: isUS ? "in^4" : "mm^4", tau_h: isUS ? "psi" : "MPa",
        t_f: isUS ? "in" : "mm", tau_f: isUS ? "psi" : "MPa",
        F_key: isUS ? "lb_f" : "N"
    };
    const _names = Object.fromEntries(Object.entries(FLANGE_COUPLING_VARS_DB).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return {
        ...base, N_b, D_pc_f, r_b_f, F_b, d_b, A_b, tau_b,
        D_h, d_sh, J_h, tau_h, t_f, tau_f, F_key, _names, _u
    };
}
