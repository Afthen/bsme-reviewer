import { Region } from '@vendor/iapws-if97/types.js';
/**
 * Detect the IAPWS-IF97 region for given P and T.
 * @returns Region number (1–5) or -1 if out of range
 */
export declare function detectRegionPT(p: number, T: number): Region | -1;
export declare function nativeSaturationTemperatureBracket(p: number): readonly [number, number];
/** Invert the native B23 boundary; rounded Eq. (6) cannot determine PT ownership. */
export declare function nativeB23TemperatureBracket(p: number): readonly [number, number];
