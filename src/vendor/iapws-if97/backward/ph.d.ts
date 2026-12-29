/**
 * IAPWS-IF97 Backward Equations: P-H → T, v
 *
 * Given pressure and specific enthalpy, compute temperature (and volume for R3).
 * Uses backward equations for initial guess + Newton-Raphson refinement.
 *
 * Reference: IAPWS-IF97 Supplementary Release on Backward Equations
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
export declare function r1BackwardT(p: number, h: number): number;
/** B2bc boundary: h → p, discriminating subregions 2b and 2c.
 *  Ref: IAPWS-IF97, Eq. 20. Check point: h = 3516.004323 → p = 100 MPa. */
export declare function b2bc_H_P(h: number): number;
export declare function r2BackwardT(p: number, h: number): number;
/** B3ab boundary: P → H */
export declare function b3ab_P_to_H(p: number): number;
export declare function r3BackwardPHInitial(p: number, h: number): {
    rho: number;
    T: number;
};
/**
 * Solve for thermodynamic state given P and H.
 * @param p - Pressure [MPa]
 * @param h - Specific enthalpy [kJ/kg]
 */
export declare function solvePH(p: number, h: number): BasicProperties;
