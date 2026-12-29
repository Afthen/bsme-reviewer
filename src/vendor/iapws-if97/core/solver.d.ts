/**
 * Main IF97 solve dispatcher.
 * Computes basic or full thermodynamic states.
 */
import type { BasicProperties, SteamState, SolveInput } from '@vendor/iapws-if97/types.js';
/**
 * Solve for full thermodynamic state given pressure [MPa] and temperature [K].
 */
export declare function solvePT(p: number, T: number): SteamState;
/**
 * Compute basic thermodynamic properties from any supported input pair.
 * Accepts either shorthand or long-form input field names, without transport enrichment.
 */
export declare function solveBasic(input: SolveInput): BasicProperties;
/** Compute the full thermodynamic state, including transport properties. */
export declare function solve(input: SolveInput): SteamState;
