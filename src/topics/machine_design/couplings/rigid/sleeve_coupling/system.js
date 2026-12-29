/**
 * Independent SI/US ground truth for a keyed sleeve (muff) coupling.
 */
import { SLEEVE_COUPLING_VARS_DB } from "@topics/machine_design/couplings/rigid/sleeve_coupling/schema.js";
import { createCouplingBaseState } from "@topics/machine_design/couplings/common/system_base.js";
export function createSleeveCouplingSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const base = createCouplingBaseState({ sys });
    const scale = isUS ? 1 : 1000;
    const D_muff = isUS ? 2.25 : 55.0;
    const d_muff = isUS ? 1.375 : 35.0;
    const J_muff = (Math.PI * (D_muff ** 4 - d_muff ** 4)) / 32;
    const tau_muff = (base.T_des * scale * (D_muff / 2)) / J_muff;
    const F_key_muff = (2 * base.T_des * scale) / d_muff;
    const _u = {
        ...base._u,
        D_muff: isUS ? "in" : "mm",
        d_muff: isUS ? "in" : "mm",
        J_muff: isUS ? "in^4" : "mm^4",
        tau_muff: isUS ? "psi" : "MPa",
        F_key_muff: isUS ? "lb_f" : "N"
    };
    const _names = Object.fromEntries(Object.entries(SLEEVE_COUPLING_VARS_DB).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return { ...base, D_muff, d_muff, J_muff, tau_muff, F_key_muff, _names, _u };
}
