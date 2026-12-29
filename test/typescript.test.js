import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { inspectCanonicalPhysicalDomain } from "../src/core/physics/physical-domain.js";
import { auditThemeContrast, parseCssRules } from "../src/core/contrast.js";
import { DIMENSIONS, DISPLAY_SIG_FIGS, DISPLAY_MAX_DECIMALS, MIN_DISPLAY_MAGNITUDE, MIN_DISPLAY_FLOOR, displayFloorOk, addSeparators, formatScientific, fmtSigFig, formatGivenValue, targetLabel } from "../src/core/physics/dimensions.js";
import { fileURLToPath } from "node:url";
import { fmtScale, formatPairConversion, formatComponentMismatch, buildCompoundTokenConversions, isCanonicalScaleFactor } from "../src/cas/units/scales.js";
import { CONSTANTS_DB, getConstantValue } from "../src/core/physics/constants_registry.js";
import { tokenizeUnitExpr, parseUnitAST, flattenUnitAST } from "../src/cas/units/ast.js";
import { tokenizeExpr, parseMathAST, astToExprStr, getAstIdentifiers, astHasVariable, countVariableOccurrences, unwrapGroup, evalAST } from "../src/cas/ast.js";
import { isReservedMathToken, resolveCanonicalKey, flattenFractions, isolateVariable } from "../src/cas/algebra.js";
import { toLatexSymbol, stripOuterParens, astToLatex, casToTex } from "../src/cas/latex.js";
import { auditExpressionDimensions, auditEquationDimensions, auditEquationEntity } from "../src/cas/units/dimensional_analysis.js";
import { analyzeTempAST, solveUnitAlgebra } from "../src/cas/units/analysis.js";
import { evaluatePhysicalAST, isExpressionInDegrees } from "../src/cas/units/evaluator.js";
import * as unitSystem from "../src/cas/units/index.js";
import { applyProblemUnitSampling, candidateUnitsFor, makeDraw, sampleByInverseTokens, sampleSystemMode, weightedCandidateOrder } from "../src/core/physics/unit_sampler.js";
import { convertUnitValue, getUnitAtomBag, getUnitKind, getUnitQuantityKind } from "../src/cas/units/definitions.js";
import * as masteryConstants from "../src/mastery/constants.js";
import { betaVariance, normalizeSelectionMasses, sampleBetaPosterior, sampleCategoricalIndex, samplePosteriorMastery, weightedSampleOrder } from "../src/mastery/statistics.js";
import { buildEquationMaterialProjection, formulaComplexity } from "../src/mastery/material.js";
import { defineEquation, getSolverRelations } from "../src/core/knowledge/equation.js";
import { solveDAG } from "../src/core/knowledge/graph_solver.js";
import { HVAC_BASE_VARS } from "../src/topics/hvac/common/hvac_base_schema.js";
import { saturationPressurePa, dewFrostPointFromPressurePa } from "../src/topics/hvac/common/saturation_pressure.js";
import { AIR_PROPERTIES_VARS_DB } from "../src/topics/hvac/air_properties/schema.js";
import { AIR_PROPERTIES_RELATIONS } from "../src/topics/hvac/air_properties/relations.js";
import { airPropertiesTopic } from "../src/topics/hvac/air_properties/index.js";
import { createAirPropertiesSystem } from "../src/topics/hvac/air_properties/system.js";
import { pureOutsideAirTopic } from "../src/topics/hvac/air_handling/pure_outside_air/index.js";
import { mixedAirTopic } from "../src/topics/hvac/air_handling/outside_air_with_return/index.js";
import { bypassAirTopic } from "../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/index.js";
import { PSYCHROMETRIC_BASE_RELATIONS } from "../src/topics/hvac/common/psychrometric_base_relations.js";
import { BASE_GEAR_VARS } from "../src/topics/machine_design/common/gear_base_schema.js";
import { cantileverLeafTopic } from "../src/topics/machine_design/springs/cantilever_leaf/index.js";
import { helicalCoilTopic } from "../src/topics/machine_design/springs/helical_coil/index.js";
import { periodFrequencyTopic } from "../src/topics/machine_design/springs/period_frequency/index.js";
import { springParallelTopic } from "../src/topics/machine_design/springs/systems/parallel/index.js";
import { springSeriesTopic } from "../src/topics/machine_design/springs/systems/series/index.js";
import { createSpringSystemBaseRelations, SPRING_SYSTEM_RATE_EQUATION } from "../src/topics/machine_design/springs/systems/common/relations.js";
import { BASE_GEAR_RELATIONS } from "../src/topics/machine_design/common/gear_base_relations.js";
import { STRESS_BASE_VARS } from "../src/topics/machine_design/common/stress_base_schema.js";
import { SHAFT_BASE_VARS } from "../src/topics/machine_design/common/shaft_base_schema.js";
import { EQ_BASE_HOOKES_AXIAL } from "../src/topics/machine_design/common/stress_base_relations.js";
import { EQ_BASE_SHAFT_POWER } from "../src/topics/machine_design/common/shaft_base_relations.js";
import { dieselCycleTopic } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/index.js";
import { dieselEngineTopic } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_engine/index.js";
import { dieselHeatBalanceTopic } from "../src/topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/index.js";
import { formatStudySessionTime } from "../src/core/study/study_session_format.js";
import { SELECTED_TOPICS_KEY, SELECTED_MCQS_KEY, loadSelectedTopicIds, loadSelectedMcqIds, normalizeCurriculumSelection } from "../src/core/study/selection_storage.js";
import { STUDY_PROBLEM_SESSION_STORAGE_KEY } from "../src/core/problem/problem_session.js";
import { getStudyProblemSessionStorageKeys, listStudyProblemSessionStorageKeys } from "../src/core/study/study_problem_session_storage.js";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
test("all emitting application TypeScript projects reject explicit any and compiler suppression", () => {
    const projectPaths = [
        "tsconfig.physical-domain.json",
        "tsconfig.study.json",
        "tsconfig.derivation.json",
        "tsconfig.mcq.json"
    ];
    const sourcePaths = new Set();
    for (const relativeConfig of projectPaths) {
        const configPath = path.join(root, relativeConfig);
        const config = ts.readConfigFile(configPath, ts.sys.readFile);
        assert.equal(config.error, undefined, relativeConfig + " must be readable");
        const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
        assert.equal(parsed.errors.length, 0, relativeConfig + " must parse without diagnostics");
        for (const fileName of parsed.fileNames) {
            const relative = path.relative(root, fileName).split(path.sep).join("/");
            const isRootEntrypoint = relative === "app.ts";
            if (!isRootEntrypoint && (!relative.startsWith("src/") || !relative.endsWith(".ts") || relative.endsWith(".d.ts")))
                continue;
            sourcePaths.add(path.resolve(fileName));
        }
    }
    const violations = [];
    for (const fileName of [...sourcePaths].sort()) {
        const text = readFileSync(fileName, "utf8");
        const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
        const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
        let token = scanner.scan();
        while (token !== ts.SyntaxKind.EndOfFileToken) {
            if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) {
                const comment = scanner.getTokenText();
                if (comment.includes("@ts-ignore") || comment.includes("@ts-nocheck")) {
                    violations.push(path.relative(root, fileName) + ": compiler suppression directive");
                }
            }
            token = scanner.scan();
        }
        const visit = node => {
            if (node.kind === ts.SyntaxKind.AnyKeyword) {
                const location = source.getLineAndCharacterOfPosition(node.getStart(source));
                violations.push(path.relative(root, fileName) + ":" + (location.line + 1) + ": explicit any type");
            }
            ts.forEachChild(node, visit);
        };
        visit(source);
    }
    assert.ok(sourcePaths.size > 0, "strict TypeScript projects must contain application sources");
    assert.deepEqual(violations, [], violations.join("\n"));
});
test("every emitted application TypeScript module is covered by trusted output-promotion profiles", () => {
    const projectPaths = [
        "tsconfig.physical-domain.json",
        "tsconfig.study.json",
        "tsconfig.derivation.json",
        "tsconfig.mcq.json"
    ];
    const emittedOutputs = new Set();
    for (const relativeConfig of projectPaths) {
        const configPath = path.join(root, relativeConfig);
        const config = ts.readConfigFile(configPath, ts.sys.readFile);
        assert.equal(config.error, undefined, relativeConfig + " must be readable");
        const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
        assert.equal(parsed.errors.length, 0, relativeConfig + " must parse without diagnostics");
        if (parsed.options.noEmit)
            continue;
        for (const fileName of parsed.fileNames) {
            const sourcePath = path.relative(root, fileName).split(path.sep).join("/");
            const isRootEntrypoint = sourcePath === "app.ts";
            if (!isRootEntrypoint && (!sourcePath.startsWith("src/") || !sourcePath.endsWith(".ts") || sourcePath.endsWith(".d.ts")))
                continue;
            for (const outputFile of ts.getOutputFileNames(parsed, fileName, false)) {
                const outputPath = path.relative(root, outputFile).split(path.sep).join("/");
                if (outputPath === "app.js" || (outputPath.startsWith("src/") && outputPath.endsWith(".js")))
                    emittedOutputs.add(outputPath);
            }
        }
    }
    const tasks = JSON.parse(readFileSync(path.join(root, "scripts/agent-workspace/tasks.json"), "utf8"));
    assert.ok(emittedOutputs.size > 0, "emitting TypeScript projects must produce application JavaScript outputs");
    for (const profileName of ["typescript-focused", "full-verification"]) {
        const profile = tasks.tasks[profileName];
        assert.ok(profile, profileName + " trusted promotion profile must exist");
        const allowlisted = new Set(profile.outputPaths);
        const missing = [...emittedOutputs].filter(outputPath => !allowlisted.has(outputPath)).sort();
        assert.deepEqual(missing, [], profileName + " must allowlist every emitted TypeScript output");
        assert.equal(allowlisted.size, profile.outputPaths.length, profileName + " output allowlist must not contain duplicates");
    }
});
test("compile-time test contracts are typechecked but never emitted by application builds", () => {
    const rootConfigPath = path.join(root, "tsconfig.json");
    const rootConfig = ts.readConfigFile(rootConfigPath, ts.sys.readFile);
    assert.equal(rootConfig.error, undefined, "root TypeScript configuration must be readable");
    const rootParsed = ts.parseJsonConfigFileContent(rootConfig.config, ts.sys, root, undefined, rootConfigPath);
    assert.equal(rootParsed.errors.length, 0, "root TypeScript configuration must parse");
    assert.equal(rootParsed.options.noEmit, true, "root contract typecheck must not emit JavaScript");
    assert.ok(rootParsed.fileNames.some(fileName => path.relative(root, fileName).split(path.sep).join("/").startsWith("test/types/")), "root no-emit typecheck must include compile-time contract fixtures");
    for (const relativeConfig of [
        "tsconfig.physical-domain.json",
        "tsconfig.study.json",
        "tsconfig.derivation.json",
        "tsconfig.mcq.json"
    ]) {
        const configPath = path.join(root, relativeConfig);
        const config = ts.readConfigFile(configPath, ts.sys.readFile);
        assert.equal(config.error, undefined, relativeConfig + " must be readable");
        const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
        assert.equal(parsed.errors.length, 0, relativeConfig + " must parse");
        const fixtures = parsed.fileNames
            .map(fileName => path.relative(root, fileName).split(path.sep).join("/"))
            .filter(fileName => fileName.startsWith("test/types/"));
        assert.deepEqual(fixtures, [], relativeConfig + " must not emit compile-time test fixtures");
    }
});
test("strict TypeScript domain contracts compile without diagnostics", () => {
    const configPath = path.join(root, "tsconfig.json");
    const config = ts.readConfigFile(configPath, ts.sys.readFile);
    assert.equal(config.error, undefined, "TypeScript configuration must be readable");
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    const program = ts.createProgram(parsed.fileNames, parsed.options);
    const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
    const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCurrentDirectory: ts.sys.getCurrentDirectory,
        getCanonicalFileName: fileName => fileName,
        getNewLine: () => ts.sys.newLine
    });
    assert.equal(diagnostics.length, 0, message);
});
test("compiled physical-domain evaluator preserves domain semantics", () => {
    assert.equal(inspectCanonicalPhysicalDomain(0, { positive: true }, {})?.reason, "below-minimum");
    assert.equal(inspectCanonicalPhysicalDomain(0, { nonNegative: true }, {}), null);
    assert.equal(inspectCanonicalPhysicalDomain(10, { max: 10, maxInclusive: false }, {})?.reason, "above-maximum");
    assert.equal(inspectCanonicalPhysicalDomain(2.5, { integer: true }, {})?.reason, "must-be-integer");
    assert.equal(inspectCanonicalPhysicalDomain(3, { oneOf: [1, 2] }, {})?.reason, "not-in-allowed-values");
    assert.equal(inspectCanonicalPhysicalDomain(Number.NaN, {}, {})?.reason, "not-finite");
});
test("dimensions registry and formatter constants preserve their public contract", () => {
    assert.equal(DIMENSIONS.LENGTH, "Length");
    assert.equal(DIMENSIONS.STRESS, "Pressure / Stress");
    assert.equal(DISPLAY_SIG_FIGS, 6);
    assert.equal(DISPLAY_MAX_DECIMALS, 6);
    assert.equal(MIN_DISPLAY_MAGNITUDE, 0.0995);
    assert.equal(MIN_DISPLAY_FLOOR, 0.001);
});
test("display floor rejects non-finite and sub-floor values", () => {
    assert.equal(displayFloorOk(0), true);
    assert.equal(displayFloorOk(1), true);
    assert.equal(displayFloorOk(-1), true);
    assert.equal(displayFloorOk(0.0009), false);
    assert.equal(displayFloorOk(Number.NaN), false);
    assert.equal(displayFloorOk(Number.POSITIVE_INFINITY), false);
    assert.equal(displayFloorOk("1"), false);
});
test("number separators preserve decimals and the KaTeX separator token", () => {
    assert.equal(addSeparators("1234567.8900"), "1,234,567.8900");
    assert.equal(addSeparators("-1234567.5", true), "-1{,}234{,}567.5");
    assert.equal(addSeparators(null), "");
    assert.equal(addSeparators(undefined), "");
});
test("scientific notation preserves zero, exponent formatting, and LaTeX output", () => {
    assert.equal(formatScientific(0), "0");
    assert.equal(formatScientific(1234, 4), "1.234e3");
    assert.equal(formatScientific(1e-9, 4, true), "1 \\times 10^{-9}");
    assert.equal(formatScientific(Number.NaN), "");
    assert.equal(formatScientific(null), "");
});
test("significant-figure formatting preserves positional and scientific rules", () => {
    assert.equal(fmtSigFig(1234567), "1,234,567");
    assert.equal(fmtSigFig(1.23456789), "1.23457");
    assert.equal(fmtSigFig(0.0000001), "1e-7");
    assert.equal(fmtSigFig(1234, 4, true, { scientific: true }), "1.234 \\times 10^{3}");
    assert.equal(fmtSigFig(Number.NaN), "");
});
test("constant given formatting preserves matching source display strings", () => {
    assert.equal(formatGivenValue(9.80665, { isConstant: true, unit: "m/s^2", display: "9.80665" }, true, "m/s^2"), "9.80665");
    assert.equal(formatGivenValue(9.80665, { isConstant: true, unit: "m/s^2", display: "9.81" }, true, "m/s^2"), "9.80665");
    assert.equal(formatGivenValue(9.80665, { isConstant: true, unit: "m/s^2", display: "g" }, true, "m/s^2"), "g");
    assert.equal(formatGivenValue(9.80665, { isConstant: true, unit: "m/s^2", display: "9.80665" }, true, "ft/s^2"), "9.80665");
});
test("target labels retain dimensionless, degree, percentage, TeX, and interactive-unit output", () => {
    assert.equal(targetLabel("Ratio", "r", "ratio"), "Ratio (r)");
    assert.equal(targetLabel("Angle", "theta", "deg"), "Angle (theta) in °");
    assert.equal(targetLabel("Efficiency", "eta", "%"), "Efficiency (eta) in %");
    assert.equal(targetLabel("Length", "L", "m", "\\mathrm{m}"), "Length (L) in $\\mathrm{m}$");
    assert.equal(targetLabel("Length", "L", "m", "\\mathrm{m}", "L"), "Length (L) in <span class=\"interactive-unit\" data-var=\"L\">$\\mathrm{m}$</span>");
});
test("engineering constants preserve registry metadata and SI/US lookup semantics", () => {
    assert.equal(Object.isFrozen(CONSTANTS_DB), true);
    assert.equal(Object.keys(CONSTANTS_DB).length, 13);
    assert.equal(CONSTANTS_DB.g.dimension, "Linear Acceleration");
    assert.equal(CONSTANTS_DB.g.aliases.includes("Gravity"), true);
    assert.equal(getConstantValue("g"), 9.81);
    assert.equal(getConstantValue("g", "US"), 32.2);
    assert.equal(getConstantValue("P_ref", "US"), 14.5037738);
    assert.equal(getConstantValue("not-a-constant"), 0);
    assert.equal(getConstantValue("g", "unexpected-system"), 9.81);
});
test("unit AST lexer, precedence, grouping, and denominator flattening remain stable", () => {
    assert.deepEqual(tokenizeUnitExpr("kg*m/s^2").map(token => token.type), ["id", "op", "id", "op", "id", "op", "num"]);
    const factors = flattenUnitAST(parseUnitAST("kg*m/s^2"));
    assert.deepEqual(factors, [
        { prefix: "kilo", base: "gram", power: 1 },
        { prefix: null, base: "meter", power: 1 },
        { prefix: null, base: "second", power: -2 }
    ]);
    const grouped = flattenUnitAST(parseUnitAST("kg/(m*s)"));
    assert.deepEqual(grouped, [
        { prefix: "kilo", base: "gram", power: 1 },
        { prefix: null, base: "meter", power: -1 },
        { prefix: null, base: "second", power: -1 }
    ]);
    assert.deepEqual(flattenUnitAST(parseUnitAST("m^2/s^2")), [
        { prefix: null, base: "meter", power: 2 },
        { prefix: null, base: "second", power: -2 }
    ]);
});
test("typed unit registry preserves representative conversion and affine metadata", () => {
    assert.equal(convertUnitValue(1, "m", "cm"), 100);
    assert.equal(convertUnitValue(1, "kg", "g"), 1000);
    assert.equal(getUnitKind("°C"), "point");
    assert.equal(getUnitKind("Δ°C"), "delta");
    assert.equal(getUnitQuantityKind("rpm"), "cyclic-frequency");
    assert.equal(getUnitAtomBag("m/s^2").dimMap.L, 1);
    assert.equal(getUnitAtomBag("m/s^2").dimMap.T, -2);
});
test("typed unit scale presentation preserves canonical factors and component conversion contracts", () => {
    assert.equal(fmtScale(0.000000123), "1.23 \\times 10^{-7}");
    assert.equal(isCanonicalScaleFactor(1000), true);
    assert.equal(isCanonicalScaleFactor(Number.NaN), false);
    const same = formatPairConversion("m", "m");
    assert.equal(same.tex, "");
    assert.equal(same.scalar, null);
    assert.deepEqual(same.scalars, []);
    assert.equal(same.isDecomposed, false);
    const mismatch = formatComponentMismatch("m/h", "cm/min");
    assert.equal(typeof mismatch.tex, "string");
    assert.equal(Array.isArray(mismatch.scalars), true);
    assert.equal(typeof mismatch.isComponentBijection, "boolean");
    const compound = buildCompoundTokenConversions([{ tok: "v", uName: "m/s", dim: "Linear Velocity", exp: 1 }], "km/h");
    assert.equal(typeof compound.globalConvTex, "string");
    assert.equal(typeof compound.resolvedUnitsByToken.v, "string");
});
test("CAS expression AST preserves precedence, traversal, and numerical evaluation", () => {
    assert.deepEqual(tokenizeExpr("2*x+pi").map(token => token.type), ["num", "op", "id", "op", "id"]);
    assert.equal(astToExprStr(parseMathAST("A/(B*C)")), "A / (B * C)");
    assert.equal(astToExprStr(parseMathAST("-(A+B)")), "-(A + B)");
    const expression = parseMathAST("2*(A+B)-sin(theta)");
    assert.deepEqual(getAstIdentifiers(expression), ["A", "B", "theta"]);
    assert.equal(astHasVariable(expression, "theta"), true);
    assert.equal(countVariableOccurrences(parseMathAST("x+x^2"), "x"), 2);
    assert.equal(evalAST(parseMathAST("sqrt(x^2)+sin(theta)"), { x: 3, theta: 0 }), 3);
    assert.equal(evalAST(parseMathAST("sin(theta)"), { theta: 90 }, () => Math.PI / 2), 1);
    assert.equal(unwrapGroup(parseMathAST("(x)"))?.type, "id");
    assert.equal(unwrapGroup(undefined), undefined);
});
test("CAS algebra and LaTeX preserve canonical symbols and equation rendering", () => {
    const varsDb = { velocity: { aliases: ["v"], symbol: "v" } };
    assert.equal(isReservedMathToken("sin"), true);
    assert.equal(isReservedMathToken("velocity"), false);
    assert.equal(resolveCanonicalKey("v", varsDb), "velocity");
    assert.equal(toLatexSymbol("pi"), "\\pi");
    assert.equal(stripOuterParens("\\left(a\\right)"), "a");
    assert.equal(astToLatex(parseMathAST("a/b")), "\\cfrac{a}{b}");
    assert.equal(casToTex("pi + phi"), "\\pi + \\phi");
    const isolated = isolateVariable("y = A * x * B / C", "x");
    assert.equal(isolated.success, true);
    assert.equal(getAstIdentifiers(isolated.isolatedAST).includes("x"), false);
    assert.ok(flattenFractions(parseMathAST("A/(B/C)")));
});
test("dimensional audit preserves mismatch, consistency, and equation-variant diagnostics", () => {
    const varsDb = {
        x: { name: "Length output", dimension: DIMENSIONS.LENGTH, unit: "m" },
        a: { name: "Length input A", dimension: DIMENSIONS.LENGTH, unit: "m" },
        b: { name: "Length input B", dimension: DIMENSIONS.LENGTH, unit: "m" },
        t: { name: "Time input", dimension: DIMENSIONS.TIME, unit: "s" }
    };
    assert.equal(auditExpressionDimensions("a + b", "x", varsDb).status, "consistent");
    assert.equal(auditExpressionDimensions("a + t", "x", varsDb).status, "mismatch");
    assert.equal(auditEquationDimensions("x = a + b", varsDb).status, "consistent");
    assert.equal(auditEquationDimensions("x = a + t", varsDb).status, "mismatch");
    const entity = auditEquationEntity({
        baseFormula: "x = a + b",
        variants: { valid: { baseFormula: "x = a + b" }, invalid: { formula: "x = a + t" } }
    }, varsDb);
    assert.equal(entity.base.status, "consistent");
    assert.equal(entity.variants.valid?.status, "consistent");
    assert.equal(entity.variants.invalid?.status, "mismatch");
});
test("unit sampler preserves forced modes, deterministic injected draws, and display-unit eligibility", () => {
    assert.equal(sampleSystemMode("SI"), "SI");
    assert.equal(sampleSystemMode("US"), "US");
    assert.equal(sampleSystemMode("MIXED"), "MIXED");
    const draw = makeDraw({ x: { typical: [10, 20] } }, () => 0.5);
    assert.equal(draw("x"), 15);
    const candidates = [{ unit: "m", tokens: 1 }, { unit: "km", tokens: 1 }];
    assert.deepEqual(weightedCandidateOrder(candidates).map(candidate => candidate.unit).sort(), ["km", "m"]);
    assert.ok(candidateUnitsFor("SI", DIMENSIONS.LENGTH, "m").some(candidate => candidate.unit === "m"));
    const state = { x: 2, _u: { x: "m" } };
    const sampled = applyProblemUnitSampling(state, { x: { dimension: DIMENSIONS.LENGTH, unit: "m" } }, "SI");
    assert.equal(sampled?.sys, "SI");
    assert.equal(typeof sampled?.x, "number");
});
test("unit sampler preserves the random draw budget of each selection primitive", () => {
    const originalRandom = Math.random;
    let draws = 0;
    try {
        Math.random = () => { draws++; return 0.5; };
        weightedCandidateOrder([
            { unit: "m", tokens: 1 },
            { unit: "km", tokens: 2 },
            { unit: "ft", tokens: 3 }
        ]);
        assert.equal(draws, 3, "weighted ordering consumes one draw per candidate");
        draws = 0;
        assert.equal(sampleByInverseTokens([{ unit: "m", tokens: 1 }, { unit: "ft", tokens: 2 }]), "m");
        assert.equal(draws, 1, "inverse-token sampling consumes one draw for multiple candidates");
        draws = 0;
        assert.equal(sampleByInverseTokens([{ unit: "m", tokens: 1 }]), "m");
        assert.equal(draws, 0, "single-candidate sampling consumes no draw");
        draws = 0;
        assert.equal(sampleSystemMode(null), "US");
        assert.equal(draws, 1, "unforced system selection consumes one draw");
    }
    finally {
        Math.random = originalRandom;
    }
});
test("mastery primitives preserve Fibonacci schedules, posterior bounds, and categorical selection", () => {
    assert.equal(masteryConstants.fib(8), 21);
    assert.equal(masteryConstants.phi(0), 1);
    assert.equal(masteryConstants.snapToFibonacci(4), 3);
    assert.ok(Math.abs(betaVariance(2, 3) - 0.04) < 1e-12);
    assert.deepEqual(normalizeSelectionMasses([1, 2, 3]), [1 / 6, 2 / 6, 3 / 6]);
    assert.equal(sampleCategoricalIndex([0.25, 0.75], () => 0.1), 0);
    const posteriorDraw = sampleBetaPosterior(2, 3, () => 0.5);
    assert.ok(posteriorDraw >= 0 && posteriorDraw <= 1);
    assert.equal(posteriorDraw, sampleBetaPosterior(2, 3, () => 0.5));
    assert.equal(samplePosteriorMastery({ score: 1.4 }), 1);
    assert.deepEqual(weightedSampleOrder(["a", "bb"], item => item.length, () => 1, () => 0.5), ["bb", "a"]);
});
test("mastery material projection conserves shared equation identity across topic contexts", () => {
    const shared = { id: "eq_shared_a", masteryId: "shared_identity", baseFormula: "y = x + z" };
    const projection = buildEquationMaterialProjection([
        { id: "topic_a", equations: [shared] },
        { id: "topic_b", equations: [shared] }
    ]);
    assert.equal(projection.materialCount, 1);
    assert.ok(projection.materialMass > 0);
    assert.equal(projection.topics.reduce((sum, topic) => sum + topic.equations[0].materialWeight, 0), projection.materialMass);
    assert.equal(formulaComplexity(shared), projection.topics[0].equations[0].complexity);
});
test("unit-system public barrel exposes the complete typed unit API", () => {
    for (const name of [
        "parseUnitAST", "flattenUnitAST", "getUnitAtomBag",
        "formatPairConversion", "buildCompoundTokenConversions",
        "auditExpressionDimensions", "auditEquationDimensions",
        "analyzeTempAST", "solveUnitAlgebra", "evaluatePhysicalAST"
    ])
        assert.equal(typeof unitSystem[name], "function", `${name} must be publicly exported.`);
    assert.equal(typeof unitSystem.BASE_UNITS, "object");
});
test("unit analysis and physical evaluator retain coherent-unit evaluation behavior", () => {
    const varsDb = {
        x: { dimension: DIMENSIONS.LENGTH, unit: "m" },
        a: { dimension: DIMENSIONS.LENGTH, unit: "m" },
        b: { dimension: DIMENSIONS.LENGTH, unit: "m" }
    };
    const state = { a: 2, b: 3, _u: { x: "m", a: "m", b: "m" } };
    const ast = parseMathAST("a + b");
    const temperature = analyzeTempAST(ast, key => state._u[key], varsDb);
    assert.equal(temperature.tempState, "none");
    const analysis = solveUnitAlgebra(ast, state, "x", "m", varsDb);
    assert.equal(analysis.resultUnit, "m");
    const evaluated = evaluatePhysicalAST(ast, state, "x", varsDb);
    assert.equal(evaluated.value, 5);
    assert.equal(evaluated.dimensionalAudit?.status, "consistent");
    assert.equal(isExpressionInDegrees(parseMathAST("a"), state, varsDb), false);
});
test("DAG solver emits a concrete equation rendering for isolated target variables", () => {
    const equation = defineEquation({
        id: "typescript_solver_rendering",
        name: "Newton's second law",
        canonicalTex: "F = ma",
        formula: "F = m * a"
    });
    const relations = getSolverRelations([equation]);
    const steps = solveDAG(["m", "a"], { m: 2, a: 3, F: 6 }, relations);
    assert.equal(steps.length, 1);
    assert.equal(steps[0]?.targetVar, "F");
    assert.equal(steps[0]?.equationTex, "F = m * a");
});
test("HVAC base schema preserves pressure, temperature, and constant metadata", () => {
    assert.equal(HVAC_BASE_VARS.P_v.dimension, DIMENSIONS.PRESSURE);
    assert.equal(HVAC_BASE_VARS.t_db.domain.min, -273.15);
    assert.equal(HVAC_BASE_VARS.c_pa.valueSI, CONSTANTS_DB.c_pa.valueSI);
});
test("shared psychrometric and Machine Design foundations preserve canonical definitions", () => {
    assert.equal(PSYCHROMETRIC_BASE_RELATIONS.length, 11);
    assert.equal(PSYCHROMETRIC_BASE_RELATIONS[0]?.classification, "historical");
    assert.equal(BASE_GEAR_VARS.D_P1.baseVar, "D_P");
    assert.equal(BASE_GEAR_VARS.T_1.domain.integer, true);
    assert.equal(BASE_GEAR_RELATIONS.length, 8);
    assert.equal(STRESS_BASE_VARS.sigma.dimension, DIMENSIONS.STRESS);
    assert.equal(SHAFT_BASE_VARS.d.dimension, DIMENSIONS.LENGTH);
    assert.equal(EQ_BASE_HOOKES_AXIAL.id, "eq_base_hookes_axial");
    assert.equal(EQ_BASE_SHAFT_POWER.id, "eq_base_shaft_power");
});
test("phase-aware saturation helper preserves physical validity and inverse behavior", () => {
    const icePressure = saturationPressurePa(263.15, "auto");
    const waterPressure = saturationPressurePa(283.15, "auto");
    assert.ok(icePressure > 0 && waterPressure > icePressure);
    assert.equal(dewFrostPointFromPressurePa(icePressure).phase, "ice");
    assert.equal(dewFrostPointFromPressurePa(waterPressure).phase, "liquid");
    assert.throws(() => saturationPressurePa(170, "ice"), RangeError);
    assert.throws(() => saturationPressurePa(500, "liquid"), RangeError);
});
test("HVAC Air Properties topic preserves its schema, relation, and system contracts", () => {
    assert.equal(AIR_PROPERTIES_VARS_DB.t_db.typical[0], 28);
    assert.equal(AIR_PROPERTIES_VARS_DB.t_dp.domain.max, 200);
    assert.equal(AIR_PROPERTIES_RELATIONS.length, 11);
    assert.equal(airPropertiesTopic.id, "hvac_air_properties");
    const si = createAirPropertiesSystem({ sys: "SI", rng: () => 0.5 });
    const us = createAirPropertiesSystem({ sys: "US", rng: () => 0.5 });
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    assert.ok(Number.isFinite(si.t_dp));
    assert.ok(Number.isFinite(us.t_dp));
});
test("HVAC air-handling variants preserve mass/energy balances and SI/US projection", () => {
    const assertClose = (actual, expected, label) => {
        assert.ok(Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * 1e-9, `${label}: expected ${expected}, received ${actual}`);
    };
    const topics = [
        [pureOutsideAirTopic, "hvac_pure_outside_air"],
        [mixedAirTopic, "hvac_mixed_air"],
        [bypassAirTopic, "hvac_bypass_air"]
    ];
    for (const [topic, expectedId] of topics) {
        assert.equal(topic.id, expectedId);
        const si = topic.createSystem({ sys: "SI", rng: () => 0.5 });
        const us = topic.createSystem({ sys: "US", rng: () => 0.5 });
        assert.equal(si.sys, "SI");
        assert.equal(us.sys, "US");
        for (const [key, metadata] of Object.entries(topic.varsDb)) {
            assert.ok(Number.isFinite(si[key]), `${topic.id} SI ${key} must be finite`);
            assert.ok(Number.isFinite(us[key]), `${topic.id} US ${key} must be finite`);
            const projected = convertUnitValue(us[key], us._u[key], si._u[key], metadata.dimension);
            assertClose(projected, si[key], `${topic.id} SI/US projection for ${key}`);
        }
    }
    const pure = pureOutsideAirTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    assertClose(pure.q_c, pure.m_o * (pure.h_o - pure.h_s), "pure outside-air cooling load");
    const mixed = mixedAirTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    assertClose(mixed.m_m, mixed.m_o + mixed.m_r, "mixed-air mass balance");
    assertClose(mixed.m_m * mixed.h_m, mixed.m_o * mixed.h_o + mixed.m_r * mixed.h_r, "mixed-air enthalpy balance");
    assertClose(mixed.m_m * mixed.t_m, mixed.m_o * mixed.t_o + mixed.m_r * mixed.t_r, "mixed-air temperature balance");
    assertClose(mixed.q_c, mixed.m_m * (mixed.h_m - mixed.h_s), "mixed-air cooling load");
    const bypass = bypassAirTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    assertClose(bypass.m_m, bypass.m_o + bypass.m_r, "bypass-system mixed-air mass balance");
    assertClose(bypass.m_m * bypass.h_m, bypass.m_o * bypass.h_o + bypass.m_r * bypass.h_r, "bypass-system mixed-air enthalpy balance");
    assertClose(bypass.CF, 1 - bypass.BF, "contact factor definition");
    assertClose(bypass.BF, (bypass.h_s - bypass.h_adp) / (bypass.h_m - bypass.h_adp), "enthalpy bypass factor");
    assertClose(bypass.BF, (bypass.t_s - bypass.t_adp) / (bypass.t_m - bypass.t_adp), "temperature bypass factor");
    assertClose(bypass.q_c, bypass.m_m * (bypass.h_m - bypass.h_s), "bypass-system cooling load");
    assertClose(bypass.q_rh, bypass.m_m * bypass.c_pa * (bypass.t_rh - bypass.t_s), "reheater sensible heat");
    assertClose(bypass.q_rh, bypass.m_m * (bypass.h_rh - bypass.h_s), "reheater enthalpy balance");
    // Random sources are expected in [0, 1), but clamp defensively so an exact
    // upper endpoint can never select an undefined fixture value.
    const pureLow = pureOutsideAirTopic.createSystem({ sys: "SI", rng: () => -1 });
    const pureHigh = pureOutsideAirTopic.createSystem({ sys: "SI", rng: () => 1 });
    assert.equal(pureLow.m_o, 2.5);
    assert.equal(pureHigh.m_o, 6.0);
    const mixedLow = mixedAirTopic.createSystem({ sys: "SI", rng: () => -1 });
    const mixedHigh = mixedAirTopic.createSystem({ sys: "SI", rng: () => 1 });
    assert.equal(mixedLow.m_o, 1.5);
    assert.equal(mixedLow.m_r, 6.0);
    assert.equal(mixedHigh.m_o, 2.5);
    assert.equal(mixedHigh.m_r, 8.0);
    const bypassLow = bypassAirTopic.createSystem({ sys: "SI", rng: () => -1 });
    const bypassHigh = bypassAirTopic.createSystem({ sys: "SI", rng: () => 1 });
    assert.equal(bypassLow.BF, 0.1);
    assert.equal(bypassHigh.BF, 0.25);
});
test("individual spring topics preserve their independent SI and US ground truths", () => {
    for (const sys of ["SI", "US"]) {
        const leaf = cantileverLeafTopic.createSystem({ sys });
        assert.equal(leaf.sys, sys);
        assert.equal(leaf.n_leaves, 6);
        assert.ok(Math.abs(leaf.k - leaf.F / leaf.delta) < 1e-10);
        assert.ok(Math.abs(leaf.M - leaf.F * leaf.L * (sys === "SI" ? 0.001 : 1)) < 1e-8);
        const expectedLeafEnergy = sys === "SI"
            ? convertUnitValue(0.5 * leaf.F * leaf.delta, "N*mm", "J")
            : 0.5 * leaf.F * leaf.delta;
        assert.ok(Math.abs(leaf.SPE - expectedLeafEnergy) < 1e-8);
        const coil = helicalCoilTopic.createSystem({ sys });
        assert.equal(coil.sys, sys);
        assert.ok(Math.abs(coil.K_c - coil.K_w / coil.K_s) < 1e-12);
        assert.ok(Math.abs(coil.delta - coil.F / coil.k) < 1e-10);
        assert.ok(Math.abs(coil.FL - (coil.n_e * coil.p + coil.k_end * coil.d_w)) < 1e-10);
        const expectedCoilEnergy = sys === "SI"
            ? convertUnitValue(0.5 * coil.F * coil.delta, "N*mm", "J")
            : 0.5 * coil.F * coil.delta;
        assert.ok(Math.abs(coil.SPE - expectedCoilEnergy) < 1e-8);
        assert.ok(Math.abs(coil.dF - (coil.F_2 - coil.F_1)) < 1e-12);
        assert.ok(Math.abs(coil.ddelta - (coil.delta_2 - coil.delta_1)) < 1e-12);
        const period = periodFrequencyTopic.createSystem({ sys });
        assert.equal(period.sys, sys);
        assert.ok(Math.abs(period.T_period * period.f - 1) < 1e-12);
        assert.ok(Math.abs(period.L_p - period.g * Math.pow(period.T_period / (2 * Math.PI), 2)) < 1e-10);
    }
});
test("series and parallel spring networks preserve their dynamic 2–4 element contracts", () => {
    for (const topic of [springSeriesTopic, springParallelTopic]) {
        assert.deepEqual(topic.countRange, [2, 4]);
        for (const sys of ["SI", "US"]) {
            for (const count of [2, 3, 4]) {
                const instance = topic.instantiate(count);
                const system = instance.createSystem({ sys });
                assert.equal(system.sys, sys);
                const rates = Array.from({ length: count }, (_, index) => system[`k_${index + 1}`]);
                const forces = Array.from({ length: count }, (_, index) => system[`F_${index + 1}`]);
                const deflections = Array.from({ length: count }, (_, index) => system[`delta_${index + 1}`]);
                for (const value of [...rates, ...forces, ...deflections])
                    assert.ok(Number.isFinite(value));
                if (topic === springSeriesTopic) {
                    assert.ok(Math.abs(system.k_T - 1 / rates.reduce((sum, rate) => sum + 1 / rate, 0)) < 1e-10);
                    for (const force of forces)
                        assert.ok(Math.abs(force - system.F_T) < 1e-10);
                    assert.ok(Math.abs(system.delta_T - deflections.reduce((sum, value) => sum + value, 0)) < 1e-10);
                }
                else {
                    assert.ok(Math.abs(system.k_T - rates.reduce((sum, rate) => sum + rate, 0)) < 1e-10);
                    for (const deflection of deflections)
                        assert.ok(Math.abs(deflection - system.delta_T) < 1e-10);
                    assert.ok(Math.abs(system.F_T - forces.reduce((sum, value) => sum + value, 0)) < 1e-10);
                }
            }
        }
    }
});
test("indexed spring-system relations remain identity-stable across repeated instantiation", () => {
    const first = createSpringSystemBaseRelations(4);
    const second = createSpringSystemBaseRelations(4);
    assert.equal(first[0], SPRING_SYSTEM_RATE_EQUATION);
    assert.equal(second[0], first[0]);
    assert.equal(first.length, 5);
    assert.equal(second.length, 5);
    for (let index = 1; index < first.length; index++) {
        assert.equal(first[index], second[index]);
        assert.equal(first[index].id, `eq_base_spring_element_rate__${index}`);
    }
});
test("Diesel topic runtime models preserve idealized and synthetic evidence boundaries", () => {
    assert.equal(dieselCycleTopic.modelClassification, "idealized-teaching-model");
    assert.equal(dieselEngineTopic.modelClassification, "synthetic-teaching-model");
    assert.equal(dieselHeatBalanceTopic.modelClassification, "synthetic-teaching-model");
    for (const topic of [dieselCycleTopic, dieselEngineTopic, dieselHeatBalanceTopic]) {
        assert.equal(topic.empiricalValidation, false);
        assert.ok(Object.isFrozen(topic.modelAssumptions));
        assert.ok(topic.modelAssumptions.length > 0);
        assert.ok(topic.modelAssumptions.every(assumption => assumption.trim().length > 0));
    }
});
test("study session time formatting preserves elapsed-time boundaries", () => {
    assert.equal(formatStudySessionTime(-5), "00:00");
    assert.equal(formatStudySessionTime(0), "00:00");
    assert.equal(formatStudySessionTime(65.9), "01:05");
    assert.equal(formatStudySessionTime(3599), "59:59");
    assert.equal(formatStudySessionTime(3600), "01:00:00");
    assert.equal(formatStudySessionTime(3661), "01:01:01");
});
test("learner selection storage validates persisted IDs at the boundary", () => {
    const values = new Map([
        [SELECTED_TOPICS_KEY, JSON.stringify(["topic:statics", 12, null, "unknown", "topic:dynamics"])],
        [SELECTED_MCQS_KEY, JSON.stringify(["mcq:thermo", false, "mcq:statics", {}])]
    ]);
    const storage = { getItem: key => values.get(key) ?? null };
    assert.deepEqual(loadSelectedTopicIds(storage, id => id.startsWith("topic:")), ["topic:statics", "topic:dynamics"]);
    assert.deepEqual(loadSelectedMcqIds(storage), ["mcq:thermo", "mcq:statics"]);
    values.set(SELECTED_TOPICS_KEY, "{invalid");
    values.set(SELECTED_MCQS_KEY, JSON.stringify({ ids: ["mcq:thermo"] }));
    assert.deepEqual(loadSelectedTopicIds(storage, () => true), []);
    assert.deepEqual(loadSelectedMcqIds(storage), []);
    const unavailableStorage = { getItem: () => { throw new Error("storage unavailable"); } };
    assert.deepEqual(loadSelectedTopicIds(unavailableStorage, () => true), []);
    assert.deepEqual(loadSelectedMcqIds(unavailableStorage), []);
});
test("study problem-session storage keys remain scoped to queued activity bundles", () => {
    assert.deepEqual(getStudyProblemSessionStorageKeys([
        { activityId: "activity-1", bundleId: "scenario-a" },
        { activityId: "activity-2", bundleId: "scenario-a" },
        { activityId: "activity-3", bundleId: null },
        null
    ]), [
        STUDY_PROBLEM_SESSION_STORAGE_KEY,
        STUDY_PROBLEM_SESSION_STORAGE_KEY + ":scenario-a",
        STUDY_PROBLEM_SESSION_STORAGE_KEY + ":activity-3"
    ]);
    assert.deepEqual(getStudyProblemSessionStorageKeys(undefined), [STUDY_PROBLEM_SESSION_STORAGE_KEY]);
});
test("archived study problem-session discovery excludes unrelated storage entries", () => {
    const keys = [
        STUDY_PROBLEM_SESSION_STORAGE_KEY,
        STUDY_PROBLEM_SESSION_STORAGE_KEY + ":old-activity",
        "bsme.studySession.v1",
        null,
        "unrelated"
    ];
    const storage = {
        get length() { return keys.length; },
        key(index) { return keys[index] ?? null; }
    };
    assert.deepEqual(listStudyProblemSessionStorageKeys(storage), keys.slice(0, 2));
    assert.deepEqual(listStudyProblemSessionStorageKeys(null), []);
    const failingStorage = {
        get length() { throw new Error("storage unavailable"); },
        key() { return null; }
    };
    assert.deepEqual(listStudyProblemSessionStorageKeys(failingStorage), []);
});
test("CSS token parsing audits the real theme stylesheet and preserves nested syntax", () => {
    const css = readFileSync(path.join(root, "styles/base.css"), "utf8");
    const audit = auditThemeContrast(css);
    assert.equal(audit.success, true, JSON.stringify(audit.issues, null, 2));
    const rules = parseCssRules(`
    :root { --label: "semi; colon: }"; --accent: color-mix(in srgb, red 50%, blue); }
    @media screen and (min-width: 10px) { .nested { color: var(--accent); } }
  `);
    const rootRule = rules.find(rule => rule.selector === ":root");
    const nestedRule = rules.find(rule => rule.selector === ".nested");
    assert.equal(rootRule.declarations["--label"], '"semi; colon: }"');
    assert.equal(rootRule.declarations["--accent"], "color-mix(in srgb, red 50%, blue)");
    assert.equal(nestedRule.declarations.color, "var(--accent)");
    assert.throws(() => parseCssRules(".broken { color: white;"), /Unterminated CSS rule block/);
});
test("curriculum selection normalization validates, deduplicates, and compares exact ID sequences", () => {
    const knownTopics = new Set(["topic:statics", "topic:dynamics"]);
    const knownMcqs = new Set(["mcq:thermo", "mcq:statics"]);
    const unchanged = normalizeCurriculumSelection({
        topicIds: ["topic:statics", "topic:statics", 12, "unknown", "topic:dynamics"],
        mcqIds: ["mcq:thermo", false, "mcq:statics"]
    }, ["topic:statics", "topic:dynamics"], ["mcq:thermo", "mcq:statics"], id => knownTopics.has(id), id => knownMcqs.has(id));
    assert.deepEqual(unchanged, {
        topicIds: ["topic:statics", "topic:dynamics"],
        mcqIds: ["mcq:thermo", "mcq:statics"],
        topicsChanged: false,
        mcqsChanged: false
    });
    const malformed = normalizeCurriculumSelection(null, ["topic:statics"], ["mcq:thermo"], id => knownTopics.has(id), id => knownMcqs.has(id));
    assert.deepEqual(malformed, {
        topicIds: [],
        mcqIds: [],
        topicsChanged: true,
        mcqsChanged: true
    });
    const delimiterCollision = normalizeCurriculumSelection({ topicIds: ["a" + String.fromCharCode(0) + "b"], mcqIds: [] }, ["a", "b"], [], () => true, () => true);
    assert.equal(delimiterCollision.topicsChanged, true);
});
