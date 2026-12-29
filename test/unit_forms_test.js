/**
 * Unit dial form navigation and selection regressions.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getUnitAtomBag } from "../src/cas/units/index.js";
import { getCategories, chipsFromUnit, composeUnit, canComposeUnit } from "../src/core/physics/unit_catalog.js";
import { getFormLadder, getSlotVariants, chipText } from "../src/core/physics/unit_forms.js";
import { createDialModel, slotCounts } from "../src/ui/unit/unit_dial_model.js";
const sideOf = unit => chipsFromUnit(unit);
const contractOf = unit => getUnitAtomBag(unit);
const ladderUnits = unit => {
    const ladder = getFormLadder({ side: sideOf(unit), requiredContract: contractOf(unit) });
    return { units: ladder.forms.map(composeUnit), current: ladder.current };
};
const variants = (unit, row, index) => {
    const result = getSlotVariants({ side: sideOf(unit), row, index, requiredContract: contractOf(unit) });
    return { texts: result.options.map(o => o.text + (o.power > 1 ? `^${o.power}` : "")), current: result.options[result.current].text, result };
};
const settle = model => { for (let i = 0; i < 600 && !model.settled; i++)
    model.tick(1 / 60); };
test("Power decomposition ladder includes W, J/s, N*m/s, kg*m^2/s^3", () => {
    const expected = ["W", "J/(s)", "N*m/(s)", "kg*m^2/(s^3)"];
    for (const [unit, current] of [["W", 0], ["J/s", 1], ["N*m/s", 2], ["kg*m^2/s^3", 3]]) {
        assert.deepEqual(ladderUnits(unit), { units: expected, current }, unit);
    }
});
test("Other registered decompositions include Pa, kW, and N", () => {
    assert.deepEqual(ladderUnits("Pa").units, ["Pa", "N/(m^2)"]);
    assert.deepEqual(ladderUnits("kW").units, ["kW", "kJ/(s)"]);
    assert.deepEqual(ladderUnits("N").units, ["N", "kg*m/(s^2)"]);
});
test("Every picker unit ladder preserves scale, composition, and uniqueness", () => {
    let checked = 0;
    for (const category of getCategories())
        for (const entry of category.entries) {
            const units = entry.kind === "preset" ? [entry.unit] : [null, ...(entry.prefixes || [])].map(p => `${p || ""}${entry.unit}`);
            for (const unit of units) {
                const bag = getUnitAtomBag(unit), side = chipsFromUnit(unit);
                if (bag.isUnknown || !side)
                    continue;
                const ladder = getFormLadder({ side, requiredContract: bag });
                assert.equal(composeUnit(ladder.forms[ladder.current]), composeUnit(side), unit);
                assert.equal(new Set(ladder.forms.map(composeUnit)).size, ladder.forms.length, unit);
                for (const form of ladder.forms) {
                    const candidate = composeUnit(form);
                    assert.ok(Math.abs(getUnitAtomBag(candidate).scale - bag.scale) <= 1e-9 * Math.abs(bag.scale), `${unit} -> ${candidate}`);
                    assert.ok(canComposeUnit(candidate, bag), candidate);
                }
                checked++;
            }
        }
    assert.ok(checked > 100, `only checked ${checked} registered units`);
});
test("Slot variants are registry-bounded, scale ordered, and dimensionally valid", () => {
    assert.deepEqual(variants("lb_m/min", "den", 0).texts, ["s", "min", "h"]);
    assert.deepEqual(variants("kg/s", "num", 0).texts, ["g", "lbm", "kg", "slug"]);
    const rateDen = variants("J/s", "den", 0).texts;
    assert.ok(!rateDen.includes("min") && !rateDen.includes("h"));
    assert.ok(!variants("J/s", "num", 0).texts.includes("MJ"));
    for (const [unit, row] of [["J/s", "num"], ["lb_m/min", "den"], ["N*m/s", "num"]]) {
        const { result } = variants(unit, row, 0), scales = result.options.map(o => o.scale);
        assert.deepEqual(scales, [...scales].sort((a, b) => a - b));
        for (const option of result.options)
            assert.ok(canComposeUnit(composeUnit(option.side), contractOf(unit)));
    }
});
test("Single-chip slots offer registered presets; powered slots retain their dimension", () => {
    const power = variants("W", "num", 0).texts;
    for (const text of ["kW", "hp", "Btu/h", "J/s"])
        assert.ok(power.includes(text), text);
    const volume = variants("ft^3", "num", 0).texts;
    for (const text of ["ft^3", "m^3", "L", "gal", "qt"])
        assert.ok(volume.includes(text), text);
});
test("US liquid quart aliases resolve to exactly one quarter of a US liquid gallon", () => {
    const gallon = getUnitAtomBag("gal");
    const quart = getUnitAtomBag("qt");
    for (const alias of ["quart", "quarts"]) {
        assert.equal(getUnitAtomBag(alias).scale, quart.scale, alias);
        assert.deepEqual(getUnitAtomBag(alias).dimMap, quart.dimMap, alias);
    }
    assert.deepEqual(quart.dimMap, gallon.dimMap);
    assert.equal(quart.scale, gallon.scale / 4);
    assert.equal(quart.scale, 0.000946352946);
});
test("Empty side exposes a virtual slot for choosing a unit", () => {
    const result = getSlotVariants({ side: { num: [], den: [] }, row: "num", index: null });
    for (const text of ["s", "kg", "N", "W"])
        assert.ok(result.options.some(o => o.text === text), text);
    assert.deepEqual(slotCounts({ num: [], den: [] }), { num: 1, den: 0 });
    assert.equal(chipText({ entryId: "pound_mass", prefix: null, power: 1 }), "lbm");
});
test("Dial model adopts a vertical form selection after spring settling", () => {
    const model = createDialModel({ side: sideOf("J/s"), requiredContract: contractOf("J/s") });
    assert.equal(model.current, 1);
    assert.equal(model.commit(), null);
    model.vertical.key(0, -1);
    assert.equal(model.commit(), null);
    settle(model);
    assert.equal(composeUnit(model.commit()), "W");
    assert.equal(model.current, 0);
    assert.equal(model.forms.length, 4);
});
test("Dial model adopts a horizontal slot variant and rebuilds options", () => {
    const model = createDialModel({ side: sideOf("lb_m/min"), requiredContract: contractOf("lb_m/min"), focus: { row: "den", index: 0 } });
    assert.deepEqual(model.focus(), { row: "den", index: 0 });
    model.strip("den", 0).model.key(1, 0);
    settle(model);
    assert.equal(composeUnit(model.commit()), "lb_m/(h)");
    assert.equal(model.strip("den", 0).options[model.strip("den", 0).current].text, "h");
});
test("Dial finish snaps a partially moved slot to the nearest option", () => {
    const model = createDialModel({ side: sideOf("kg/s"), requiredContract: contractOf("kg/s") });
    model.strip("num", 0).model.move(-.7, 0, 16);
    model.finish();
    assert.equal(composeUnit(model.commit()), "lb_m/(s)");
});
test("Dial focus is clamped after switching to a form with fewer slots", () => {
    const model = createDialModel({ side: sideOf("N*m/s"), requiredContract: contractOf("N*m/s"), focus: { row: "num", index: 1 } });
    assert.deepEqual(model.focus(), { row: "num", index: 1 });
    model.vertical.key(0, -2);
    settle(model);
    assert.equal(composeUnit(model.commit()), "W");
    assert.deepEqual(model.focus(), { row: "num", index: 0 });
    model.cycleFocus(1);
    assert.deepEqual(model.focus(), { row: "num", index: 0 });
});
test("Empty side adopts the unit selected in its virtual slot", () => {
    const model = createDialModel({ side: { num: [], den: [] } });
    const strip = model.strip("num", 0);
    const target = strip.options.findIndex(o => o.key === "kg");
    assert.ok(target >= 0);
    strip.model.goTo(target, 0);
    settle(model);
    assert.equal(composeUnit(model.commit()), "kg");
});
