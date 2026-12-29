/**
 * Independent SI/US ground truth for a bushed-pin flexible coupling.
 * The pin load is shared equally and the pin is treated as a cantilever.
 */
import { BUSHED_PIN_COUPLING_VARS_DB } from "@topics/machine_design/couplings/flexible/bushed_pin_coupling/schema.js";
import { createCouplingBaseState } from "@topics/machine_design/couplings/common/system_base.js";
export function createBushedPinCouplingSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const base = createCouplingBaseState({ sys });
    const scale = isUS ? 1 : 1000;
    const N_pin = 6;
    const D_pc_pin = isUS ? 4.0 : 100.0;
    const r_pin = D_pc_pin / 2;
    const F_pin = (base.T_des * scale) / (N_pin * r_pin);
    const d_pin = isUS ? 0.625 : 16.0;
    const A_pin = (Math.PI * d_pin ** 2) / 4;
    const tau_pin = F_pin / A_pin;
    const e_pin = isUS ? 0.75 : 18.0;
    const M_pin = (F_pin * e_pin) / (isUS ? 1 : 1000);
    const Z_pin = (Math.PI * d_pin ** 3) / 32;
    const sigma_pin = (F_pin * e_pin) / Z_pin;
    const L_bush = isUS ? 1.25 : 30.0;
    const p_bush = F_pin / (d_pin * L_bush);
    const _u = {
        ...base._u,
        N_pin: "dimless", D_pc_pin: isUS ? "in" : "mm", r_pin: isUS ? "in" : "mm",
        F_pin: isUS ? "lb_f" : "N", d_pin: isUS ? "in" : "mm",
        A_pin: isUS ? "in^2" : "mm^2", tau_pin: isUS ? "psi" : "MPa",
        e_pin: isUS ? "in" : "mm", M_pin: isUS ? "lb_f-in" : "N-m",
        Z_pin: isUS ? "in^3" : "mm^3", sigma_pin: isUS ? "psi" : "MPa",
        L_bush: isUS ? "in" : "mm", p_bush: isUS ? "psi" : "MPa"
    };
    const _names = Object.fromEntries(Object.entries(BUSHED_PIN_COUPLING_VARS_DB).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return {
        ...base, N_pin, D_pc_pin, r_pin, F_pin, d_pin, A_pin, tau_pin,
        e_pin, M_pin, Z_pin, sigma_pin, L_bush, p_bush, _names, _u
    };
}
