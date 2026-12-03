/**
 * IAPWS-IF97 Core Types & Interfaces
 *
 * Type definitions for the IAPWS Industrial Formulation 1997
 * for the Thermodynamic Properties of Water and Steam.
 */
/** IAPWS-IF97 thermodynamic regions */
export declare enum Region {
    /** Subcooled liquid (compressed water) */
    Region1 = 1,
    /** Superheated steam */
    Region2 = 2,
    /** Supercritical fluid */
    Region3 = 3,
    /** Two-phase (wet steam / saturation line, excluding the exact critical point) */
    Region4 = 4,
    /** High-temperature steam (T > 1073.15 K) */
    Region5 = 5
}
/**
 * Complete thermodynamic state of water/steam.
 * All properties use SI-based units consistent with IAPWS-IF97.
 */
export interface SteamState {
    /** IAPWS-IF97 region (1–5) */
    region: Region;
    /** Pressure [MPa] */
    pressure: number;
    /** Temperature [K] */
    temperature: number;
    /** Specific volume [m³/kg] */
    specificVolume: number;
    /** Density [kg/m³] */
    density: number;
    /** Specific internal energy [kJ/kg] */
    internalEnergy: number;
    /** Specific entropy [kJ/(kg·K)] */
    entropy: number;
    /** Specific enthalpy [kJ/kg] */
    enthalpy: number;
    /** Isobaric heat capacity [kJ/(kg·K)] */
    cp: number | null;
    /** Isochoric heat capacity [kJ/(kg·K)] */
    cv: number | null;
    /** Speed of sound [m/s] */
    speedOfSound: number | null;
    /** Vapour quality (0–1), only defined on accepted Region 4 saturation states */
    quality: number | null;
    /** Saturation phases without transport properties, only present for Region 4. */
    saturation?: SaturationEndpoints;
    /** Dynamic viscosity [Pa·s], null for two-phase mixtures */
    viscosity: number | null;
    /** Thermal conductivity [W/(m·K)], null for two-phase mixtures */
    thermalConductivity: number | null;
    /** Surface tension [N/m], only meaningful at saturation */
    surfaceTension: number | null;
    /** Static dielectric constant [dimensionless], null for two-phase mixtures */
    dielectricConstant: number | null;
    /** Ionization constant pKw [dimensionless], null outside released validity range */
    ionizationConstant: number | null;
    /** Isobaric cubic expansion coefficient [1/K] */
    isobaricExpansion: number | null;
    /** Isothermal compressibility [1/MPa] */
    isothermalCompressibility: number | null;
}
/**
 * Core thermodynamic properties computed from a region's fundamental equation.
 * Does not include transport properties (viscosity, conductivity, etc.)
 */
export interface BasicProperties {
    region: Region;
    pressure: number;
    temperature: number;
    specificVolume: number;
    internalEnergy: number;
    entropy: number;
    enthalpy: number;
    cp: number | null;
    cv: number | null;
    speedOfSound: number | null;
    quality: number | null;
    isobaricExpansion: number | null;
    isothermalCompressibility: number | null;
    saturation?: SaturationEndpoints;
}
/** Saturated liquid/vapor EOS states without nested saturation metadata. */
export interface SaturationEndpoints {
    pressure: number;
    temperature: number;
    liquid: Omit<BasicProperties, 'saturation'>;
    vapor: Omit<BasicProperties, 'saturation'>;
}
/** Supported thermodynamic input combinations */
export type InputMode = 'PT' | 'PH' | 'PS' | 'HS' | 'Px' | 'Tx' | 'TH' | 'TS';
type AliasNumberField<Short extends string, Long extends string> = ({
    [K in Short]: number;
} & {
    [K in Long]?: number;
}) | ({
    [K in Short]?: number;
} & {
    [K in Long]: number;
});
/** Input for pressure-temperature calculation */
export type PTInput = {
    mode: 'PT';
} & AliasNumberField<'p', 'pressure'> & AliasNumberField<'T', 'temperature'>;
/** Input for pressure-enthalpy calculation */
export type PHInput = {
    mode: 'PH';
} & AliasNumberField<'p', 'pressure'> & AliasNumberField<'h', 'enthalpy'>;
/** Input for pressure-entropy calculation */
export type PSInput = {
    mode: 'PS';
} & AliasNumberField<'p', 'pressure'> & AliasNumberField<'s', 'entropy'>;
/** Input for enthalpy-entropy calculation */
export type HSInput = {
    mode: 'HS';
} & AliasNumberField<'h', 'enthalpy'> & AliasNumberField<'s', 'entropy'>;
/** Input for pressure-quality (saturation) calculation */
export type PxInput = {
    mode: 'Px';
} & AliasNumberField<'p', 'pressure'> & AliasNumberField<'x', 'quality'>;
/** Input for temperature-quality (saturation) calculation */
export type TxInput = {
    mode: 'Tx';
} & AliasNumberField<'T', 'temperature'> & AliasNumberField<'x', 'quality'>;
/** Input for temperature-enthalpy calculation */
export type THInput = {
    mode: 'TH';
} & AliasNumberField<'T', 'temperature'> & AliasNumberField<'h', 'enthalpy'>;
/** Input for temperature-entropy calculation */
export type TSInput = {
    mode: 'TS';
} & AliasNumberField<'T', 'temperature'> & AliasNumberField<'s', 'entropy'>;
/** Union of all valid inputs */
export type SolveInput = PTInput | PHInput | PSInput | HSInput | PxInput | TxInput | THInput | TSInput;
/**
 * Typed coefficient table for IAPWS polynomial evaluations.
 * Each entry is [I, J, N] where:
 *   - I = pressure exponent
 *   - J = temperature exponent
 *   - N = coefficient value
 */
export type CoefficientTable = readonly (readonly [number, number, number])[];
/** Base error class for all IF97 calculation errors */
export declare class IF97Error extends Error {
    constructor(message: string);
}
/** Thrown when TH or TS inputs identify multiple physical states. */
export declare class AmbiguousStateError extends IF97Error {
    /** Validated basic states in ascending pressure order; order does not imply preference. */
    readonly candidates: readonly BasicProperties[];
    constructor(T: number, value: number, property?: 'enthalpy' | 'entropy', 
    /** Validated basic states in ascending pressure order; order does not imply preference. */
    candidates?: readonly BasicProperties[]);
}
/** Thrown when input values are outside IAPWS-IF97 valid ranges */
export declare class OutOfRangeError extends IF97Error {
    readonly parameter: string;
    readonly value: number;
    readonly min: number;
    readonly max: number;
    constructor(parameter: string, value: number, min: number, max: number);
}
/** Thrown when a numerical solver fails to converge */
export declare class ConvergenceError extends IF97Error {
    readonly solver: string;
    readonly iterations: number;
    constructor(solver: string, iterations: number);
}
export {};
