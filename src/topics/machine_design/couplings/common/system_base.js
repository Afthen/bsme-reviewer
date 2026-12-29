/**
 * Two independent synthetic operating scenarios, not paired SI/US projections.
 * SI uses 20 kW; US uses 25 hp. K_s=1.25 is illustrative, not a sourced
 * application factor or a universal design recommendation. See docs/coupling-model-boundaries.md.
 */
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
export function createCouplingBaseState({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const n_op = 1200.0;
    const omega = convertUnitValue(n_op, "rpm", "rad/s");
    const P = isUS ? 25.0 : 20.0;
    const power_W = convertUnitValue(P, isUS ? "hp" : "kW", "W");
    const T = isUS
        ? convertUnitValue(P, "hp", "lb_f-in/s") / omega
        : power_W / omega;
    const K_s = 1.25;
    const T_des = K_s * T;
    const _u = {
        n_op: "rpm", omega: "rad/s", P: isUS ? "hp" : "kW",
        T: isUS ? "lb_f-in" : "N-m", K_s: "dimless",
        T_des: isUS ? "lb_f-in" : "N-m"
    };
    const _names = Object.fromEntries(Object.entries(COUPLING_BASE_VARS).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return { sys, n_op, omega, P, T, K_s, T_des, _names, _u };
}
