/**
 * Backward equation T,H → state.
 *
 * Returns a state only when temperature and enthalpy determine it uniquely.
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
/**
 * Solve for full basic thermodynamic state from temperature and enthalpy.
 *
 * Searches every valid isotherm branch and rejects ambiguous inputs.
 *
 * Temperatures within ±CRITICAL_T_EXCLUSION_BAND of Tc are rejected because
 * the enthalpy surface is nearly flat there, making pressure recovery unreliable.
 *
 * @param T - Temperature [K]
 * @param h - Specific enthalpy [kJ/kg]
 * @returns Basic thermodynamic properties (without transport)
 * @throws {OutOfRangeError} if T is outside [T_MIN, T_MAX]
 * @throws {IF97Error} if T is within the critical exclusion band
 * @throws {AmbiguousStateError} if multiple physical states match T and h
 */
export declare function solveTH(T: number, h: number): BasicProperties;
