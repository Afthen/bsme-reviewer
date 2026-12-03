export type Vector2 = readonly [number, number];
export interface Newton2DEvaluation {
    residual: Vector2;
    jacobian: readonly [Vector2, Vector2];
}
export interface DampedNewton2DOptions {
    tolerance?: number;
    maxIterations?: number;
    maxBacktracks?: number;
    isValid?: (point: Vector2) => boolean;
}
export declare function dampedNewton2D(evaluate: (point: Vector2) => Newton2DEvaluation, initial: Vector2, options?: DampedNewton2DOptions): [number, number];
