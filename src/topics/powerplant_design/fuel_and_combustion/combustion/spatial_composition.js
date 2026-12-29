/**
 * Domain-validated recursive process view for C-H-O-S fuel combustion.
 * The canonical combustion system remains the source of all flow and balance values.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import { createProcessFlowSpatialView } from "../../../../core/spatial/spatial_process_view.js";
function close(actual, expected, path, tolerance = 1e-9) {
    if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
        Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * tolerance) {
        throw new RangeError(`Combustion spatial oracle failed [${path}]: ${actual} does not close to ${expected}.`);
    }
}
export function deriveCombustionProcessOracle(system) {
    if (!system || typeof system !== "object")
        throw new TypeError("Combustion process view requires the canonical system.");
    const normalize = (key, unit, dimension) => {
        const sourceUnit = system._u?.[key];
        const rawValue = system[key];
        if (typeof sourceUnit !== "string" || !sourceUnit.trim() || typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
            throw new RangeError(`Combustion field [${key}] requires a finite value and declared unit.`);
        }
        const value = convertUnitValue(rawValue, sourceUnit, unit, dimension);
        if (!Number.isFinite(value))
            throw new RangeError(`Combustion field [${key}] did not normalize to a finite value.`);
        return value;
    };
    const scalar = (key) => {
        const rawValue = system[key];
        if (typeof rawValue !== "number" || !Number.isFinite(rawValue))
            throw new RangeError(`Combustion field [${key}] must be finite.`);
        return rawValue;
    };
    const nFuel = normalize("n_fuel", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nO2St = normalize("n_O2_st", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nO2Act = normalize("n_O2_act", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nN2Act = normalize("n_N2_act", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nCO2 = normalize("n_CO2", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nH2O = normalize("n_H2O", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nSO2 = normalize("n_SO2", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nO2Ex = normalize("n_O2_ex", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nDry = normalize("n_dry", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const nWet = normalize("n_wet", "kmol/s", DIMENSIONS.MOLAR_FLOW);
    const mFuel = normalize("m_f", "kg/s", DIMENSIONS.MASS_FLOW);
    const mAir = normalize("m_air", "kg/s", DIMENSIONS.MASS_FLOW);
    const mFuelMolar = normalize("M_fuel", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mO2 = normalize("M_O2", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mN2 = normalize("M_N2", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mC = normalize("M_C", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mH = normalize("M_H", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mO = normalize("M_O", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const mS = normalize("M_S", "kg/kmol", DIMENSIONS.MOLAR_MASS);
    const xC = scalar("x_C"), xH = scalar("x_H"), xO = scalar("x_O"), xS = scalar("x_S");
    const lambda = scalar("lambda"), nitrogenRatio = scalar("r_N2_O2");
    if ([nFuel, nO2St, nO2Act, nN2Act, nCO2, nH2O, nSO2, nDry, nWet, mFuel, mAir, mFuelMolar, mO2, mN2, mC, mH, mO, mS].some(value => value <= 0) ||
        nO2Ex < 0 || lambda < 1 || nitrogenRatio <= 0 || [xC, xH, xO, xS].some(value => value < 0)) {
        throw new RangeError("Combustion process requires non-negative elemental composition, positive flow/molar-mass data, and non-negative excess oxygen.");
    }
    const oxygenDemand = xC + xH / 4 - xO / 2 + xS;
    if (oxygenDemand <= 0)
        throw new RangeError("Fuel elemental composition must have positive stoichiometric oxygen demand.");
    close(nO2St, nFuel * oxygenDemand, "stoichiometric oxygen demand");
    close(nO2Act, lambda * nO2St, "actual oxygen supply");
    close(nN2Act, nitrogenRatio * nO2Act, "air nitrogen supply");
    close(nCO2, nFuel * xC, "carbon product");
    close(nH2O, nFuel * xH / 2, "hydrogen product");
    close(nSO2, nFuel * xS, "sulfur product");
    close(nO2Ex, nO2Act - nO2St, "excess oxygen");
    close(nDry, nCO2 + nSO2 + nO2Ex + nN2Act, "dry product total");
    close(nWet, nDry + nH2O, "wet product total");
    close(mFuel, nFuel * mFuelMolar, "fuel mass flow");
    const productMass = nCO2 * (mC + 2 * mO) + nH2O * (2 * mH + mO) +
        nSO2 * (mS + 2 * mO) + nO2Ex * mO2 + nN2Act * mN2;
    close(mFuel + mAir, productMass, "independent elemental mass balance");
    const wetFractions = {
        CO2: normalize("y_CO2_wet", "dimless", DIMENSIONS.DIMENSIONLESS),
        H2O: normalize("y_H2O_wet", "dimless", DIMENSIONS.DIMENSIONLESS),
        SO2: normalize("y_SO2_wet", "dimless", DIMENSIONS.DIMENSIONLESS),
        N2: normalize("y_N2_wet", "dimless", DIMENSIONS.DIMENSIONLESS),
        O2: normalize("y_O2_wet", "dimless", DIMENSIONS.DIMENSIONLESS)
    };
    close(Object.values(wetFractions).reduce((sum, value) => sum + value, 0), 1, "wet product mole-fraction closure");
    for (const [species, flow] of [["CO2", nCO2], ["H2O", nH2O], ["SO2", nSO2], ["N2", nN2Act], ["O2", nO2Ex]]) {
        close(wetFractions[species], flow / nWet, `wet mole fraction ${species}`);
    }
    return Object.freeze({
        nFuel, nO2St, nO2Act, nN2Act, nCO2, nH2O, nSO2, nO2Ex, nDry, nWet,
        mFuel, mAir, productMass, wetFractions, oxygenDemand,
        wetProductSpecies: Object.freeze(["CO2", "H2O", "SO2", "N2", "O2"])
    });
}
export function createCombustionRecursiveSpatialView(system, { configuration = {} } = {}) {
    const oracle = deriveCombustionProcessOracle(system);
    const view = createProcessFlowSpatialView({
        id: "combustion-process-flow",
        representationId: "process.fuel-combustion",
        validation: {
            status: "valid",
            validatorId: "powerplant.combustion.elemental-and-mass-balance",
            version: "1"
        },
        title: "Fuel combustion and wet flue-gas process",
        description: "Fuel and combustion air enter a combustor; the outlet is a wet flue-gas mixture whose species flows satisfy the canonical C-H-O-S elemental balance.",
        caption: "Schematic topology only. Product composition is a wet-basis mixture; dry-basis fractions are distinct quantities.",
        nodes: [
            {
                id: "fuel",
                label: "Fuel feed",
                kind: "fuel-stream",
                order: 10,
                size: { width: 112, height: 48 },
                ports: [{ id: "out", typeId: "fuel.molar-flow", direction: "out" }]
            },
            {
                id: "air",
                label: "Combustion air",
                kind: "air-stream",
                order: 20,
                size: { width: 124, height: 48 },
                ports: [{ id: "out", typeId: "air.molar-flow", direction: "out" }]
            },
            {
                id: "combustor",
                label: "Combustor",
                kind: "combustion-chamber",
                order: 30,
                size: { width: 136, height: 72 },
                ports: [
                    { id: "fuel-in", typeId: "fuel.molar-flow", direction: "in" },
                    { id: "air-in", typeId: "air.molar-flow", direction: "in" },
                    { id: "products-out", typeId: "wet-flue-gas.molar-flow", direction: "out" }
                ]
            },
            {
                id: "wet-products",
                label: "Wet flue gas: CO₂, H₂O, SO₂, N₂, O₂",
                kind: "wet-flue-gas-stream",
                order: 40,
                size: { width: 180, height: 64 },
                ports: [{ id: "in", typeId: "wet-flue-gas.molar-flow", direction: "in" }]
            }
        ],
        edges: [
            { id: "fuel-to-combustor", from: { instanceId: "fuel", portId: "out" }, to: { instanceId: "combustor", portId: "fuel-in" } },
            { id: "air-to-combustor", from: { instanceId: "air", portId: "out" }, to: { instanceId: "combustor", portId: "air-in" } },
            { id: "combustor-to-wet-products", from: { instanceId: "combustor", portId: "products-out" }, to: { instanceId: "wet-products", portId: "in" } }
        ],
        configuration
    });
    return Object.freeze({ ...view, oracle });
}
