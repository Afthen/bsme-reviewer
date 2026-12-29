import { type BasicProperties } from '@vendor/iapws-if97/types.js';
import type { FixedTemperatureProperty } from '@vendor/iapws-if97/backward/fixed-temperature-solver.js';
/** Share one isotherm's coefficients while keeping each pressure interval separate. */
export declare function createFixedTemperatureStationaryPressureFinder(T: number, property: FixedTemperatureProperty): (lowerState: BasicProperties, upperState: BasicProperties) => number[];
