/**
 * test/unit_catalog_test.js
 * Catalog derived from the registry, chip round-trips, canonical factor trains
 * (checked numerically by the LaTeX oracle), and the interactive-unit statement spans.
 */
import { test } from "node:test";
import { parseMathAST } from "../src/cas/ast.js";
import assert from "node:assert/strict";
import { BASE_UNITS, UNIT_FORM_REGISTRY, PREFIXES, getUnitAtomBag, isDimEqual, parseUnitToSemanticAST, convertUnitValue, getUnitQuantityKind, unitToTex, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { getCategories, ENTRY_BY_ID, composeUnit, chipsFromUnit, buildConversion, isRegisteredUnitChoice, canComposeUnit, getCategoriesForComposition, getAllowedPowersForChip } from "../src/core/physics/unit_catalog.js";
import { ORACLE_REL_TOLERANCE, ORACLE_ABS_TOLERANCE, targetLabel, DIMENSIONS } from "../src/core/physics/dimensions.js";
import { generateProblem, snapProblemGivens, isGoalEligibleParameter } from "../src/core/problem/problem_gen.js";
import { CONSTANTS_DB } from "../src/core/physics/constants_registry.js";
import { loadAllTopics } from "../src/topics/index.js";
import { evalLatexMathToNumber, validateStatementLatex } from "./latex_oracle.js";
import { auditEquationDimensions } from "../src/cas/units/dimensional_analysis.js";
import { HVAC_BASE_VARS } from "../src/topics/hvac/common/hvac_base_schema.js";
import { TOWER_VARS_DB } from "../src/topics/hvac/cooling_tower/schema.js";
import { DRYER_VARS_DB } from "../src/topics/hvac/dryers/schema.js";
import { isAnswerCorrect, classifyAnswer, parseAnswerInput, classifyVariableAnswer } from "../src/ui/problem/problem_view.js";
import { withSeededRandom, collectSteps, restate, checkStep } from "./matrix_helpers.js";
const cats = getCategories();
const near = (a, b) => Math.abs(a - b) <= Math.max(Math.abs(b) * ORACLE_REL_TOLERANCE, ORACLE_ABS_TOLERANCE);
test("Every registered base unit lands in exactly one category", () => {
    const seen = new Map();
    cats.forEach(c => c.entries.filter(e => e.kind === "base").forEach(e => seen.set(e.id, (seen.get(e.id) || 0) + 1)));
    for (const key of Object.keys(BASE_UNITS))
        assert.equal(seen.get(key), 1, `${key} must appear once`);
});
test("physical AST evaluation fails closed on dimensionally incompatible pure and required-unit expressions", () => {
    const varsDb = {
        x: { name: "Length output", dimension: DIMENSIONS.LENGTH, unit: "m" },
        a: { name: "Length input A", dimension: DIMENSIONS.LENGTH, unit: "m" },
        b: { name: "Length input B", dimension: DIMENSIONS.LENGTH, unit: "m" },
        t: { name: "Time input", dimension: DIMENSIONS.TIME, unit: "s" }
    };
    const system = { x: 2, a: 1, b: 1, t: 1, _u: { x: "m", a: "m", b: "m", t: "s" } };
    const pureAddMismatch = evaluatePhysicalAST(parseMathAST("a + t"), system, "x", varsDb);
    assert.ok(Number.isNaN(pureAddMismatch.value));
    assert.equal(pureAddMismatch.dimensionalAudit.status, "mismatch");
    const pureProductMismatch = evaluatePhysicalAST(parseMathAST("a * t"), system, "x", varsDb);
    assert.ok(Number.isNaN(pureProductMismatch.value));
    assert.equal(pureProductMismatch.dimensionalAudit.status, "mismatch");
    const empiricalContractMismatch = evaluatePhysicalAST(parseMathAST("a + b"), system, "x", varsDb, { a: "s", b: "s", x: "m" });
    assert.ok(Number.isNaN(empiricalContractMismatch.value));
    assert.equal(empiricalContractMismatch.dimensionalAudit.status, "mismatch");
    const targetFrameMismatch = evaluatePhysicalAST(parseMathAST("a + b"), { ...system, _u: { ...system._u, x: "s" } }, "x", varsDb);
    assert.ok(Number.isNaN(targetFrameMismatch.value));
    assert.equal(targetFrameMismatch.dimensionalAudit.status, "mismatch");
    const incompleteContract = evaluatePhysicalAST(parseMathAST("a + b"), system, "x", varsDb, { a: "cm", x: "cm" });
    assert.ok(Number.isNaN(incompleteContract.value));
    assert.equal(incompleteContract.dimensionalAudit.status, "unknown");
    assert.match(incompleteContract.dimensionalAudit.reason, /omits required token.*b/i);
});
test("valid strict empirical unit contracts remain numerically evaluable", () => {
    const varsDb = {
        x: { name: "Length output", dimension: DIMENSIONS.LENGTH, unit: "m" },
        a: { name: "Length input A", dimension: DIMENSIONS.LENGTH, unit: "m" },
        b: { name: "Length input B", dimension: DIMENSIONS.LENGTH, unit: "m" }
    };
    const system = { x: 2, a: 1, b: 1, _u: { x: "m", a: "m", b: "m" } };
    const result = evaluatePhysicalAST(parseMathAST("a + b"), system, "x", varsDb, { a: "cm", b: "cm", x: "cm" });
    assert.equal(result.dimensionalAudit.status, "consistent");
    assert.ok(Math.abs(result.value - 2) < 1e-12);
});
test("specific volume is a first-class quantity kind with SI and US registered forms", () => {
    assert.equal(DIMENSIONS.SPECIFIC_VOLUME, "Specific Volume");
    for (const [unit, expected] of [
        ["m^3/kg", { L: 3, M: -1 }],
        ["ft^3/lb_m", { L: 3, M: -1 }]
    ]) {
        const bag = getUnitAtomBag(unit, DIMENSIONS.SPECIFIC_VOLUME);
        assert.equal(bag.isUnknown, false, `${unit} must be registered`);
        assert.deepEqual(bag.dimMap, expected, `${unit} must represent L^3/M`);
        assert.ok(isRegisteredUnitChoice(unit), `${unit} must be a selectable specific-volume form`);
    }
    const siPerUs = convertUnitValue(1, "ft^3/lb_m", "m^3/kg", DIMENSIONS.SPECIFIC_VOLUME);
    assert.ok(Math.abs(siPerUs - 0.0624279605761) < 1e-12);
});
test("HVAC schemas use specific-volume and canonical specific-heat metadata", () => {
    for (const schema of [HVAC_BASE_VARS, TOWER_VARS_DB, DRYER_VARS_DB]) {
        for (const [key, meta] of Object.entries(schema)) {
            if (meta.name?.toLowerCase().includes("specific volume")) {
                assert.equal(meta.dimension, DIMENSIONS.SPECIFIC_VOLUME, key);
            }
        }
    }
    assert.equal(HVAC_BASE_VARS.v.dimension, DIMENSIONS.SPECIFIC_VOLUME);
    for (const key of ["v_o", "v_m", "v_s"]) {
        assert.equal(HVAC_BASE_VARS[key].dimension, DIMENSIONS.SPECIFIC_VOLUME);
    }
    assert.equal(TOWER_VARS_DB.v_1.dimension, DIMENSIONS.SPECIFIC_VOLUME);
    assert.equal(DRYER_VARS_DB.v_1.dimension, DIMENSIONS.SPECIFIC_VOLUME);
    assert.strictEqual(HVAC_BASE_VARS.c_pa, CONSTANTS_DB.c_pa);
    assert.strictEqual(TOWER_VARS_DB.c_pw, CONSTANTS_DB.c_pw);
    assert.equal(HVAC_BASE_VARS.c_pa.dimension, DIMENSIONS.SPECIFIC_HEAT_CAPACITY);
    assert.equal(TOWER_VARS_DB.c_pw.dimension, DIMENSIONS.SPECIFIC_HEAT_CAPACITY);
});
test("loaded HVAC cooling-tower and dryer equations audit with corrected quantity kinds", async () => {
    const topics = await loadAllTopics();
    const tower = topics.find(topic => topic.id === "hvac_cooling_tower");
    const dryer = topics.find(topic => topic.id === "hvac_dryers");
    assert.ok(tower, "cooling-tower topic must load");
    assert.ok(dryer, "dryer topic must load");
    const audit = (topic, id) => {
        const relation = topic.solverRelations.find(item => item.id === id);
        assert.ok(relation, `${topic.id} must expose ${id}`);
        const result = auditEquationDimensions(relation.baseFormula, topic.varsDb, relation.requiredUnits || null);
        assert.equal(result.status, "consistent", `${topic.id}/${id}: ${JSON.stringify(result)}`);
    };
    audit(tower, "eq_ct_heat_water");
    audit(tower, "eq_ct_air_vol");
    audit(dryer, "eq_dryer_air_vol");
    audit(dryer, "eq_dryer_heater");
});
test("specific heat and specific volume flow products are dimensionally consistent in SI, US, and mixed frames", () => {
    const frames = {
        SI: {
            heat: { Q: "kW", m_dot: "kg/s", cp: "kJ/kg-ΔK", T1: "K", T2: "K" },
            volume: { V: "m^3/s", m_dot: "kg/s", v: "m^3/kg" }
        },
        US: {
            heat: { Q: "Btu/min", m_dot: "lb_m/min", cp: "Btu/(lb_m*Δ°F)", T1: "°F", T2: "°F" },
            volume: { V: "cfm", m_dot: "lb_m/min", v: "ft^3/lb_m" }
        },
        MIXED: {
            heat: { Q: "kW", m_dot: "lb_m/s", cp: "kJ/kg-ΔK", T1: "K", T2: "K" },
            volume: { V: "m^3/s", m_dot: "lb_m/s", v: "m^3/kg" }
        }
    };
    for (const [mode, units] of Object.entries(frames)) {
        const heatVars = Object.fromEntries(Object.entries(units.heat).map(([key, unit]) => [
            key,
            {
                unit,
                dimension: key === "Q" ? DIMENSIONS.POWER
                    : key === "m_dot" ? DIMENSIONS.MASS_FLOW
                        : key === "cp" ? DIMENSIONS.SPECIFIC_HEAT_CAPACITY
                            : DIMENSIONS.TEMPERATURE
            }
        ]));
        const volumeVars = Object.fromEntries(Object.entries(units.volume).map(([key, unit]) => [
            key,
            { unit, dimension: key === "V" ? DIMENSIONS.VOLUME_FLOW
                    : key === "m_dot" ? DIMENSIONS.MASS_FLOW : DIMENSIONS.SPECIFIC_VOLUME }
        ]));
        assert.equal(auditEquationDimensions("Q = m_dot * cp * (T2 - T1)", heatVars).status, "consistent", `${mode}: mass flow × specific heat × temperature interval must resolve to power`);
        assert.equal(auditEquationDimensions("V = m_dot * v", volumeVars).status, "consistent", `${mode}: mass flow × specific volume must resolve to volume flow`);
    }
});
test("Pressure catalog covers SI prefixes and source-defined engineering pressure standards", () => {
    const prefixes = [
        ["q", 1e-30], ["r", 1e-27], ["y", 1e-24], ["z", 1e-21], ["a", 1e-18],
        ["f", 1e-15], ["p", 1e-12], ["n", 1e-9], ["u", 1e-6], ["m", 1e-3],
        ["c", 1e-2], ["d", 1e-1], ["da", 1e1], ["h", 1e2], ["k", 1e3],
        ["M", 1e6], ["G", 1e9], ["T", 1e12], ["P", 1e15], ["E", 1e18],
        ["Z", 1e21], ["Y", 1e24], ["R", 1e27], ["Q", 1e30]
    ];
    for (const [prefix, scale] of prefixes) {
        const unit = `${prefix}Pa`;
        assert.ok(Math.abs(getUnitAtomBag(unit).scale - scale) <= Math.abs(scale) * 1e-12, `${unit} must carry SI scale ${scale}`);
        assert.ok(isRegisteredUnitChoice(unit), `${unit} must be a registered choice`);
    }
    const references = {
        atm: 101325,
        at: 98066.5,
        Torr: 101325 / 760,
        mmHg: 133.3224,
        cmHg_0C: 1333.22,
        cmHg: 1333.224,
        ftHg: 40636.66,
        inHg_32F: 3386.38,
        inHg_60F: 3376.85,
        inHg: 3386.389,
        mmH2O_4C: 9.80638,
        mmH2O: 9.80665,
        cmH2O_4C: 98.0638,
        cmH2O: 98.0665,
        inH2O_39_2F: 249.082,
        inH2O_60F: 248.84,
        inH2O: 249.0889,
        ftH2O_39_2F: 2988.98,
        ftH2O: 2989.067,
        mH2O: 9806.65
    };
    for (const [unit, pascals] of Object.entries(references)) {
        const bag = getUnitAtomBag(unit);
        assert.equal(bag.isUnknown, false, `${unit} must parse`);
        assert.ok(Math.abs(bag.scale - pascals) <= Math.max(Math.abs(pascals) * 1e-12, 1e-14), `${unit} scale ${bag.scale} != ${pascals} Pa`);
        assert.ok(isRegisteredUnitChoice(unit), `${unit} must be selectable`);
        const roundTrip = convertUnitValue(convertUnitValue(1, unit, "Pa"), "Pa", unit);
        assert.ok(Math.abs(roundTrip - 1) <= 1e-10, `${unit} round trip drifted: ${roundTrip}`);
    }
    assert.ok(Math.abs(convertUnitValue(1, "dyn/cm^2", "Pa") - 0.1) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "pdl/ft^2", "Pa") - 1.488164) < 1e-6);
    assert.ok(Math.abs(convertUnitValue(1, "kgf/cm^2", "Pa") - 98066.5) < 1e-8);
    assert.ok(Math.abs(convertUnitValue(1, "kp/mm^2", "Pa") - 9806650) < 1e-6);
    assert.ok(Math.abs(convertUnitValue(1, "gf/cm^2", "Pa") - 98.0665) < 1e-8);
    assert.ok(Math.abs(convertUnitValue(1, "hPa", "Pa") - 100) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "daPa", "Pa") - 10) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "mbar", "Pa") - 100) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "millibar", "Pa") - 100) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "hectopascal", "Pa") - 100) < 1e-12);
    for (const micro of ["uPa", "µPa", "μPa"]) {
        assert.ok(Math.abs(convertUnitValue(1, micro, "Pa") - 1e-6) < 1e-18, `${micro} must resolve as micro pascals`);
        assert.ok(isRegisteredUnitChoice(micro), `${micro} must be a registered unit alias`);
    }
    const pressure = getCategories().find(category => category.label === "Pressure");
    assert.ok(pressure);
    for (const unit of [...Object.keys(references), "dyn/cm^2", "pdl/ft^2", "kg_f/cm^2", "kg_f/m^2", "kg_f/mm^2", "g_f/cm^2"]) {
        assert.ok(pressure.entries.some(entry => entry.unit === unit), `${unit} missing from pressure picker`);
    }
    for (const alias of ["kgf/cm^2", "kp/cm^2", "kp/mm^2", "gf/cm^2"]) {
        assert.ok(isRegisteredUnitChoice(alias), `${alias} must resolve through its canonical force-unit form`);
    }
});
test("Every entry resolves, matches its category dimensions, and every offered prefix parses", () => {
    for (const c of cats) {
        for (const e of c.entries) {
            const bag = getUnitAtomBag(e.unit);
            assert.equal(bag.isUnknown, false, `${e.id} unknown`);
            assert.ok(isDimEqual(bag.dimMap, c.dimMap), `${e.id} in wrong category ${c.label}`);
            for (const code of e.prefixes) {
                const ast = parseUnitToSemanticAST(`${code}${e.unit}`);
                assert.equal(ast[0].prefix, PREFIXES[code].name, `${code}${e.unit}`);
            }
        }
    }
});
test("chipsFromUnit and composeUnit round-trip every entry", () => {
    for (const e of ENTRY_BY_ID.values()) {
        const chips = chipsFromUnit(e.unit);
        assert.ok(chips, `${e.id} not representable as chips`);
        const a = getUnitAtomBag(e.unit);
        const b = getUnitAtomBag(composeUnit(chips));
        assert.ok(isDimEqual(a.dimMap, b.dimMap), e.id);
        assert.ok(Math.abs(a.scale - b.scale) <= 1e-12 * Math.abs(a.scale), `${e.id} scale drift`);
    }
});
test("Same-category conversions use only canonical scalars and match the numeric oracle", () => {
    for (const c of cats) {
        const units = c.entries.map(e => e.unit).filter(u => getUnitAtomBag(u).kind !== "point");
        for (const from of units) {
            for (const to of units) {
                if (from === to)
                    continue;
                const res = buildConversion(from, to, 7.5);
                assert.equal(res.ok, true, `${from} -> ${to}: ${res.reason}`);
                assert.equal(res.canonical, true, `${from} -> ${to} emitted non-canonical scalars ${res.scalars}`);
                const a = getUnitAtomBag(from), b = getUnitAtomBag(to);
                assert.ok(near(res.result, 7.5 * a.scale / b.scale), `${from} -> ${to} numeric result`);
                const got = evalLatexMathToNumber(res.lhsTex);
                assert.ok(near(got, res.result), `${from} -> ${to}: train evaluates to ${got}, result ${res.result}\n${res.lhsTex}`);
            }
        }
    }
});
test("Registry vectors and scales equal what the engine resolves from each unit symbol", () => {
    for (const [id, meta] of Object.entries(BASE_UNITS)) {
        const bag = getUnitAtomBag(meta.symbol);
        assert.equal(bag.isUnknown, false, `${id} unknown`);
        assert.ok(isDimEqual(bag.dimMap, meta.dimMap), `${id}: registry ${JSON.stringify(meta.dimMap)} vs resolved ${JSON.stringify(bag.dimMap)}`);
        assert.ok(Math.abs(bag.scale - meta.baseScale) <= 1e-12 * Math.abs(meta.baseScale), `${id}: scale ${bag.scale} vs ${meta.baseScale}`);
    }
});
test("Fathom is a registered US length unit with exact international-foot conversions", () => {
    assert.equal(BASE_UNITS.fathom.baseScale, 1.8288);
    assert.equal(BASE_UNITS.fathom.symbol, "ftm");
    const symbol = getUnitAtomBag("ftm");
    const singular = getUnitAtomBag("fathom");
    const plural = getUnitAtomBag("fathoms");
    for (const bag of [symbol, singular, plural]) {
        assert.equal(bag.isUnknown, false);
        assert.ok(isDimEqual(bag.dimMap, getUnitAtomBag("m").dimMap));
        assert.equal(bag.scale, 1.8288);
    }
    near(convertUnitValue(1, "ftm", "m"), 1.8288);
    near(convertUnitValue(1, "ftm", "ft"), 6);
    near(convertUnitValue(1, "ftm", "yd"), 2);
    const form = UNIT_FORM_REGISTRY.find(entry => entry.system === "US" && entry.unit === "ftm");
    assert.ok(form, "fathom must be available in the US length unit profile");
    assert.deepEqual(form.roles, ["picker", "sampler", "scale", "factor"]);
});
test("Boiler horsepower stays explicit and renders as valid TeX instead of becoming a sampled power unit", () => {
    const forms = UNIT_FORM_REGISTRY.filter(form => form.unit === "boiler_hp");
    assert.deepEqual(forms.map(form => form.system).sort(), ["SI", "US"]);
    for (const form of forms) {
        assert.ok(form.roles.includes("picker"), "the rating remains available as an explicit conversion choice");
        assert.ok(form.roles.includes("factor"), "the rating remains valid in conversion factors");
        assert.equal(form.roles.includes("sampler"), false, "a specialized boiler rating must not displace ordinary power units in generated problems");
    }
    assert.equal(BASE_UNITS.boiler_horsepower.baseScale, 9810.555444444445);
    const tex = unitToTex("boiler_hp");
    assert.equal(tex, "\\text{boiler}_{hp}");
    const statement = "BHP = 351.764 \\, $" + tex + "$";
    validateStatementLatex(statement, "boiler horsepower TeX");
});
test("The SI base and named derived units cover all seven SI base dimensions", () => {
    const expected = [
        ["m", { L: 1 }], ["kg", { M: 1 }], ["s", { T: 1 }], ["A", { I: 1 }],
        ["K", { Th: 1 }], ["mol", { N: 1 }], ["cd", { Iv: 1 }],
        ["C", { I: 1, T: 1 }], ["V", { M: 1, L: 2, T: -3, I: -1 }],
        ["F", { M: -1, L: -2, T: 4, I: 2 }], ["Ω", { M: 1, L: 2, T: -3, I: -2 }],
        ["S", { M: -1, L: -2, T: 3, I: 2 }], ["Wb", { M: 1, L: 2, T: -2, I: -1 }],
        ["T", { M: 1, T: -2, I: -1 }], ["H", { M: 1, L: 2, T: -2, I: -2 }],
        ["sr", { Ang: 2 }], ["lm", { Iv: 1, Ang: 2 }],
        ["lx", { Iv: 1, Ang: 2, L: -2 }], ["Bq", { T: -1 }],
        ["Gy", { L: 2, T: -2 }], ["Sv", { L: 2, T: -2 }],
        ["kat", { N: 1, T: -1 }]
    ];
    for (const [unit, dimension] of expected) {
        const bag = getUnitAtomBag(unit);
        assert.equal(bag.isUnknown, false, `${unit} must be registered`);
        assert.ok(isDimEqual(bag.dimMap, dimension), `${unit}: ${JSON.stringify(bag.dimMap)} != ${JSON.stringify(dimension)}`);
        assert.ok(isRegisteredUnitChoice(unit), `${unit} must be selectable`);
        near(bag.scale, 1);
    }
    assert.equal(getUnitQuantityKind("Bq"), "radioactive-activity");
    assert.equal(getUnitQuantityKind("Hz"), "cyclic-frequency");
    assert.equal(getUnitQuantityKind("Gy"), "absorbed-dose");
    assert.equal(getUnitQuantityKind("Sv"), "dose-equivalent");
    assert.throws(() => convertUnitValue(1, "Bq", "Hz"), /Incompatible quantity kinds/);
    assert.throws(() => convertUnitValue(1, "Gy", "Sv"), /Incompatible quantity kinds/);
    near(convertUnitValue(1, "C", "A*s"), 1);
    near(convertUnitValue(1, "lm", "cd*sr"), 1);
    near(convertUnitValue(1, "lx", "lm/m^2"), 1);
    assert.equal(getUnitAtomBag("C").dimMap.I, 1, "C is coulomb, not a Celsius alias");
    assert.equal(getUnitAtomBag("F").dimMap.I, 2, "F is farad, not a Fahrenheit alias");
});
test("SI prefixes cover SI atoms and affine temperature prefixes preserve their origin", () => {
    near(convertUnitValue(1, "mA", "A"), 1e-3);
    near(convertUnitValue(1, "kV", "V"), 1e3);
    near(convertUnitValue(1, "µF", "F"), 1e-6);
    near(convertUnitValue(1, "mT", "T"), 1e-3);
    near(convertUnitValue(1, "ks", "s"), 1e3);
    near(convertUnitValue(1000, "m°C", "°C"), 1);
    near(convertUnitValue(1000, "m°C", "K"), 274.15);
    near(convertUnitValue(1000, "mK", "K"), 1);
    near(convertUnitValue(1000, "mΔ°C", "Δ°C"), 1);
    near(convertUnitValue(1000, "mΔK", "ΔK"), 1);
    for (const unit of ["mA", "kV", "µF", "mT", "ks", "m°C", "mK", "mΔ°C", "mΔK"]) {
        assert.equal(getUnitAtomBag(unit).isUnknown, false, `${unit} must resolve`);
    }
    for (const unit of ["mA", "kV", "µF", "mT", "m°C", "mK", "mΔ°C", "mΔK"]) {
        assert.ok(isRegisteredUnitChoice(unit), `${unit} must be selectable`);
    }
    assert.equal(isRegisteredUnitChoice("ks"), false, "kiloseconds remain parseable but are not offered as picker choices");
    for (const unit of ["kmin", "kin", "kft", "mhp", "kBtu", "MBtu", "kdeg", "m°F"]) {
        assert.equal(getUnitAtomBag(unit).isUnknown, true, `${unit} must remain disallowed`);
    }
    const current = getCategories().find(category => category.label === "Electric current");
    const activity = getCategories().find(category => category.label === "Radioactive activity");
    const dose = getCategories().find(category => category.label === "Absorbed dose");
    const doseEquivalent = getCategories().find(category => category.label === "Dose equivalent");
    assert.ok(current?.entries.some(entry => entry.unit === "A"));
    assert.ok(activity?.entries.some(entry => entry.unit === "Bq"));
    assert.ok(dose?.entries.some(entry => entry.unit === "Gy"));
    assert.ok(doseEquivalent?.entries.some(entry => entry.unit === "Sv"));
});
test("Micro prefixes render as TeX math symbols without raw Unicode in math text", () => {
    const microAmpere = unitToTex("µA");
    assert.equal(microAmpere, "\\mu \\text{A}");
    assert.equal(unitToTex("uA"), microAmpere);
    validateStatementLatex(`Current is expressed in $${microAmpere}$.`, "microampere TeX rendering");
});
test("Temperature points convert affinely; point/delta and dimension mismatches are refused", () => {
    const cf = buildConversion("°C", "°F", 100);
    assert.equal(cf.ok, true);
    assert.ok(near(cf.result, 212));
    assert.ok(near(evalLatexMathToNumber(cf.lhsTex), 212));
    const pd = buildConversion("°C", "Δ°C", 5);
    assert.equal(pd.ok, false);
    assert.match(pd.reason, /Cannot convert/);
    const dm = buildConversion("kW", "N", 5);
    assert.equal(dm.ok, false);
    assert.equal(dm.reason, "Dimensions differ");
});
test("Angular and cyclic quantities convert by registry semantics without conflating teeth", () => {
    const tau = 2 * Math.PI;
    near(convertUnitValue(1, "rev", "rad"), tau);
    near(convertUnitValue(60, "rpm", "rad/s"), tau);
    near(convertUnitValue(1, "Hz", "rad/s"), tau);
    near(convertUnitValue(1, "rad/s", "rpm"), 60 / tau);
    assert.equal(getUnitQuantityKind("rev"), "cycle-count");
    assert.equal(getUnitQuantityKind("rad"), "angular-displacement");
    assert.equal(getUnitQuantityKind("rpm"), "cyclic-frequency");
    assert.equal(getUnitQuantityKind("rad/s"), "angular-frequency");
    assert.throws(() => convertUnitValue(1, "teeth", "rev"), /Dimensions differ|Incompatible quantity kinds/);
    const cyclicToAngular = buildConversion("rpm", "rad/s", 60);
    assert.equal(cyclicToAngular.ok, true);
    near(cyclicToAngular.result, tau);
    assert.equal(buildConversion("teeth", "rev", 1).ok, false);
});
test("Absolute temperatures remain distinct from intervals and unit conversion handles Celsius to Kelvin", () => {
    near(convertUnitValue(25, "°C", "K"), 298.15);
    assert.equal(getUnitQuantityKind("K"), "absolute-temperature");
    assert.equal(getUnitQuantityKind("ΔK"), "temperature-interval");
});
test("Closed stress families align before derived decomposition across registered stress forms", async () => {
    const topic = (await loadAllTopics()).find(item => item.id === "stress_fatigue");
    assert.ok(topic);
    const state = withSeededRandom(1, () => topic.createSystem({ sys: "SI" }));
    const step = collectSteps(topic, "SI", state).find(item => item.id === "eq_stress_fat_basquin_a" && item.targetVar === "f_fat");
    assert.ok(step, "Basquin fatigue fraction inversion must be present");
    const tokens = [...new Set([...step.nodes, step.targetVar])].filter(key => topic.varsDb[key]);
    const units = Object.fromEntries(tokens.map(key => [
        key, state._u?.[key] || topic.varsDb[key].unit
    ]));
    Object.assign(units, {
        a_f: "psi",
        f_fat: "dimless",
        S_ut: "ksi",
        S_e: "N/mm^2"
    });
    const restated = restate(state, tokens, units, topic.varsDb, "SI");
    const testStep = { ...step, expectedVal: restated[step.targetVar] };
    const result = checkStep({
        step: testStep,
        S: restated,
        varsDb: topic.varsDb,
        relations: topic.solverRelations,
        where: "stress_fatigue Basquin fraction with mixed registered stress units"
    });
    assert.deepEqual(result.failures, [], JSON.stringify(result.failures));
});
test("Percentage answers expressed as unitless ratios receive partial credit", () => {
    const tolerance = 1e-4;
    assert.equal(classifyAnswer(0.65, 65, tolerance, "%", null), "equivalent-unit");
    assert.equal(classifyAnswer(65, 65, tolerance, "%", null), "correct");
    assert.equal(classifyAnswer(0.64, 65, tolerance, "%", null), "incorrect");
    assert.equal(classifyAnswer(0.65, 65, tolerance, "N", DIMENSIONS.FORCE, "%"), "incorrect", "an explicitly submitted percent unit cannot satisfy a force target");
    assert.equal(classifyAnswer(0.65, 65, tolerance, "N", DIMENSIONS.FORCE, "hN"), "incorrect", "a registered alternate force frame is not accepted");
    assert.equal(classifyAnswer(0.65, 65, tolerance, "%", null, "ratio"), "equivalent-unit");
    assert.equal(classifyAnswer(65, 0.65, tolerance, "ratio", null, "%"), "equivalent-unit");
});
test("Strict answer units reject numerically equivalent values entered in another unit", () => {
    const expectedKelvin = convertUnitValue(25, "°C", "K");
    const expectedAngularSpeed = convertUnitValue(1200, "rpm", "rad/s");
    assert.equal(isAnswerCorrect(expectedKelvin, expectedKelvin, 1e-4), true);
    assert.equal(isAnswerCorrect(25, expectedKelvin, 1e-4), false);
    assert.equal(isAnswerCorrect(expectedAngularSpeed, expectedAngularSpeed, 1e-4), true);
    assert.equal(isAnswerCorrect(1200, expectedAngularSpeed, 1e-4), false);
});
test("Recursive dimensional audit distinguishes consistent laws from strict empirical correlations", () => {
    const vars = {
        F: { unit: "N" },
        m: { unit: "kg" },
        a: { unit: "m/s^2" },
        f: { unit: "Hz" },
        g: { unit: "m/s^2" },
        delta: { unit: "m" },
        t: { unit: "K" },
        P: { unit: "kPa" }
    };
    assert.equal(auditEquationDimensions("F = m * a", vars).status, "consistent");
    assert.equal(auditEquationDimensions("f = sqrt(g / delta)", vars).status, "consistent");
    const empirical = auditEquationDimensions("P = 100 * exp(14.43509 - 5333.33 / t)", vars, { P: "kPa", t: "K" });
    assert.equal(empirical.status, "mismatch");
    assert.ok(empirical.errors.length > 0);
});
test("targetLabel wraps the unit in an interactive span only when a variable is given", () => {
    assert.equal(targetLabel("Load", "$F$", "lb_f", "\\text{lb}_{f}", "F"), 'Load ($F$) in <span class="interactive-unit" data-var="F">$\\text{lb}_{f}$</span>');
    assert.equal(targetLabel("Load", "$F$", "lb_f", "\\text{lb}_{f}"), "Load ($F$) in $\\text{lb}_{f}$");
});
test("Problem statements carry valid interactive-unit spans and still render", async () => {
    const topics = await loadAllTopics();
    let total = 0;
    for (const topic of topics) {
        const problem = withSeededRandom(1, () => generateProblem(topic, () => 0, { mode: "SI" }));
        validateStatementLatex(problem.statement, topic.id);
        const keys = problem.statement.split('class="interactive-unit" data-var="').slice(1).map(s => s.slice(0, s.indexOf('"')));
        for (const k of keys) {
            assert.ok(problem.varsDb[k] || problem.system[k] !== undefined, `${topic.id}: unit span for unknown variable ${k}`);
        }
        total += keys.length;
    }
    assert.ok(total > 0, "no interactive-unit span was emitted by any topic");
});
test("Picker entries are closed registered choices; equivalent unregistered targets are rejected", () => {
    for (const category of cats) {
        for (const entry of category.entries)
            assert.equal(isRegisteredUnitChoice(entry.unit), true, entry.unit);
    }
    assert.ok(isDimEqual(getUnitAtomBag("N").dimMap, getUnitAtomBag("g*cm/s^2").dimMap));
    assert.equal(isRegisteredUnitChoice("g*cm/s^2"), false);
    const result = buildConversion("N", "g*cm/s^2", 1);
    assert.equal(result.ok, false);
    assert.match(result.reason, /registered unit choice/);
});
test("XMB candidates are limited to prefixes of registered compositional paths", () => {
    const initial = { num: [], den: [] };
    const categories = getCategoriesForComposition({ sideState: initial, row: "num" });
    assert.ok(categories.some(category => category.entries.some(entry => entry.unit === "g")));
    const partial = {
        num: [
            { entryId: "gram", prefix: null, power: 1 },
            { entryId: "meter", prefix: "c", power: 1 }
        ],
        den: []
    };
    assert.equal(canComposeUnit(composeUnit(partial)), false);
    const restricted = getCategoriesForComposition({ sideState: partial, row: "den" });
    assert.equal(restricted.some(category => category.entries.some(entry => entry.unit === "s")), false);
    assert.equal(restricted.some(category => category.entries.some(entry => entry.kind === "preset")), false, "a compound preset must not silently replace an in-progress chip composition");
});
test("Exponent choices are derived from the forms registered for the selected atom", () => {
    const side = { num: [{ entryId: "meter", prefix: null, power: 1 }], den: [] };
    const powers = getAllowedPowersForChip(side, "num", 0);
    assert.ok(powers.includes(1));
    assert.ok(powers.includes(4));
    assert.ok(!powers.includes(5));
});
test("XMB composition filters complete forms by dimension while allowing cross-dimension atoms", () => {
    const forceContract = getUnitAtomBag("N");
    const initial = { num: [{ entryId: "newton", prefix: null, power: 1 }], den: [] };
    const categories = getCategoriesForComposition({
        sideState: initial, row: "num", index: 0, requiredContract: forceContract
    });
    const mass = categories.find(category => category.entries.some(entry => entry.id === "gram"));
    const length = categories.find(category => category.entries.some(entry => entry.id === "meter"));
    const numeratorPartial = {
        num: [
            { entryId: "gram", prefix: "k", power: 1 },
            { entryId: "meter", prefix: null, power: 1 }
        ],
        den: []
    };
    const denominatorCategories = getCategoriesForComposition({
        sideState: numeratorPartial, row: "den", index: null, requiredContract: forceContract
    });
    const time = denominatorCategories.find(category => category.entries.some(entry => entry.id === "second"));
    assert.ok(mass, "force can be composed using a mass component");
    assert.ok(length, "force can be composed using a length component");
    assert.ok(time, "force can be composed using a time component in the denominator");
    const kg = { num: [{ entryId: "gram", prefix: "k", power: 1 }], den: [] };
    assert.equal(canComposeUnit(composeUnit(kg), forceContract), true);
    assert.equal(canComposeUnit(composeUnit(kg), getUnitAtomBag("kg")), true);
    assert.equal(canComposeUnit("kg*m/s^2", forceContract), true);
    assert.equal(canComposeUnit("kg", getUnitAtomBag("N")), true);
    assert.equal(canComposeUnit("kg", getUnitAtomBag("K")), false);
});
test("Graph-expanded pressure forms retain their registered edge scale", () => {
    const result = buildConversion("bar", "N/mm^2", 7.5);
    assert.equal(result.ok, true);
    near(result.result, 0.75);
    assert.equal(result.canonical, true);
    near(evalLatexMathToNumber(result.lhsTex), result.result);
});
test("Identity conversions do not bypass the registered target-choice boundary", () => {
    const result = buildConversion("g*cm/s^2", "g*cm/s^2", 1);
    assert.equal(result.ok, false);
    assert.equal(result.reason, "Target is not a registered unit choice");
    assert.equal(buildConversion("N", "N", 1).ok, true, "registered identity conversions remain valid");
});
test("problem given neatness is unit-aware, bounded, and leaves derived values untouched", () => {
    const system = { force: 1.234, derived: 3.456, _u: { force: "kN", derived: "m" } };
    const snapped = snapProblemGivens(system, ["force"], {
        force: { unit: "N", dimension: DIMENSIONS.FORCE, typical: [500, 2000] },
        derived: { unit: "m", dimension: DIMENSIONS.LENGTH, typical: [0, 10] }
    });
    assert.equal(snapped.force, 1.25);
    assert.equal(snapped.derived, 3.456);
    assert.equal(system.force, 1.234, "input system is not mutated");
    assert.equal(snapped._u, system._u, "the selected unit plan is preserved");
});
test("US customary standards and mixed-unit ratios resolve through the shared registry", () => {
    assert.ok(Math.abs(convertUnitValue(7000, "gr", "lb_m", DIMENSIONS.MASS) - 1) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "ksi", "kip/in^2", DIMENSIONS.PRESSURE) - 1) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "ksf", "kip/ft^2", DIMENSIONS.PRESSURE) - 1) < 1e-12);
    assert.ok(Math.abs(convertUnitValue(1, "kg/kg", "gr/lbm") - 7000) < 1e-8);
    assert.ok(isDimEqual(getUnitAtomBag("klbm", DIMENSIONS.MASS).dimMap, getUnitAtomBag("lb_m", DIMENSIONS.MASS).dimMap));
    assert.ok(!isDimEqual(getUnitAtomBag("klbm", DIMENSIONS.MASS).dimMap, getUnitAtomBag("kip", DIMENSIONS.FORCE).dimMap), "klbm is mass and kip is force; the registry must not conflate them");
});
test("answer grading requires the exact requested dimensioned frame", () => {
    assert.equal(classifyAnswer(1000, 1000, 1e-6, "N", DIMENSIONS.FORCE, "N"), "correct");
    assert.equal(classifyAnswer(1, 1000, 1e-6, "N", DIMENSIONS.FORCE), "incorrect", "missing units are not inferred");
    assert.equal(classifyAnswer(850, 1000, 1e-6, "N", DIMENSIONS.FORCE, "N"), "incorrect");
    assert.equal(classifyAnswer(1, 1000, 1e-6, "N", DIMENSIONS.FORCE, "kN"), "incorrect");
    assert.equal(classifyAnswer(1, 9.80665, 1e-6, "N", DIMENSIONS.FORCE, "kg_f"), "incorrect");
});
test("answer grading rejects alternate registered frames across physical dimensions", () => {
    const cases = [
        { value: 100, candidate: "cm", target: "m", dimension: DIMENSIONS.LENGTH },
        { value: 1, candidate: "bar", target: "kPa", dimension: DIMENSIONS.PRESSURE },
        { value: 1, candidate: "lbm", target: "kg", dimension: DIMENSIONS.MASS }
    ];
    for (const item of cases) {
        const expected = convertUnitValue(item.value, item.candidate, item.target, item.dimension);
        assert.notEqual(expected, item.value, `${item.candidate} and ${item.target} must exercise a scale difference`);
        assert.equal(classifyAnswer(item.value, expected, 1e-5, item.target, item.dimension), "incorrect", `${item.value} ${item.candidate} must not satisfy the required ${item.target} frame`);
        assert.equal(classifyAnswer(item.value, expected * 1.1, 1e-5, item.target, item.dimension), "incorrect", "same-dimensionality alone must not award credit when the converted value is wrong");
    }
});
test("answer input accepts explicit compound units without leaking the matched unit", () => {
    assert.deepEqual(parseAnswerInput("7,000 gr/lbm"), { value: 7000, unit: "gr/lbm" });
    assert.deepEqual(parseAnswerInput("1 000 N"), { value: 1000, unit: "N" });
    assert.deepEqual(parseAnswerInput("P = 1,234.5 N"), { value: 1234.5, unit: "N", variable: "P" });
    assert.deepEqual(parseAnswerInput("x: -2.5e3 kPa"), { value: -2500, unit: "kPa", variable: "x" });
    assert.deepEqual(parseAnswerInput(".5 m"), { value: 0.5, unit: "m" });
    assert.deepEqual(parseAnswerInput("1 000 000 kg"), { value: 1000000, unit: "kg" });
    assert.equal(parseAnswerInput("1,00 N"), null);
    assert.equal(parseAnswerInput("1 00 N"), null);
    assert.equal(parseAnswerInput("1,234 567 N"), null);
    assert.equal(parseAnswerInput("1e N"), null);
    assert.equal(parseAnswerInput("NaN N"), null);
    assert.equal(parseAnswerInput(""), null);
    assert.equal(classifyAnswer(7000, 1, 1e-6, "kg/kg", null, "gr/lbm"), "incorrect");
    assert.equal(classifyAnswer(7000, 1, 1e-6, "kg/kg", null), "incorrect");
    assert.equal(classifyAnswer(1000, 1000, 1e-6, "N", DIMENSIONS.FORCE, "N"), "correct");
    assert.equal(classifyAnswer(1, 1000, 1e-6, "N", DIMENSIONS.FORCE, "kN"), "incorrect");
    assert.equal(classifyAnswer(1, 1, 1e-6, "N", DIMENSIONS.FORCE, "kN"), "incorrect");
});
test("constant classification separates exact constants from sampled physical parameters", () => {
    assert.equal(CONSTANTS_DB.g.constantClass, "environmental_parameter");
    assert.equal(CONSTANTS_DB.c_pa.constantClass, "material_property");
    assert.equal(CONSTANTS_DB.g.goalEligibility, "sampled-only");
    assert.equal(isGoalEligibleParameter("ordinary", { ordinary: {} }, {}), true);
    assert.equal(isGoalEligibleParameter("sigma", {
        sigma: { isConstant: true, constantClass: "defining_constant", goalEligibility: "never" }
    }, { _sampledParameters: new Set(["sigma"]) }), false);
    assert.equal(isGoalEligibleParameter("g", {
        g: { isConstant: true, constantClass: "environmental_parameter", goalEligibility: "sampled-only" }
    }, {}), false);
    assert.equal(isGoalEligibleParameter("g", {
        g: { isConstant: true, constantClass: "environmental_parameter", goalEligibility: "sampled-only" }
    }, { _sampledParameters: new Set(["g"]) }), true);
    // Shared registry entries must remain ineligible until sampled, even when
    // the topic does not duplicate them in its local varsDb.
    assert.equal(isGoalEligibleParameter("g", {}, {}), false);
    assert.equal(isGoalEligibleParameter("g", {}, { _sampledParameters: new Set(["g"]) }), true);
    assert.equal(isGoalEligibleParameter("c_pa", {}, {}), false);
    assert.equal(isGoalEligibleParameter("c_pa", {}, { _sampledParameters: new Set(["c_pa"]) }), true);
    // Eligibility policy is independent of the legacy rendering flag.
    assert.equal(isGoalEligibleParameter("ambient", {
        ambient: { isConstant: false, goalEligibility: "sampled-only" }
    }, {}), false);
    assert.equal(isGoalEligibleParameter("ambient", {
        ambient: { isConstant: false, goalEligibility: "sampled-only" }
    }, { _sampledParameters: new Set(["ambient"]) }), true);
});
test("answer input accepts explicit variable labels without changing ordinary numeric parsing", () => {
    assert.deepEqual(parseAnswerInput("P=65 kPa"), { value: 65, unit: "kPa", variable: "P" });
    assert.deepEqual(parseAnswerInput("x: 0.65"), { value: 0.65, unit: "", variable: "x" });
    assert.deepEqual(parseAnswerInput("65 cm"), { value: 65, unit: "cm" });
});
test("variable-aware partial credit distinguishes required, given, and DAG-only variables", () => {
    const problem = {
        varsDb: {
            target: { symbol: "x", name: "Target length", unit: "m", dimension: DIMENSIONS.LENGTH },
            required: { symbol: "y", name: "Other required length", unit: "m", dimension: DIMENSIONS.LENGTH },
            given: { symbol: "g", name: "Given length", unit: "m", dimension: DIMENSIONS.LENGTH },
            related: { symbol: "z", name: "Related length", unit: "m", dimension: DIMENSIONS.LENGTH }
        },
        system: {
            target: 0.65, required: 65, given: 65, related: 65,
            _u: { target: "m", required: "m", given: "m", related: "m" },
            _displaySymbols: { target: "x", required: "y", given: "g", related: "z" }
        },
        solution: [{ targetVar: "target" }, { targetVar: "required" }],
        givens: ["given"],
        solverRelations: [{ nodes: ["target", "required", "given", "related"] }]
    };
    const step = { targetVar: "target" };
    const tol = 1e-6;
    const required = classifyVariableAnswer({ variable: "y", value: 65, unit: "m" }, step, problem, tol);
    const given = classifyVariableAnswer({ variable: "g", value: 65, unit: "m" }, step, problem, tol);
    const related = classifyVariableAnswer({ variable: "z", value: 65, unit: "m" }, step, problem, tol);
    const converted = classifyVariableAnswer({ variable: "y", value: 6500, unit: "cm" }, step, problem, tol);
    assert.equal(required.role, "another-required");
    assert.equal(given.role, "given");
    assert.equal(related.role, "dag-connected");
    assert.ok(required.credit > given.credit && given.credit > related.credit);
    assert.equal(converted, null, "a different unit frame cannot earn variable-aware partial credit");
    assert.equal(classifyVariableAnswer({ variable: "missing", value: 65, unit: "m" }, step, problem, tol), null);
    assert.equal(classifyVariableAnswer({ variable: "y", value: 64, unit: "m" }, step, problem, tol), null);
    problem.varsDb.disconnected = { symbol: "q", name: "Unconnected length", unit: "m", dimension: DIMENSIONS.LENGTH };
    problem.system.disconnected = 65;
    problem.system._u.disconnected = "m";
    problem.system._displaySymbols.disconnected = "q";
    assert.equal(classifyVariableAnswer({ variable: "q", value: 65, unit: "m" }, step, problem, tol), null);
    assert.equal(classifyVariableAnswer({ variable: "x", value: 0.65, unit: "m" }, step, problem, tol).status, "correct-variable");
});
test("dynamic and kinematic viscosity have distinct dimensions and source-defined engineering forms", () => {
    const dynamic = getUnitAtomBag("Pa*s");
    const kinematic = getUnitAtomBag("m^2/s");
    assert.ok(isDimEqual(dynamic.dimMap, { M: 1, L: -1, T: -1 }));
    assert.ok(isDimEqual(kinematic.dimMap, { L: 2, T: -1 }));
    assert.equal(isDimEqual(dynamic.dimMap, kinematic.dimMap), false);
    const dynamicCategory = cats.find(category => category.label === "Dynamic viscosity");
    const kinematicCategory = cats.find(category => category.label === "Kinematic viscosity");
    assert.ok(dynamicCategory, "dynamic viscosity must have its own unit-picker category");
    assert.ok(kinematicCategory, "kinematic viscosity must have its own unit-picker category");
    const conversions = [
        ["cP", "mPa*s", 1],
        ["P", "Pa*s", 0.1],
        ["cSt", "mm^2/s", 1],
        ["St", "m^2/s", 1e-4],
        ["lb_m/(ft*s)", "Pa*s", 1.488164],
        ["lb_m/(ft*h)", "Pa*s", 4.133789e-4],
        ["pdl*s/ft^2", "Pa*s", 1.488164],
        ["lb_f*s/ft^2", "Pa*s", 47.88026],
        ["lb_f*s/in^2", "Pa*s", 6894.757],
        ["slug/(ft*s)", "Pa*s", 47.88026],
        ["ft^2/s", "m^2/s", 0.09290304]
    ];
    for (const [from, to, expected] of conversions) {
        assert.ok(isRegisteredUnitChoice(from), `${from} must be selectable`);
        const actual = convertUnitValue(1, from, to);
        assert.ok(Math.abs(actual - expected) <= Math.max(1e-10, Math.abs(expected) * 1e-6), `1 ${from} should convert to ${expected} ${to}, received ${actual}`);
    }
    assert.throws(() => convertUnitValue(1, "cP", "cSt"), /dimension|unit/i);
});
test("NIST volume and capacity units preserve U.S., Imperial, dry, liquid, and survey-foot distinctions", () => {
    const conversions = [
        ["gal", "L", 3.785411784],
        ["qt", "L", 0.946352946],
        ["imp_gal", "L", 4.54609],
        ["bbl", "m^3", 0.158987294928],
        ["bu", "m^3", 0.03523907016688],
        ["cord", "m^3", 3.624556363776],
        ["in^3", "m^3", 0.000016387064],
        ["yd^3", "m^3", 0.764554857984],
        ["mi^3", "m^3", 4168181825.44058],
        ["cup", "m^3", 0.0002365882365],
        ["fl_oz", "m^3", 0.0000295735295625],
        ["imp_fl_oz", "m^3", 0.0000284130625],
        ["us_gi", "m^3", 0.00011829411825],
        ["imp_gi", "m^3", 0.0001420653125],
        ["pk", "m^3", 0.00880976754172],
        ["dry_pt", "m^3", 0.0005506104713575],
        ["liq_pt", "m^3", 0.000473176473],
        ["dry_qt", "m^3", 0.001101220942715],
        ["st", "m^3", 1],
        ["tbsp", "m^3", 0.00001478676478125],
        ["tsp", "m^3", 0.00000492892159375],
        ["ton_reg", "m^3", 2.8316846592],
        ["acre_ft", "m^3", 1233.4892384681489],
        ["acre", "m^2", 4046.8726098742513],
        ["ftUS", "m", 0.3048006096012192],
        ["mi", "m", 1609.344],
        ["nmi", "m", 1852]
    ];
    for (const [from, to, expected] of conversions) {
        assert.ok(isRegisteredUnitChoice(from), `${from} must be selectable`);
        const actual = convertUnitValue(1, from, to);
        assert.ok(Math.abs(actual - expected) <= Math.max(1e-10, Math.abs(expected) * 1e-7), `1 ${from} should convert to ${expected} ${to}, received ${actual}`);
    }
    assert.equal(convertUnitValue(1, "bbl", "gal"), 42);
    assert.ok(Math.abs(convertUnitValue(1, "cord", "ft^3") - 128) < 1e-12);
    assert.equal(convertUnitValue(1, "bu", "pk"), 4);
    assert.equal(convertUnitValue(1, "dry_qt", "dry_pt"), 2);
    assert.equal(convertUnitValue(1, "liq_pt", "qt"), 0.5);
    assert.ok(Math.abs(convertUnitValue(1, "acre_ft", "acre*ftUS") - 1) < 1e-10);
});
test("compound unit formatting preserves fractional exponents in typed derived units", () => {
    const siUnit = "N^0.5*s/m";
    const usUnit = "lb_f^0.5*min/ft";
    const siBag = getUnitAtomBag(siUnit);
    const usBag = getUnitAtomBag(usUnit);
    assert.equal(siBag.isUnknown, false);
    assert.equal(usBag.isUnknown, false);
    assert.deepEqual(siBag.dimMap, { M: 0.5, L: -0.5 });
    assert.deepEqual(usBag.dimMap, siBag.dimMap);
    assert.ok(unitToTex(siUnit).includes("^{0.5}"), "SI Buckingham coefficient units must render the square-root exponent");
    assert.ok(unitToTex(usUnit).includes("^{0.5}"), "US Buckingham coefficient units must render the square-root exponent");
});
test("Philippine peso is a distinct currency dimension with no implied foreign-exchange conversion", () => {
    assert.ok(isRegisteredUnitChoice("PHP"));
    const php = getUnitAtomBag("PHP");
    assert.equal(php.isUnknown, false);
    assert.deepEqual(php.dimMap, { Cur: 1 });
    assert.equal(convertUnitValue(1250, "PHP", "PHP"), 1250);
    assert.throws(() => convertUnitValue(1, "PHP", "USD"), /unit|dimension|unknown/i);
});
