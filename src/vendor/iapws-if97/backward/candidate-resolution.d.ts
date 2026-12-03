import type { FormulationSeamResolution } from '../core/formulation-seams.js';
import { type BasicProperties } from '../types.js';
import { type BackwardConstraint } from './solution-validation.js';
/** Exhaust nearby roots before applying inverse seam and saturation ownership. */
export declare function resolveBackwardCandidates(attempts: readonly (() => BasicProperties | null)[], constraints: readonly BackwardConstraint[], options: {
    solverName: string;
    seam?: FormulationSeamResolution;
}): BasicProperties | null;
