import { createProcessFlowSpatialView } from "../../../../core/spatial/spatial_process_view.js";
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
function normalize(system, key) {
    const rawValue = system?.[key];
    const unit = system?._u?.[key];
    if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || typeof unit !== "string" || !unit.trim()) {
        throw new RangeError(`Energy-balance field [${key}] requires a finite value and declared unit.`);
    }
    const value = convertUnitValue(rawValue, unit, "kW", DIMENSIONS.POWER);
    if (!Number.isFinite(value))
        throw new RangeError(`Energy-balance field [${key}] did not normalize to kW.`);
    return value;
}
function close(actual, expected, path) {
    if (!Number.isFinite(actual) || !Number.isFinite(expected) ||
        Math.abs(actual - expected) > Math.max(1, Math.abs(actual), Math.abs(expected)) * 1e-9) {
        throw new RangeError(`Powerplant boundary oracle failed [${path}]: ${actual} does not close to ${expected}.`);
    }
}
export function derivePowerplantEnergyBoundaryOracle(system) {
    const fuel = normalize(system, "Q_f");
    const gross = normalize(system, "P_gross");
    const auxiliary = normalize(system, "P_aux");
    const net = normalize(system, "P_net");
    const condenser = normalize(system, "Q_cond");
    const stack = normalize(system, "Q_stack");
    const other = normalize(system, "Q_other");
    close(fuel, gross + condenser + stack + other, "plant-boundary first law");
    close(net, gross - auxiliary, "downstream auxiliary allocation");
    if (gross <= 0 || auxiliary < 0 || auxiliary >= gross || [condenser, stack, other].some(value => value < 0)) {
        throw new RangeError("Plant energy rates must be nonnegative and auxiliary power must remain below gross generation.");
    }
    return Object.freeze({ fuel, gross, auxiliary, net, condenser, stack, other, boundaryResidual: fuel - gross - condenser - stack - other });
}
export function createPowerplantEnergyBalanceRecursiveSpatialView(system, { configuration = {} } = {}) {
    const oracle = derivePowerplantEnergyBoundaryOracle(system);
    const view = createProcessFlowSpatialView({
        id: "powerplant-energy-balance-boundary",
        representationId: "process.powerplant-energy-boundary",
        validation: { status: "valid", validatorId: "powerplant.energy-rate.boundary-and-net-allocation", version: "1" },
        title: "Powerplant first-law energy-rate balance",
        description: "Fuel energy enters the plant control volume. Gross generation, condenser rejection, stack loss, and other losses leave the boundary. Auxiliary use is allocated downstream from gross generation to determine net export.",
        caption: `Q_f = P_gross + Q_cond + Q_stack + Q_other = ${oracle.fuel.toFixed(1)} kW. P_net = P_gross − P_aux = ${oracle.net.toFixed(1)} kW. Auxiliary use is not counted twice as a boundary loss.`,
        nodes: [
            { id: "fuel", label: "Fuel energy input Q_f", kind: "energy-source", order: 10, size: { width: 154, height: 58 }, ports: [{ id: "out", typeId: "energy.rate", direction: "out" }] },
            { id: "plant", label: "Plant control volume", kind: "plant-boundary", order: 20, size: { width: 170, height: 78 }, ports: [
                    { id: "fuel-in", typeId: "energy.rate", direction: "in" },
                    { id: "gross-out", typeId: "energy.rate", direction: "out" },
                    { id: "condenser-out", typeId: "energy.rate", direction: "out" },
                    { id: "stack-out", typeId: "energy.rate", direction: "out" },
                    { id: "other-out", typeId: "energy.rate", direction: "out" }
                ] },
            { id: "gross", label: "Gross generation P_gross", kind: "gross-electric-output", order: 30, size: { width: 166, height: 60 }, ports: [
                    { id: "in", typeId: "energy.rate", direction: "in" },
                    { id: "aux-out", typeId: "energy.rate", direction: "out" },
                    { id: "net-out", typeId: "energy.rate", direction: "out" }
                ] },
            { id: "condenser", label: "Condenser rejection Q_cond", kind: "condenser-heat-loss", order: 31, size: { width: 166, height: 58 }, ports: [{ id: "in", typeId: "energy.rate", direction: "in" }] },
            { id: "stack", label: "Stack loss Q_stack", kind: "stack-heat-loss", order: 32, size: { width: 146, height: 58 }, ports: [{ id: "in", typeId: "energy.rate", direction: "in" }] },
            { id: "other", label: "Other losses Q_other", kind: "other-heat-loss", order: 33, size: { width: 146, height: 58 }, ports: [{ id: "in", typeId: "energy.rate", direction: "in" }] },
            { id: "auxiliary", label: "Auxiliary load P_aux", kind: "auxiliary-electric-load", order: 40, size: { width: 146, height: 58 }, ports: [{ id: "in", typeId: "energy.rate", direction: "in" }] },
            { id: "net-export", label: "Net export P_net", kind: "net-electric-export", order: 41, size: { width: 146, height: 58 }, ports: [{ id: "in", typeId: "energy.rate", direction: "in" }] }
        ],
        edges: [
            { id: "fuel-to-plant", from: { instanceId: "fuel", portId: "out" }, to: { instanceId: "plant", portId: "fuel-in" } },
            { id: "plant-to-gross", from: { instanceId: "plant", portId: "gross-out" }, to: { instanceId: "gross", portId: "in" } },
            { id: "plant-to-condenser", from: { instanceId: "plant", portId: "condenser-out" }, to: { instanceId: "condenser", portId: "in" } },
            { id: "plant-to-stack", from: { instanceId: "plant", portId: "stack-out" }, to: { instanceId: "stack", portId: "in" } },
            { id: "plant-to-other", from: { instanceId: "plant", portId: "other-out" }, to: { instanceId: "other", portId: "in" } },
            { id: "gross-to-auxiliary", from: { instanceId: "gross", portId: "aux-out" }, to: { instanceId: "auxiliary", portId: "in" } },
            { id: "gross-to-net-export", from: { instanceId: "gross", portId: "net-out" }, to: { instanceId: "net-export", portId: "in" } }
        ],
        configuration
    });
    return Object.freeze({ ...view, oracle });
}
