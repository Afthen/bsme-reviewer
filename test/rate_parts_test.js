/**
 * test/rate_parts_test.js
 * Regression: sibling-term target units are emitted as "n/(d)" by unitForSubExpr, and
 * formatPairConversion must split them into per-part registered ratios instead of
 * lumping one fused, non-canonical scalar (e.g. 334.553 = 737.562 * 0.453592).
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { formatPairConversion, isCanonicalScaleFactor } from "../src/cas/units/index.js";
describe("formatPairConversion with parenthesised rate targets", () => {
    test("kJ/kg -> ft-lb_f/(lb_m) decomposes into canonical numerator and denominator ratios", () => {
        const conv = formatPairConversion("kJ/kg", "ft-lb_f/(lb_m)");
        assert.equal(conv.isDecomposed, true);
        assert.equal(conv.scalars.length, 2);
        for (const s of conv.scalars)
            assert.ok(isCanonicalScaleFactor(s), `alien scalar ${s}`);
    });
    test("Btu/h -> kJ/(s) keeps the time factor separate from the energy factor", () => {
        const conv = formatPairConversion("Btu/h", "kJ/(s)");
        for (const s of conv.scalars)
            assert.ok(isCanonicalScaleFactor(s), `alien scalar ${s}`);
    });
    test("Atomic power units use their registered prefix-specific rate decompositions", () => {
        for (const unit of ["W", "kW"]) {
            const conv = formatPairConversion(unit, "Btu/h");
            assert.equal(conv.isDecomposed, true, `${unit} must decompose through its registered rate edge`);
            assert.ok(conv.scalars.length >= 2);
            for (const scalar of conv.scalars) {
                assert.ok(isCanonicalScaleFactor(scalar), `${unit}: non-canonical scalar ${scalar}`);
            }
        }
    });
    test("Contextual horsepower decomposition reads the peer unit in either direction", () => {
        const toBtu = formatPairConversion("hp", "Btu/h");
        const fromBtu = formatPairConversion("Btu/h", "hp");
        for (const conv of [toBtu, fromBtu]) {
            assert.equal(conv.isDecomposed, true);
            assert.ok(conv.scalars.includes(60), "the Btu/min edge should reduce the numerator to identity and leave the hour/minute factor");
            for (const scalar of conv.scalars)
                assert.ok(isCanonicalScaleFactor(scalar));
        }
    });
    test("a '1/(...)' target is not split into a unit-less numerator", () => {
        const conv = formatPairConversion("1/min", "1/(s)");
        for (const s of conv.scalars)
            assert.ok(isCanonicalScaleFactor(s), `alien scalar ${s}`);
    });
});
