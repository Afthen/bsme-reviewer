import type { FormulationSeamResolution } from '@vendor/iapws-if97/core/formulation-seams.js';
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
import { IF97Error, Region } from '@vendor/iapws-if97/types.js';
export interface BackwardConstraint {
    label: 'pressure' | 'temperature' | 'enthalpy' | 'entropy';
    expected: number;
    tolerance?: number;
}
export interface BackwardValidationOptions {
    solverName: string;
    expectedRegion?: Region;
    seam?: FormulationSeamResolution;
}
/** Inspect a candidate without moving it across a formulation or domain boundary. */
export declare function backwardCandidateError(state: BasicProperties, constraints: readonly BackwardConstraint[], options: BackwardValidationOptions): IF97Error | null;
export declare function normalizeBackwardState(state: BasicProperties, constraints: readonly BackwardConstraint[], solverName: string): BasicProperties;
export declare function validateBackwardState(state: BasicProperties, constraints: readonly BackwardConstraint[], options: BackwardValidationOptions): BasicProperties;
export declare function validateRegion3PTReconstruction(state: BasicProperties, solverName: string): BasicProperties;
