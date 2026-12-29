/**
 * IAPWS-IF97 Backward Equations: P-S → T, v
 *
 * Reference: IAPWS-IF97 Supplementary Release on Backward Equations
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
export declare function r1BackwardT(p: number, s: number): number;
export declare function r2BackwardT(p: number, s: number): number;
export declare function r3BackwardPSInitial(p: number, s: number): {
    rho: number;
    T: number;
};
/**
 * Solve for thermodynamic state given P and S.
 * @param p - Pressure [MPa]
 * @param s - Specific entropy [kJ/(kg·K)]
 */
export declare function solvePS(p: number, s: number): BasicProperties;
