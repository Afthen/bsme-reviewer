import test from "node:test";
import assert from "node:assert/strict";
import { IF97_REGIONS, STEAM_PROPERTY_UNITS, SteamPropertyError, querySteamState } from "../src/core/physics/steam_properties/index.js";
test("IF97 adapter preserves an official Region 1 compressed-liquid check", () => {
    const state = querySteamState({ mode: "PT", p: 3, T: 300 });
    assert.equal(state.region, IF97_REGIONS.REGION_1);
    assert.equal(state.phase, "compressed-liquid");
    assert.ok(Math.abs(state.enthalpy - 115.331273) < 2e-6);
    assert.ok(Math.abs(state.entropy - 0.392294792) < 2e-9);
    assert.equal(state.quality, null);
    assert.equal(state.saturation, null);
});
test("IF97 adapter resolves a Region 2 superheated-vapor state", () => {
    const state = querySteamState({ mode: "PT", p: 3, T: 573.15 });
    assert.equal(state.region, IF97_REGIONS.REGION_2);
    assert.equal(state.phase, "superheated-vapor");
    assert.ok(Math.abs(state.enthalpy - 2994.35) < 0.02);
    assert.ok(state.entropy > 6);
    assert.equal(state.quality, null);
    // Backward input pairs must recover the same coherent forward state.
    const fromPH = querySteamState({ mode: "PH", p: state.pressure, h: state.enthalpy });
    const fromPS = querySteamState({ mode: "PS", p: state.pressure, s: state.entropy });
    for (const recovered of [fromPH, fromPS]) {
        assert.equal(recovered.region, state.region);
        assert.ok(Math.abs(recovered.temperature - state.temperature) < 1e-7);
        assert.ok(Math.abs(recovered.enthalpy - state.enthalpy) < 1e-7);
        assert.ok(Math.abs(recovered.entropy - state.entropy) < 1e-9);
    }
});
test("IF97 adapter resolves a published Region 3 PT check", () => {
    const state = querySteamState({ mode: "PT", p: 25.5837018, T: 650 });
    assert.equal(state.region, IF97_REGIONS.REGION_3);
    assert.equal(state.phase, "region-3-fluid");
    assert.ok(Number.isFinite(state.specificVolume));
    assert.ok(Number.isFinite(state.enthalpy));
});
test("IF97 adapter resolves Region 4 saturation endpoints and wet-steam quality", () => {
    const liquid = querySteamState({ mode: "Px", p: 1, x: 0 });
    const wet = querySteamState({ mode: "Px", p: 1, x: 0.9 });
    const vapor = querySteamState({ mode: "Tx", T: liquid.temperature, x: 1 });
    assert.equal(liquid.region, IF97_REGIONS.REGION_4);
    assert.equal(liquid.phase, "saturated-liquid");
    assert.equal(liquid.quality, 0);
    assert.ok(Math.abs(liquid.temperature - 453.035632) < 1e-6);
    assert.ok(liquid.saturation.liquid.enthalpy < liquid.saturation.vapor.enthalpy);
    assert.equal(wet.region, IF97_REGIONS.REGION_4);
    assert.equal(wet.phase, "wet-steam");
    assert.ok(Math.abs(wet.quality - 0.9) < 1e-12);
    assert.ok(wet.saturation);
    assert.equal(vapor.region, IF97_REGIONS.REGION_4);
    assert.equal(vapor.phase, "saturated-vapor");
    assert.equal(vapor.quality, 1);
});
test("IF97 adapter recognizes the high-temperature Region 5 envelope", () => {
    const state = querySteamState({ mode: "PT", p: 0.5, T: 1500 });
    assert.equal(state.region, IF97_REGIONS.REGION_5);
    assert.equal(state.phase, "high-temperature-vapor");
});
test("IF97 adapter exposes one normalized SI unit contract", () => {
    assert.deepEqual(STEAM_PROPERTY_UNITS, {
        pressure: "MPa",
        temperature: "K",
        specificVolume: "m^3/kg",
        enthalpy: "kJ/kg",
        entropy: "kJ/(kg*ΔK)",
        internalEnergy: "kJ/kg",
        quality: "dimless"
    });
});
test("IF97 adapter rejects unsupported pairs, malformed inputs, and invalid quality", () => {
    assert.throws(() => querySteamState({ mode: "TH", T: 500, h: 2000 }), error => error instanceof SteamPropertyError && error.code === "unsupported-query");
    assert.throws(() => querySteamState({ mode: "PT", p: Number.NaN, T: 500 }), error => error instanceof SteamPropertyError && error.code === "invalid-query");
    assert.throws(() => querySteamState({ mode: "Px", p: 1, x: 1.1 }), error => error instanceof SteamPropertyError && error.code === "invalid-query");
    assert.throws(() => querySteamState({ mode: "PT", p: 120, T: 300 }), error => error instanceof SteamPropertyError && error.code === "out-of-range");
});
