import type { BasicProperties } from '@vendor/iapws-if97/types.js';
/** IAPWS SR4-04(2014), Eq. 9. Valid for Region 4 states at T <= 623.15 K. */
export declare function region4BackwardTemperatureHS(h: number, s: number): number;
export declare function tryRegion4HSState(h: number, s: number): BasicProperties | null;
