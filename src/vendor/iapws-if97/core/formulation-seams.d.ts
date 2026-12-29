import type { BasicProperties } from '@vendor/iapws-if97/types.js';
export type FormulationSeam = '13' | '23' | '25';
export interface FormulationSeamPair {
    seam: FormulationSeam;
    pressure: number;
    temperature: number;
    /** Equations on the lower and higher temperature sides at fixed pressure. */
    lower: BasicProperties;
    upper: BasicProperties;
    canonical: BasicProperties;
}
export interface FormulationSeamResolution {
    pair: FormulationSeamPair;
    kind: 'canonical' | 'gap' | 'overlap';
    state: BasicProperties;
    budgets: {
        enthalpy: number;
        entropy: number;
    };
}
export declare function formulationSeamAtPressure(p: number, seam: FormulationSeam): FormulationSeamPair | null;
/** B13/B25 cannot be crossed while retaining an independently supplied temperature. */
export declare function formulationSeamAtTemperature(T: number): FormulationSeamPair | null;
export declare function findPressureSeam(p: number, target: number, property: 'enthalpy' | 'entropy'): FormulationSeamResolution | null;
export declare function matchFixedSeam(pair: FormulationSeamPair, property: 'enthalpy' | 'entropy', target: number, coordinate?: 'pressure' | 'temperature'): FormulationSeamResolution | null;
/** Locate both constraints on one bounded ribbon between independently fitted EOS. */
export declare function findHSSeam(h: number, s: number): FormulationSeamResolution | null;
