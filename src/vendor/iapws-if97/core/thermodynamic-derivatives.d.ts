import type { BasicProperties } from '@vendor/iapws-if97/types.js';
export interface GibbsPropertyDerivatives {
    dhDp: number;
    dhDT: number;
    dsDp: number;
    dsDT: number;
}
export interface HelmholtzPropertyDerivatives {
    dpDrho: number;
    dpDT: number;
    dhDrho: number;
    dhDT: number;
    dsDrho: number;
    dsDT: number;
}
export declare function gibbsPropertyDerivatives(state: BasicProperties): GibbsPropertyDerivatives;
export declare function helmholtzPropertyDerivatives(state: BasicProperties, rho: number): HelmholtzPropertyDerivatives;
