import { IF97Error, type Region } from '@vendor/iapws-if97/types.js';
export declare class SaturationEndpointError extends IF97Error {
}
export declare class NumericalStateError extends IF97Error {
}
export declare class RegionMismatchError extends IF97Error {
    readonly solverName: string;
    readonly actualRegion: Region | -1;
    readonly expectedRegion: Region;
    constructor(solverName: string, actualRegion: Region | -1, expectedRegion: Region);
}
