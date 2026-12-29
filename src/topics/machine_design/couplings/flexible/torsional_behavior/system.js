/**
 * Independent synthetic SI/US scenarios for a linearized flexible element.
 * The 25,000 N-m/rad and 20,000 lbf-in/rad stiffness values are hypothetical,
 * not unit-equivalent or sourced catalog data; no operating envelope is claimed.
 * See docs/coupling-model-boundaries.md.
 */
import { FLEXIBLE_TORSION_VARS_DB } from "@topics/machine_design/couplings/flexible/torsional_behavior/schema.js";
import { createCouplingBaseState } from "@topics/machine_design/couplings/common/system_base.js";
export function createFlexibleTorsionSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const base = createCouplingBaseState({ sys });
    const k_tc = isUS ? 20000.0 : 25000.0;
    const theta_twist = base.T_des / k_tc;
    const U_cpl = 0.5 * base.T_des * theta_twist;
    const _u = {
        ...base._u,
        k_tc: isUS ? "lb_f-in/rad" : "N-m/rad",
        theta_twist: "rad",
        U_cpl: isUS ? "lb_f-in" : "J"
    };
    const _names = Object.fromEntries(Object.entries(FLEXIBLE_TORSION_VARS_DB).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return { ...base, k_tc, theta_twist, U_cpl, _names, _u };
}
