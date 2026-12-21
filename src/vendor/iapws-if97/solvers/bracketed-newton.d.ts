/** Configuration for the bracketed Newton solver. */
export interface BracketedNewtonOptions {
    /** Bracket-width tolerance scaled by max(1, |x|), also the default residual tolerance (default 1e-9). */
    tolerance?: number;
    /** Tolerance on |f(x)| (defaults to tolerance); 0 requires exact zero or bracket convergence. */
    residualTolerance?: number;
    /** Maximum number of iterations (default 100) */
    maxIterations?: number;
    /** Relative step size for central-difference derivative (default 1e-6) */
    derivativeStep?: number;
    /** Optional analytical derivative. */
    derivative?: (x: number) => number;
}
/**
 * Find a root of f(x) = 0 within the bracket [lower, upper].
 *
 * Each iteration attempts a Newton step using the supplied analytical derivative,
 * or a central difference when none is supplied. If the Newton candidate falls
 * outside the current bracket, or two iterations fail to halve its width,
 * a bisection step is used instead.
 *
 * @param f            - Continuous function whose root is sought
 * @param lower        - Lower bound of the bracket
 * @param upper        - Upper bound of the bracket
 * @param initialGuess - Optional starting point (must lie within bracket)
 * @param options      - Solver configuration
 * @returns A root satisfying the residual tolerance or bracket-width convergence criterion
 * @throws {ConvergenceError} if the bracket signs are the same or max iterations exceeded
 */
export declare function bracketedNewton(f: (x: number) => number, lower: number, upper: number, initialGuess?: number, options?: BracketedNewtonOptions): number;
