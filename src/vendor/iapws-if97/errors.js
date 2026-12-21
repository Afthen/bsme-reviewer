import { IF97Error } from './types.js';
export class SaturationEndpointError extends IF97Error {
}
export class NumericalStateError extends IF97Error {
}
export class RegionMismatchError extends IF97Error {
    solverName;
    actualRegion;
    expectedRegion;
    constructor(solverName, actualRegion, expectedRegion) {
        super(`${solverName} produced a PT state in Region ${actualRegion}, not Region ${expectedRegion}`);
        this.solverName = solverName;
        this.actualRegion = actualRegion;
        this.expectedRegion = expectedRegion;
    }
}
