import { solve as solveAny } from './core/solver.js';
// Core solvers
export { solve, solveBasic, solvePT } from './core/solver.js';
export function solvePH(p, h) {
    return solveAny({ mode: 'PH', p, h });
}
export function solvePS(p, s) {
    return solveAny({ mode: 'PS', p, s });
}
export function solveHS(h, s) {
    return solveAny({ mode: 'HS', h, s });
}
export function solveTH(T, h) {
    return solveAny({ mode: 'TH', T, h });
}
export function solveTS(T, s) {
    return solveAny({ mode: 'TS', T, s });
}
export function solvePx(p, x) {
    return solveAny({ mode: 'Px', p, x });
}
export function solveTx(T, x) {
    return solveAny({ mode: 'Tx', T, x });
}
export { Region, IF97Error, AmbiguousStateError, OutOfRangeError, ConvergenceError } from './types.js';
