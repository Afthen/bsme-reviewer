import type { BasicProperties } from '@vendor/iapws-if97/types.js';
import { Region } from '@vendor/iapws-if97/types.js';
export interface HSClassificationCandidate {
    state?: BasicProperties;
}
/**
 * Saturated liquid enthalpy boundary for Region 1 (Eq. 3).
 * h'_1(s)
 */
export declare function h1Sat(s: number): number;
/**
 * Region 1 / Region 3 boundary enthalpy (Eq. 1, B13).
 * h_13(s)
 */
export declare function h13Boundary(s: number): number;
/**
 * Region 3a / Region 4 saturation boundary (Eq. 4).
 * h'_3a(s)
 */
export declare function h3aSat(s: number): number;
/**
 * Region 2ab / Region 4 saturation boundary (Eq. 5).
 * h"_2ab(s)
 */
export declare function h2abSat(s: number): number;
/**
 * Region 2c / Region 3b saturation boundary (Eq. 6).
 * h"_2c3b(s)
 */
export declare function h2c3bSat(s: number): number;
/**
 * Region 2/3 boundary temperature from h,s (Eq. 8).
 * T_B23(h,s)
 */
export declare function tB23hs(h: number, s: number): number;
/**
 * Backward equation P(h,s) for Region 2c (used for R2/R3 discrimination).
 */
export declare function backward2cPhs(h: number, s: number): number;
/** Share HS classification, throwing range errors only for proven envelope violations. */
export declare function classifyRegionHS(h: number, s: number, solved?: HSClassificationCandidate): Region | -1;
/**
 * Detect the IAPWS-IF97 region for given H and S.
 * Implements the zone-based detection from the IAPWS supplementary release.
 *
 * @param h - Specific enthalpy [kJ/kg]
 * @param s - Specific entropy [kJ/(kg·K)]
 * @returns Region number (1–5) or -1 if out of range
 */
export declare function detectRegionHS(h: number, s: number): Region | -1;
