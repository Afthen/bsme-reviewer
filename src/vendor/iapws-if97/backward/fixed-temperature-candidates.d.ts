import type { BasicProperties } from '@vendor/iapws-if97/types.js';
import { type FixedTemperatureProperty } from '@vendor/iapws-if97/backward/fixed-temperature-solver.js';
/** Return the only physical TH/TS state, or null if unresolved; proven envelope violations throw. */
export declare function uniqueFixedTemperatureState(T: number, target: number, property: FixedTemperatureProperty): BasicProperties | null;
