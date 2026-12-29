import type { Region } from '@vendor/iapws-if97/types.js';
export { detectRegionPT } from '@vendor/iapws-if97/core/region-detector.js';
export { detectRegionPH, detectRegionPS } from '@vendor/iapws-if97/backward/pressure-property-region.js';
export { detectRegionHS } from '@vendor/iapws-if97/backward/hs-region.js';
/**
 * Detect the region only when T and h identify a unique physical state.
 * @returns Region number (1–5) or -1 if no valid state exists
 * @throws {AmbiguousStateError} if multiple physical states match, even in one region
 * @throws {IF97Error} if numerical state construction fails, including near-critical saturation endpoints
 */
export declare function detectRegionTH(T: number, h: number): Region | -1;
/**
 * Detect the region only when T and s identify a unique physical state.
 * @returns Region number (1–5) or -1 if no valid state exists
 * @throws {AmbiguousStateError} if multiple physical states match, even in one region
 * @throws {IF97Error} if numerical state construction fails, including near-critical saturation endpoints
 */
export declare function detectRegionTS(T: number, s: number): Region | -1;
