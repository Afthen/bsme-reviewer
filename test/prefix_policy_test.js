/**
 * test/prefix_policy_test.js
 * Prefix permission is registry data: only listed (prefix, base) pairs resolve, and every
 * unit string in the sampler palettes still parses.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE_UNITS, PREFIXES, PREFIX_SYMBOLS, UNIT_FORM_REGISTRY, SUBSTITUTION_GRAPH, getRegisteredUnitReferences, parseUnitToSemanticAST, getUnitAtomBag, isDimEqual, resolveUnitTokenUncached, isCanonicalScaleFactor, buildCompoundTokenConversions, unitToTex, unitToCancelledTex, convertUnitValue } from "../src/cas/units/index.js";
import { DIMENSION_TOKEN_PALETTES, inferUnitSystem } from "../src/core/physics/unit_sampler.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { canComposeUnit, isRegisteredUnitChoice, getCategoriesForComposition } from "../src/core/physics/unit_catalog.js";
const resolvesAs = (code, key, symbol) => {
    const ast = parseUnitToSemanticAST(`${code}${symbol}`);
    return ast.length === 1 && ast[0].power === 1 && ast[0].prefix === PREFIXES[code].name && ast[0].base === key;
};
test("Every declared prefix code exists and follows the registered SI/customary policy", () => {
    for (const [key, meta] of Object.entries(BASE_UNITS)) {
        if (!meta.prefixes)
            continue;
        for (const code of meta.prefixes)
            assert.ok(PREFIXES[code], `${key}: unknown prefix code "${code}"`);
    }
    assert.ok(BASE_UNITS.Kelvin.prefixes.includes("m"), "kelvin accepts SI submultiples");
    assert.ok(BASE_UNITS.Celsius.prefixes.includes("m"), "NIST permits prefixes with degree Celsius");
    assert.equal(BASE_UNITS.Fahrenheit.prefixes, undefined, "Fahrenheit is not an SI-prefixed unit");
    assert.equal(BASE_UNITS.Rankine.prefixes, undefined, "Rankine is not an SI-prefixed unit");
});
test("A (prefix, base) pair resolves exactly when the registry lists it", () => {
    for (const [key, meta] of Object.entries(BASE_UNITS)) {
        if (meta.isDelta || meta.symbol.includes("_"))
            continue;
        for (const code of Object.keys(PREFIXES)) {
            const listed = !!meta.prefixes?.includes(code);
            assert.equal(resolvesAs(code, key, meta.symbol), listed, `${code}${meta.symbol} (${key}) listed=${listed}`);
        }
    }
});
test("Microinch is a registered unit, used for thermal expansion coefficients", () => {
    assert.equal(getUnitAtomBag("uin/(in*Δ°F)").isUnknown, false);
    assert.ok(Math.abs(getUnitAtomBag("uin").scale - 0.0254e-6) < 1e-15);
});
test("SI-prefixed seconds are valid while non-SI prefixed forms remain rejected", () => {
    assert.ok(Math.abs(getUnitAtomBag("ks").scale - 1000) < 1e-12);
    for (const bad of ["kmin", "kin", "kft", "mhp", "kBtu", "MBtu", "kdeg", "m°F"]) {
        assert.equal(getUnitAtomBag(bad).isUnknown, true, `${bad} must be unknown`);
    }
});
test("Parser prefixes, picker prefixes, and sampler forms are separate contracts", () => {
    assert.ok(BASE_UNITS.second.prefixes.includes("k"), "kilo-seconds remain standards-parseable");
    assert.deepEqual(BASE_UNITS.second.pickerPrefixes, ["m"], "time picker exposes only the useful milli prefix");
    assert.ok(Math.abs(getUnitAtomBag("ks").scale - 1000) < 1e-12, "ks remains convertible");
    assert.equal(convertUnitValue(1, "ks", "s"), 1000, "ks to s conversion remains valid");
    assert.equal(isRegisteredUnitChoice("ks"), false, "ks is not a registered picker choice");
    assert.equal(isRegisteredUnitChoice("ms"), true, "ms remains a registered picker choice");
    const time = getCategoriesForComposition({ sideState: { num: [], den: [] } })
        .find(category => category.label === "Time");
    assert.ok(time, "time category remains available");
    const seconds = time.entries.find(entry => entry.unit === "s");
    assert.ok(seconds, "seconds remain available");
    assert.deepEqual(seconds.prefixOptions, [null, "m"], "picker shows unprefixed seconds and milliseconds only");
    const meter = getCategoriesForComposition({ sideState: { num: [], den: [] } })
        .flatMap(category => category.entries).find(entry => entry.unit === "m");
    assert.ok(meter.prefixOptions.includes("k"), "units without an override retain parser-prefix picker defaults");
    assert.deepEqual(DIMENSION_TOKEN_PALETTES.SI[DIMENSIONS.TIME].map(entry => entry.unit), ["s", "ms", "min"], "sampler eligibility remains independently bounded to the practical time profile");
});
test("Every unit string in the sampler palettes parses as a known unit", () => {
    for (const [sys, byDim] of Object.entries(DIMENSION_TOKEN_PALETTES)) {
        for (const [dim, list] of Object.entries(byDim)) {
            for (const { unit } of list) {
                assert.equal(getUnitAtomBag(unit, dim).isUnknown, false, `${sys}/${dim}: "${unit}" is unknown`);
            }
        }
    }
});
test("Suffix-like tokens resolve only through explicitly registered aliases", () => {
    for (const invalid of ["kN_m", "g_fm", "m_s", "kg_x", "N_f"]) {
        assert.equal(getUnitAtomBag(invalid).isUnknown, true, `${invalid} is not registered`);
    }
    for (const valid of ["lb_m", "lb_f", "lbm", "lbf", "kgf", "gf", "g_m", "kg_m", "klb_m", "klb_f", "kip", "klbf"]) {
        assert.equal(getUnitAtomBag(valid).isUnknown, false, `${valid} is a registered alias`);
    }
});
test("Compound aliases resolve from their registry expression metadata", () => {
    for (const [unit, expression] of [
        ["psi", "lb_f/in^2"],
        ["psf", "lb_f/ft^2"],
        ["ksi", "kip/in^2"]
    ]) {
        const expansions = UNIT_FORM_REGISTRY
            .filter(candidate => candidate.unit === unit)
            .map(candidate => candidate.expression)
            .filter(Boolean);
        assert.ok(expansions.length > 0, `${unit} must own a registered expression`);
        assert.ok(expansions.every(candidate => candidate === expression), `${unit} must use one canonical expression across profile memberships`);
        assert.deepEqual(resolveUnitTokenUncached(unit), { expression }, `${unit} must resolve to its registered expression`);
        assert.deepEqual(parseUnitToSemanticAST(unit), parseUnitToSemanticAST(expression), `${unit} must flatten to its expression AST`);
        assert.equal(getUnitAtomBag(unit).isUnknown, false, `${unit} must be a known unit`);
    }
});
test("Picker and sampler forms are projections of the central unit-form registry", () => {
    for (const form of UNIT_FORM_REGISTRY) {
        assert.equal(getUnitAtomBag(form.unit).isUnknown, false, `${form.system}/${form.dimension}: ${form.unit}`);
        if (form.roles.includes("picker"))
            assert.equal(isRegisteredUnitChoice(form.unit), true, form.unit);
    }
    for (const [system, byDimension] of Object.entries(DIMENSION_TOKEN_PALETTES)) {
        for (const [dimension, entries] of Object.entries(byDimension)) {
            for (const { unit } of entries) {
                assert.ok(UNIT_FORM_REGISTRY.some(form => form.unit === unit && form.system === system && form.dimension === dimension && form.roles.includes("sampler")), `${system}/${dimension}: ${unit} must come from the central registry`);
            }
        }
    }
});
test("Unit compositions remain on registered paths instead of accepting any dimensionally consistent expression", () => {
    assert.equal(canComposeUnit("kg*m"), true);
    assert.equal(canComposeUnit("g*cm"), false);
    assert.equal(canComposeUnit("m/m"), false, "unit cancellation cannot be used to tunnel through the registry");
    assert.equal(isRegisteredUnitChoice("kg*m/s^2"), true);
    assert.equal(isRegisteredUnitChoice("g*cm/s^2"), false);
});
test("Unit-form membership is unique after aliased dimensions are normalized", () => {
    const seen = new Set();
    for (const form of UNIT_FORM_REGISTRY) {
        const key = `${form.system}|${form.dimension}|${form.unit}`;
        assert.equal(seen.has(key), false, `duplicate unit-form membership ${key}`);
        seen.add(key);
    }
});
test("Derived-unit edge predicates inspect whole registered peer units", () => {
    const result = buildCompoundTokenConversions([
        { tok: "torque", uName: "N-m", dim: null, exp: 1 },
        { tok: "speed", uName: "rad/s", dim: null, exp: 1 }
    ], "hp");
    const conversion = [
        result.globalConvTex,
        ...Object.values(result.conversionsByToken).flat()
    ].join("");
    assert.match(conversion, /kJ/, "horsepower should choose its energy-based decomposition when a torque peer is present");
    assert.doesNotMatch(conversion, /550/, "the power/energy edge must take precedence over the imperial fallback");
});
test("Graph unpacking raises its scalar and expanded expression to the source atom power", () => {
    const factors = parseUnitToSemanticAST("kW");
    assert.equal(factors.length, 1);
    assert.equal(factors[0].prefix, "kilo");
    assert.equal(factors[0].base, "Watt");
    const { conversionsByToken, scalars } = buildCompoundTokenConversions([{ tok: "x", uName: "kW^2", dim: null, exp: 1 }], "J^2/s^2");
    assert.deepEqual(scalars, [1000, 1000]);
    const tex = conversionsByToken.x.join("");
    assert.match(tex, /\^2/);
    assert.match(tex, /\\text\{(?:J|N)\}\^\{2\}/);
});
test("Every substitution edge is declared by a base unit and dimensionally preserves it", () => {
    for (const [unitKey, edges] of Object.entries(SUBSTITUTION_GRAPH)) {
        const source = getUnitAtomBag(BASE_UNITS[unitKey].symbol);
        assert.equal(source.isUnknown, false, unitKey);
        for (const edge of edges) {
            const target = getUnitAtomBag(edge.unit);
            assert.equal(target.isUnknown, false, `${unitKey} -> ${edge.unit}`);
            assert.ok(isDimEqual(source.dimMap, target.dimMap), `${unitKey} -> ${edge.unit} changed dimensions`);
            assert.ok(Number.isFinite(source.scale / target.scale) && source.scale / target.scale > 0);
        }
    }
});
test("Unit-system inference is derived from registry membership rather than a token regex", () => {
    assert.equal(inferUnitSystem("ft", "MIXED"), "US");
    assert.equal(inferUnitSystem("lb_m/ft^3", "MIXED"), "US");
    assert.equal(inferUnitSystem("m", "MIXED"), "SI");
    assert.equal(inferUnitSystem("kg/s", "MIXED"), "SI");
    assert.equal(inferUnitSystem("s", "US"), "US");
});
test("All physical spellings and derived forms are projected from registered unit metadata", () => {
    const references = getRegisteredUnitReferences();
    assert.ok(references.length > 0);
    const seen = new Set();
    for (const reference of references) {
        const key = `${reference.unit}|${reference.dimension || ""}`;
        assert.equal(seen.has(key), false, `duplicate reference ${key}`);
        seen.add(key);
        const bag = getUnitAtomBag(reference.unit, reference.dimension);
        assert.equal(bag.isUnknown, false, `registry reference ${key} must resolve`);
    }
});
test("Canonical factor eligibility is explicit metadata, not inferred from token complexity", () => {
    const thermalForm = UNIT_FORM_REGISTRY.find(form => form.unit === "um/(m*Δ°C)");
    assert.ok(thermalForm);
    assert.equal(thermalForm.tokens, 3);
    assert.equal(thermalForm.roles.includes("factor"), false, "a multi-token form is not automatically a canonical conversion factor");
    const specificEnergyForm = UNIT_FORM_REGISTRY.find(form => form.unit === "kJ/kg");
    assert.ok(specificEnergyForm);
    assert.equal(specificEnergyForm.roles.includes("factor"), true, "factor capability is declared on the specific registered form");
    for (const form of UNIT_FORM_REGISTRY.filter(item => item.roles.includes("factor"))) {
        const bag = getUnitAtomBag(form.unit, form.dimension);
        assert.equal(bag.isUnknown, false, form.unit);
        assert.equal(bag.kind, "linear", form.unit);
    }
});
test("Every compatible registry peer ratio is canonical without a parallel scalar list", () => {
    const resolved = getRegisteredUnitReferences().filter(reference => {
        const factors = parseUnitToSemanticAST(reference.unit, reference.dimension);
        return factors.length === 1 && Math.abs(factors[0].power) === 1;
    }).map(reference => ({
        ...reference,
        bag: getUnitAtomBag(reference.unit, reference.dimension)
    })).filter(reference => !reference.bag.isUnknown && reference.bag.kind !== "point");
    for (let i = 0; i < resolved.length; i++) {
        for (let j = i + 1; j < resolved.length; j++) {
            const left = resolved[i].bag, right = resolved[j].bag;
            if (left.kind !== right.kind || !isDimEqual(left.dimMap, right.dimMap))
                continue;
            const ratio = left.scale / right.scale;
            assert.equal(isCanonicalScaleFactor(ratio), true, `${resolved[i].unit} / ${resolved[j].unit} should be a canonical registered ratio`);
        }
    }
});
test("Force/mass bridge factors emerge from registered companion and length metadata", () => {
    for (const meta of Object.values(BASE_UNITS)) {
        if (!meta.forceBridge || !meta.massCompanion)
            continue;
        const mass = BASE_UNITS[meta.massCompanion];
        const prefix = Object.entries(PREFIXES).find(([, item]) => item.name === meta.massCompanionPrefix)?.[0] || "";
        for (const lengthKey of [meta.forceBridge.lengthUnit, ...(meta.forceBridge.alternateLengthUnits || [])]) {
            const bridge = `${prefix}${mass.symbol}*${BASE_UNITS[lengthKey].symbol}/s^2`;
            const ratio = getUnitAtomBag(meta.symbol).scale / getUnitAtomBag(bridge).scale;
            assert.equal(isCanonicalScaleFactor(ratio), true, `${meta.symbol} -> ${bridge}`);
        }
    }
});
test("Decomposition edge predicates are data-valid and source prefixes obey base-unit policy", () => {
    for (const [baseKey, edges] of Object.entries(SUBSTITUTION_GRAPH)) {
        const meta = BASE_UNITS[baseKey];
        for (const edge of edges) {
            if (Object.prototype.hasOwnProperty.call(edge, "sourcePrefix")) {
                if (edge.sourcePrefix === null) {
                    const ast = parseUnitToSemanticAST(meta.symbol);
                    assert.equal(ast.length, 1);
                    assert.equal(ast[0].base, baseKey);
                    assert.equal(ast[0].prefix, null);
                }
                else {
                    const code = Object.entries(PREFIXES).find(([, prefix]) => prefix.name === edge.sourcePrefix)?.[0];
                    assert.ok(code, `${baseKey}: unknown source prefix ${edge.sourcePrefix}`);
                    assert.ok(meta.prefixes?.includes(code), `${baseKey}: edge uses undeclared prefix ${code}`);
                    const ast = parseUnitToSemanticAST(`${code}${meta.symbol}`);
                    assert.equal(ast.length, 1);
                    assert.equal(ast[0].base, baseKey);
                    assert.equal(ast[0].prefix, edge.sourcePrefix);
                }
            }
            for (const base of edge.when?.peerHasAnyBase || []) {
                assert.ok(BASE_UNITS[base], `${baseKey}: unknown peer base ${base}`);
            }
            if (edge.when?.targetContainsBase) {
                assert.ok(BASE_UNITS[edge.when.targetContainsBase], `${baseKey}: unknown target base ${edge.when.targetContainsBase}`);
            }
            if (edge.when?.peerHasDimension) {
                assert.ok(Object.keys(edge.when.peerHasDimension).length > 0, `${baseKey}: empty peer dimension predicate`);
            }
        }
    }
});
test("Fallback decomposition edges are unconditioned and lower priority than applicable edges", () => {
    for (const [baseKey, edges] of Object.entries(SUBSTITUTION_GRAPH)) {
        const fallbacks = edges.filter(edge => edge.fallback);
        assert.ok(fallbacks.length <= 1, `${baseKey}: only one fallback edge is allowed`);
        for (const fallback of fallbacks) {
            assert.equal(fallback.when, undefined, `${baseKey}: fallback cannot carry a condition`);
            assert.equal(Object.prototype.hasOwnProperty.call(fallback, "sourcePrefix"), false, `${baseKey}: fallback cannot restrict source prefix`);
            const specificRanks = edges.filter(edge => !edge.fallback).map(edge => edge.rank || 0);
            if (specificRanks.length) {
                assert.ok((fallback.rank || 0) < Math.max(...specificRanks), `${baseKey}: fallback must rank below specific edges`);
            }
        }
    }
});
test("Compound scale ratios decompose through their atomic scale factors", () => {
    assert.equal(isCanonicalScaleFactor(25.4), true);
    assert.equal(isCanonicalScaleFactor(645.16), false);
});
test("Closed source families normalize before derived decomposition and preserve canonical factors", () => {
    const result = buildCompoundTokenConversions([
        { tok: "x", uName: "psi", dim: DIMENSIONS.STRESS, exp: 0.5 },
        { tok: "y", uName: "MPa", dim: DIMENSIONS.STRESS, exp: 0.5 },
        { tok: "z", uName: "MPa", dim: DIMENSIONS.STRESS, exp: -1 }
    ], "dimless");
    assert.ok(result.conversionsByToken.y?.length, "first equivalent pressure factor is aligned");
    assert.ok(result.conversionsByToken.z?.length, "second equivalent pressure factor is aligned");
    assert.ok(result.scalars.some(value => Math.abs(value - 4.44822) < 1e-3), "force scales are derived from registered force peers");
    assert.ok(result.scalars.some(value => Math.abs(value - 25.4) < 1e-6), "length scales are derived from registered length peers");
    assert.ok(result.scalars.every(isCanonicalScaleFactor), "all emitted factors are registry-canonical");
});
test("Every cyclic-frequency base declares a reciprocal-time bridge", () => {
    const cyclicFrequencies = Object.entries(BASE_UNITS)
        .filter(([, meta]) => meta.quantityKind === "cyclic-frequency");
    assert.ok(cyclicFrequencies.length > 0);
    for (const [baseKey, meta] of cyclicFrequencies) {
        assert.ok(meta.reciprocalBridge, `${baseKey} must declare its reciprocal time dimension`);
    }
    const reciprocalBases = cyclicFrequencies;
    for (const [baseKey, meta] of reciprocalBases) {
        const [partnerKey, partner] = Object.entries(BASE_UNITS).find(([, candidate]) => isDimEqual(candidate.dimMap, meta.reciprocalBridge.partnerDimension)) || [];
        assert.ok(partner, `${baseKey} must have a registered reciprocal partner dimension`);
        const frequencyToTime = buildCompoundTokenConversions([
            { tok: "frequency", uName: `${meta.symbol}^-1`, dim: null, exp: 1 }
        ], partner.symbol);
        assert.ok(frequencyToTime.conversionsByToken.frequency?.length, `${baseKey} must use its declared reciprocal bridge with ${partnerKey}`);
        const timeToFrequency = buildCompoundTokenConversions([
            { tok: "time", uName: partner.symbol, dim: null, exp: 1 }
        ], `${meta.symbol}^-1`);
        assert.ok(timeToFrequency.conversionsByToken.time?.length, `${partnerKey} must resolve the reciprocal bridge declared by ${baseKey}`);
    }
});
test("Prefix display symbols are a direct projection of the prefix registry", () => {
    assert.deepEqual(PREFIX_SYMBOLS, Object.fromEntries(Object.entries(PREFIXES).map(([symbol, meta]) => [meta.name, symbol])));
    for (const [symbol, meta] of Object.entries(PREFIXES)) {
        assert.equal(PREFIX_SYMBOLS[meta.name], symbol);
    }
});
test("Unit TeX rendering is projected from registered symbol metadata", () => {
    assert.equal(unitToTex("%"), "\\text{\\%}");
    assert.equal(unitToCancelledTex("%"), "\\cancel{\\text{\\%}}");
    assert.equal(unitToTex("deg"), "°");
    assert.equal(unitToCancelledTex("deg"), "\\cancel{°}");
    assert.equal(unitToTex("lb_f"), "\\text{lb}_{f}");
    assert.equal(unitToTex("lb_m"), "\\text{lb}_{m}");
    assert.equal(unitToTex("Δ°C"), "\\Delta°C");
    assert.equal(unitToTex("ΔK"), "\\Delta\\text{K}");
    for (const [baseKey, meta] of Object.entries(BASE_UNITS)) {
        if (!meta.texRender)
            continue;
        const rendered = unitToTex(meta.symbol);
        assert.ok(rendered, baseKey + ": rendering metadata must produce a TeX symbol");
        assert.ok(unitToCancelledTex(meta.symbol).includes("\\cancel{"), baseKey + ": registered rendering must support cancellation");
    }
});
test("temperature-interval prefixes preserve the registered delta-prefix token form", () => {
    assert.equal(getUnitAtomBag("kΔK").isUnknown, false);
    assert.equal(convertUnitValue(1, "kΔK", "ΔK"), 1000);
});
