import { Region } from '@vendor/iapws-if97/types.js';
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
import { type FormulationSeamResolution } from '@vendor/iapws-if97/core/formulation-seams.js';
/** Resolve the native saturation/B23 intersection before choosing one inverse region. */
export declare function pressurePropertyBoundaryState(p: number, target: number, property: 'enthalpy' | 'entropy'): BasicProperties | null;
/** Reject proven fixed-pressure envelope violations without classifying interior gaps. */
export declare function assertPressurePropertyEnvelope(p: number, target: number, property: 'enthalpy' | 'entropy'): void;
/** Share the fixed-pressure seam policy between detectors and backward solvers. */
export declare function pressurePropertySeam(p: number, target: number, property: 'enthalpy' | 'entropy'): FormulationSeamResolution | null;
/** Detect region for P-H inputs. */
export declare function detectRegionPH(p: number, h: number): Region | -1;
/** Detect region for P-S inputs. */
export declare function detectRegionPS(p: number, s: number): Region | -1;
