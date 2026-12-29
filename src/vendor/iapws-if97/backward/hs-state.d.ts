/** Backward H-S state construction within a selected region or formulation seam. */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
import { Region } from '@vendor/iapws-if97/types.js';
import type { FormulationSeamResolution } from '@vendor/iapws-if97/core/formulation-seams.js';
export declare function r1Phs(h: number, s: number): number;
/** Boundary between Region 2a and Region 2b in h-s plane. */
export declare function b2abBoundary(s: number): number;
export declare function r2aPhs(h: number, s: number): number;
export declare function r2bPhs(h: number, s: number): number;
export declare function r2cPhs(h: number, s: number): number;
export declare function r3aPhs(h: number, s: number): number;
export declare function r3bPhs(h: number, s: number): number;
export declare function solveHSInRegion(h: number, s: number, region: Region | -1, seamInitial?: BasicProperties, validate?: boolean): BasicProperties;
/** Resolve one proven seam identically for the HS solver and detector. */
export declare function solveHSSeam(h: number, s: number, seam: FormulationSeamResolution): BasicProperties | null;
