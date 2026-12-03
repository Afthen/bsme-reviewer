export type BackwardToleranceLabel = 'pressure' | 'temperature' | 'enthalpy' | 'entropy';
export declare const BACKWARD_REGION4_QUALITY_TOLERANCE = 0.000001;
export declare const BACKWARD_HS_NEWTON_TOLERANCE = 1e-12;
export declare const BACKWARD_PRESSURE_PROPERTY_TEMPERATURE_TOLERANCE = 1e-13;
export declare function fixedTemperatureRootTolerance(property: 'enthalpy' | 'entropy'): number;
export declare function backwardConstraintTolerance(label: BackwardToleranceLabel, expected: number): number;
export declare function region4SaturationPressureTolerance(pressure: number): number;
export declare function backwardSpecificVolumeTolerance(expected: number): number;
