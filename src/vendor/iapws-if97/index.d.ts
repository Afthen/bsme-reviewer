/**
 * iapws-if97 — IAPWS-IF97 Steam/Water Properties Library
 *
 * Public API exports.
 */
import type { SteamState } from '@vendor/iapws-if97/types.js';
export { solve, solveBasic, solvePT } from '@vendor/iapws-if97/core/solver.js';
export declare function solvePH(p: number, h: number): SteamState;
export declare function solvePS(p: number, s: number): SteamState;
export declare function solveHS(h: number, s: number): SteamState;
export declare function solveTH(T: number, h: number): SteamState;
export declare function solveTS(T: number, s: number): SteamState;
export declare function solvePx(p: number, x: number): SteamState;
export declare function solveTx(T: number, x: number): SteamState;
export type { BasicProperties, SaturationEndpoints, SteamState, SolveInput } from '@vendor/iapws-if97/types.js';
export { Region, IF97Error, AmbiguousStateError, OutOfRangeError, ConvergenceError } from '@vendor/iapws-if97/types.js';
