import type { FormulationSeamResolution } from '@vendor/iapws-if97/core/formulation-seams.js';
import { type BasicProperties } from '@vendor/iapws-if97/types.js';
import { type BackwardConstraint } from '@vendor/iapws-if97/backward/solution-validation.js';
/** Exhaust nearby roots before applying inverse seam and saturation ownership. */
export declare function resolveBackwardCandidates(attempts: readonly (() => BasicProperties | null)[], constraints: readonly BackwardConstraint[], options: {
    solverName: string;
    seam?: FormulationSeamResolution;
}): BasicProperties | null;
