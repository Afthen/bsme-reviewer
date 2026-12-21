/**
 * Fixed assumptions for the illustrative cooling-tower exercise.
 *
 * Drift fraction is a synthetic scenario input, not a universal tower value.
 * A real design must use the selected tower/drift-eliminator manufacturer's
 * guaranteed drift rate at the stated operating conditions.
 *
 * Liquid-water properties are fixed at the 25 °C, 0.1 MPa reference point
 * from IAPWS SR6-08(2011), Table 8 (298.15 K sample point):
 * rho = 997.047013 kg/m^3; cp = 4181.44618 J/(kg K).
 * The exercise holds these values constant over its narrow operating range;
 * temperature-dependent property evaluation is outside this model's scope.
 */
export const COOLING_TOWER_SYNTHETIC_ASSUMPTIONS = Object.freeze({
    driftFractionPercent: 0.2,
    waterReferenceTemperatureC: 25,
    waterDensityKgPerM3: 997.047013,
    waterSpecificHeatKJPerKgK: 4.18144618
});
