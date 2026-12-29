/**
 * Backward equation T,S → state.
 *
 * Returns a state only when temperature and entropy determine it uniquely.
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
/**
 * Solve for full basic thermodynamic state from temperature and entropy.
 *
 * Searches every valid isotherm branch and rejects ambiguous inputs.
 *
 * Temperatures within ±CRITICAL_T_EXCLUSION_BAND of Tc are rejected because
 * the entropy surface is nearly flat there, making pressure recovery unreliable.
 *
 * @param T - Temperature [K]
 * @param s - Specific entropy [kJ/(kg·K)]
 * @returns Basic thermodynamic properties (without transport)
 * @throws {OutOfRangeError} if T is outside [T_MIN, T_MAX]
 * @throws {IF97Error} if T is within the critical exclusion band
 * @throws {AmbiguousStateError} if multiple physical states match T and s
 */
export declare function solveTS(T: number, s: number): BasicProperties;
