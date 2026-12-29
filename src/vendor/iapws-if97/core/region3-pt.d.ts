/**
 * Region 3 P,T → BasicProperties solver.
 *
 * Region 3 is formulated as f(ρ, T), so a pressure target requires
 * iterating on density. This module provides that inversion.
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
/**
 * Solve for the Region 3 state at a target pressure and temperature.
 *
 * Newton-Raphson on p(ρ, T) − p_target = 0 using the analytic derivative
 * (∂p/∂ρ)_T = 1 / (ρ κ_T).
 *
 * @param p    - Target pressure [MPa]
 * @param T    - Temperature [K]
 * @param rho0 - Initial density guess [kg/m³]
 * @returns Basic thermodynamic properties at the converged density
 */
export declare function solveRegion3StateAtPressure(p: number, T: number, rho0: number, pressureLow?: number): BasicProperties;
/**
 * Compute Region 3 basic properties from pressure and temperature.
 *
 * Uses the IAPWS-IF97 sub-region volume correlations for an initial density
 * guess, then refines with Newton-Raphson on p(ρ, T) − p_target = 0.
 *
 * @param p - Pressure [MPa]
 * @param T - Temperature [K]
 * @returns Basic thermodynamic properties for the Region 3 state
 * @throws {IF97Error} if the density solve does not converge
 */
export declare function solveRegion3PTBasic(p: number, T: number): BasicProperties;
