/**
 * Shared helper for T,H and T,S backward solvers.
 *
 * Solves for pressure at fixed temperature by matching a target property
 * (enthalpy or entropy) using a bracketed Newton method.
 */
import type { BasicProperties } from '@vendor/iapws-if97/types.js';
/** Property being inverted against pressure at fixed temperature. */
export type FixedTemperatureProperty = 'enthalpy' | 'entropy';
/**
 * Solve for pressure at fixed temperature by matching a target property value.
 *
 * Evaluates the region equation at the bracket endpoints first (short-circuit
 * if an included endpoint matches), then runs a bracketed Newton iteration driven by
 * the analytic pressure derivative (density derivative for Region 3).
 *
 * @param evaluator  - Region-specific equation returning BasicProperties from (p, T)
 * @param T          - Fixed temperature [K]
 * @param target     - Target property value (enthalpy or entropy)
 * @param lower      - Lower pressure bracket [MPa]
 * @param upper      - Upper pressure bracket [MPa]
 * @param property   - Which property `target` represents
 * @param solverName - Label used in error messages
 */
export declare function solveFixedTemperaturePressure(evaluator: (p: number, T: number) => BasicProperties, T: number, target: number, lower: number, upper: number, property: FixedTemperatureProperty, solverName: string, includeLower?: boolean, includeUpper?: boolean): BasicProperties;
