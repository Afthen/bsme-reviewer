/**
 * test/run_test_hygiene.js
 * In-Tree Domain Hygiene, Dead Code, Duplication, and Architecture Contract Suite.
 * Runs in Node.js using the repository's declared development dependencies.
 */
import { test, describe } from "node:test";
import ts from "typescript";
import { parse as parseYaml } from "yaml";
import { analyzeWriteSetConflicts, collectTargetBranchChanges, normalizeRepoPath } from "../scripts/governance/write_set_conflicts.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadAllTopics } from "../src/topics/index.js";
import { GEN_SEEDS } from "./matrix_helpers.js";
import { phi, fib } from "../src/mastery/constants.js";
import { CONSTANTS_DB } from "../src/core/physics/constants_registry.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { getUnitAtomBag, hasPointTempInCompound } from "../src/cas/units/index.js";
import { isReservedMathToken } from "../src/cas/algebra.js";
import { selectTestFiles, filterExistingChangedPaths, selectTestsForChangedPaths } from "../scripts/ci/test_file_selection.js";
import quietReporter from "../scripts/ci/quiet_reporter.js";
import { discoverTestFiles, validateTestInventory, validateHelperImports } from "../scripts/ci/test_inventory.js";
import { buildMatrixWorkItems, estimateMatrixWorkItemWeight, partitionMatrixWorkItems, selectMatrixWorkShard, selectMatrixTopics } from "../scripts/ci/test_matrix_sharding.js";
const ALL_TOPICS = await loadAllTopics();
function readWorkflow(relativePath) {
    return parseYaml(fs.readFileSync(path.resolve(relativePath), "utf8"));
}
function findWorkflowStep(workflow, jobName, stepName) {
    const step = workflow.jobs?.[jobName]?.steps?.find(candidate => candidate.name === stepName);
    assert.ok(step, `Missing workflow step ${jobName}/${stepName}`);
    return step;
}
function workflowRunScripts(workflow, jobName) {
    return (workflow.jobs?.[jobName]?.steps ?? [])
        .flatMap(step => typeof step.run === "string" ? [step.run] : []);
}
test("quiet reporter preserves nested leaf failure details without duplicating parent suite failures", async () => {
    const events = [
        {
            type: "test:fail",
            data: {
                name: "nested leaf failure",
                file: path.resolve("test/example.test.js"),
                line: 12,
                details: {
                    type: "test",
                    error: {
                        failureType: "subtestFailed",
                        message: "choice index exceeds displayed option count",
                        stack: "AssertionError: choice index exceeds displayed option count"
                    }
                }
            }
        },
        {
            type: "test:fail",
            data: {
                name: "parent suite",
                file: path.resolve("test/example.test.js"),
                details: {
                    type: "suite",
                    error: {
                        failureType: "subtestFailed",
                        message: "1 subtest failed"
                    }
                }
            }
        }
    ];
    async function* source() {
        for (const event of events)
            yield event;
    }
    const output = [];
    for await (const chunk of quietReporter(source()))
        output.push(chunk);
    const rendered = output.join("");
    assert.match(rendered, /nested leaf failure/);
    assert.match(rendered, /choice index exceeds displayed option count/);
    assert.doesNotMatch(rendered, /parent suite/);
    assert.match(rendered, /1 failed/);
});
// ============================================================================
// 1. LEGACY SIBLING SHADOW & DEAD FILE DETECTOR
// ============================================================================
describe("Hygiene: Legacy Sibling Shadows & Deprecated Paths", () => {
    test("Old 'src/cas/units.js' shadow must be deleted in favor of 'src/cas/units/index.js'", () => {
        const legacyUnitsFile = path.resolve("src/cas/units.js");
        assert.ok(!fs.existsSync(legacyUnitsFile), `Found lingering legacy file: '${legacyUnitsFile}'. Delete this file to prevent import collisions with 'src/cas/units/index.js'.`);
    });
    test("Old 'src/repetition/' directory must be deleted in favor of 'src/mastery/'", () => {
        const legacyRepetitionDir = path.resolve("src/repetition");
        assert.ok(!fs.existsSync(legacyRepetitionDir), `Found lingering legacy folder: '${legacyRepetitionDir}'. Delete this folder to prevent stale references now that 'src/mastery/' is active.`);
    });
    test("No aggregator or common barrel index.js files may exist inside src/topics/", () => {
        const topicsRoot = path.resolve("src/topics");
        const offenders = [];
        (function scan(dir) {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    scan(full);
                }
                else if (entry.name === "index.js" && dir !== topicsRoot) {
                    const text = fs.readFileSync(full, "utf8");
                    const isLeaf = fs.existsSync(path.join(dir, "schema.js"))
                        && fs.existsSync(path.join(dir, "relations.js"))
                        && fs.existsSync(path.join(dir, "system.js"));
                    if (!isLeaf || text.includes("export *")) {
                        offenders.push(path.relative(process.cwd(), full));
                    }
                }
            }
        })(topicsRoot);
        assert.deepEqual(offenders, [], `Found forbidden non-leaf/barrel index.js files: [${offenders.join(", ")}]`);
    });
});
// ============================================================================
// 2. DYNAMIC PHI(N) & FIB(N) MATHEMATICAL FOUNDATION TESTS
// ============================================================================
describe("Hygiene: Dynamic Mathematical Invariants", () => {
    test("Dynamic phi(n) must satisfy Golden Ratio exponential invariants", () => {
        assert.equal(phi(0), 1, "phi(0) must equal 1");
        assert.ok(Math.abs(phi(1) * phi(-1) - 1) < 1e-9, "phi(1) * phi(-1) must equal 1");
        assert.ok(Math.abs(phi(2) - Math.pow(phi(1), 2)) < 1e-9, "phi(2) must equal phi(1)^2");
        assert.ok(phi(1) > 1.618 && phi(1) < 1.6181, "phi(1) must equal ~1.618033");
    });
    test("Dynamic fib(n) must satisfy standard Fibonacci progression", () => {
        assert.equal(fib(0), 0);
        assert.equal(fib(1), 1);
        assert.equal(fib(2), 1);
        assert.equal(fib(3), 2);
        assert.equal(fib(4), 3);
        assert.equal(fib(5), 5);
        assert.equal(fib(6), 8);
        assert.equal(fib(7), 13);
        assert.equal(fib(8), 21);
    });
});
// ============================================================================
// 3. SCHEMA ORPHAN VARIABLE & DEAD DEFINITION DETECTOR
// ============================================================================
describe("Hygiene: Topic Schema & Dead Variable Audit", () => {
    for (const topic of ALL_TOPICS) {
        test(`Topic [${topic.id}] must not contain orphan/dead variables in varsDb`, () => {
            let S = {};
            try {
                S = topic.createSystem();
            }
            catch {
                S = {};
            }
            const activeVarsInRelations = new Set();
            topic.solverRelations.forEach(r => {
                (r.nodes || []).forEach(n => activeVarsInRelations.add(n));
                if (r.variants) {
                    Object.values(r.variants).forEach(v => {
                        (v.nodes || []).forEach(n => activeVarsInRelations.add(n));
                    });
                }
            });
            const orphanVars = [];
            for (const [varKey, meta] of Object.entries(topic.varsDb)) {
                assert.equal(isReservedMathToken(varKey), false, `Topic '${topic.title}' uses reserved math token '${varKey}' as a variable key in varsDb.`);
                if (meta.isAbstract)
                    continue;
                const usedInEquations = activeVarsInRelations.has(varKey);
                const generatedInSystem = S[varKey] !== undefined;
                if (!usedInEquations && !generatedInSystem) {
                    orphanVars.push(varKey);
                }
            }
            assert.equal(orphanVars.length, 0, `Topic '${topic.title}' has ${orphanVars.length} orphan/unused variables in varsDb: [${orphanVars.join(", ")}]. Connect them to relations or remove them.`);
        });
    }
});
// ============================================================================
// 4. DUPLICATE EQUATION & RELATION COLLISION DETECTOR
// ============================================================================
describe("Hygiene: Duplicate Equation & Redundancy Detection", () => {
    for (const topic of ALL_TOPICS) {
        test(`Topic [${topic.id}] must not have duplicate relation formulas`, () => {
            const formulaMap = new Map();
            topic.solverRelations.forEach(rel => {
                const rawFormula = rel.baseFormula || "";
                const normalized = rawFormula.replace(/\s+/g, "").toLowerCase();
                if (!normalized)
                    return;
                if (formulaMap.has(normalized)) {
                    const conflictingRel = formulaMap.get(normalized);
                    assert.fail(`Duplicate equation detected in topic '${topic.title}'! Both relation [${conflictingRel.id}] and [${rel.id}] use identical baseFormula: "${rawFormula}"`);
                }
                formulaMap.set(normalized, rel);
            });
        });
    }
});
// ============================================================================
// 5. SCHEMA ALIAS COLLISION DETECTOR
// ============================================================================
describe("Hygiene: Schema Human Alias Collision Detection", () => {
    for (const topic of ALL_TOPICS) {
        test(`Topic [${topic.id}] must not contain colliding aliases across different variables`, () => {
            const aliasRegistry = new Map();
            for (const [varKey, meta] of Object.entries(topic.varsDb)) {
                const allAliases = [meta.name, ...(meta.aliases || [])].filter(Boolean);
                for (const alias of allAliases) {
                    const normalized = alias.trim().toLowerCase();
                    if (normalized.length <= 2 || normalized.startsWith("\\"))
                        continue;
                    if (aliasRegistry.has(normalized)) {
                        const previousVarKey = aliasRegistry.get(normalized);
                        if (previousVarKey !== varKey) {
                            assert.fail(`Alias collision in topic '${topic.title}'! The alias "${alias}" is claimed by both '${previousVarKey}' and '${varKey}'.`);
                        }
                    }
                    else {
                        aliasRegistry.set(normalized, varKey);
                    }
                }
            }
        });
    }
});
// ============================================================================
// 6. CROSS-SUBJECT COMMONALITY & ARCHITECTURE GATE
// ============================================================================
describe("Hygiene: Cross-Subject Commonality & Core Architecture Gate", () => {
    test("Entities shared across multiple subjects must be managed in core/ or common/", () => {
        const formulaSubjectMap = new Map();
        ALL_TOPICS.forEach(topic => {
            const subj = topic.subject || "General";
            topic.solverRelations.forEach(rel => {
                const formula = (rel.baseFormula || "").replace(/\s+/g, "").toLowerCase();
                if (!formula)
                    return;
                const isManagedCommon = rel.id.startsWith("eq_base_") || rel.id.includes("psychrometric");
                if (isManagedCommon)
                    return;
                if (!formulaSubjectMap.has(formula)) {
                    formulaSubjectMap.set(formula, new Set());
                }
                formulaSubjectMap.get(formula).add(subj);
            });
        });
        const unmanagedSharedFormulas = [];
        for (const [formula, subjects] of formulaSubjectMap.entries()) {
            if (subjects.size > 1) {
                unmanagedSharedFormulas.push({ formula, subjects: Array.from(subjects) });
            }
        }
        assert.equal(unmanagedSharedFormulas.length, 0, `Architectural Violation: Found ${unmanagedSharedFormulas.length} formula(s) shared across multiple subjects without being housed in a managed common/ or core/ file: ${JSON.stringify(unmanagedSharedFormulas, null, 2)}`);
    });
});
// ============================================================================
// 7. LATEX FORMATTING HYGIENE (No \circ allowed, use °)
// ============================================================================
describe("Hygiene: LaTeX Formatting Restrictions", () => {
    test("Must use native '°' symbol instead of '\\circ' or '^\\circ'", () => {
        const checkString = (str, ctx) => {
            if (typeof str === "string" && (str.includes("\\circ") || str.includes("^\\circ") || str.includes("^{\\circ}"))) {
                assert.fail(`Found illegal '\\circ' in ${ctx}: "${str}". Use the native '°' symbol instead.`);
            }
        };
        for (const topic of ALL_TOPICS) {
            topic.equations.forEach(equation => {
                checkString(equation.canonicalTex, `Topic [${topic.id}] Equation [${equation.id}] canonicalTex`);
                if (equation.variants) {
                    Object.values(equation.variants).forEach(variant => {
                        checkString(variant.canonicalTex, `Topic [${topic.id}] Equation [${equation.id}] variant canonicalTex`);
                    });
                }
            });
            Object.values(topic.varsDb).forEach(meta => {
                checkString(meta.symbol, `Topic [${topic.id}] Var [${meta.name}] symbol`);
                checkString(meta.unit, `Topic [${topic.id}] Var [${meta.name}] unit`);
                checkString(meta.substituteTex, `Topic [${topic.id}] Var [${meta.name}] substituteTex`);
                checkString(meta.displayTex, `Topic [${topic.id}] Var [${meta.name}] displayTex`);
            });
        }
    });
});
// ============================================================================
// 8. STRICT Δ COMPOUND UNIT & TEMPERATURE-DIFF ELIMINATION GATE
// ============================================================================
describe("Hygiene: Strict Δ Compound Units & Registry Integrity", () => {
    test("DIMENSIONS.TEMPERATURE_DIFF and isDifference flags must not exist; compound units must use Δ atoms", () => {
        assert.equal(DIMENSIONS.TEMPERATURE_DIFF, undefined, "DIMENSIONS.TEMPERATURE_DIFF must be removed");
        for (const [key, entry] of Object.entries(CONSTANTS_DB)) {
            for (const field of ["unit", "unitSI", "unitUS"]) {
                const u = entry[field];
                if (!u)
                    continue;
                assert.equal(getUnitAtomBag(u, entry.dimension).isUnknown, false, `CONSTANTS_DB.${key}.${field} unknown unit: "${u}"`);
                assert.equal(hasPointTempInCompound(u, entry.dimension), false, `CONSTANTS_DB.${key}.${field} must use Δ atom: "${u}"`);
            }
        }
        for (const topic of ALL_TOPICS) {
            for (const [varKey, meta] of Object.entries(topic.varsDb)) {
                assert.equal(meta.isDifference, undefined, `Legacy isDifference on ${topic.id}.${varKey}`);
                if (meta.unit) {
                    assert.equal(hasPointTempInCompound(meta.unit, meta.dimension), false, `${topic.id}.${varKey} compound unit "${meta.unit}" must use Δ atom`);
                }
            }
            for (const sys of ["SI", "US"]) {
                const S = topic.createSystem({ sys });
                for (const [varKey, u] of Object.entries(S._u || {})) {
                    const dim = topic.varsDb[varKey]?.dimension;
                    assert.equal(getUnitAtomBag(u, dim).isUnknown, false, `${topic.id}[${sys}]._u.${varKey} unknown unit: "${u}"`);
                    assert.equal(hasPointTempInCompound(u, dim), false, `${topic.id}[${sys}]._u.${varKey} compound unit "${u}" must use Δ atom`);
                }
            }
        }
    });
});
// ============================================================================
// TARGETED CI SOURCE-TO-TEST COVERAGE CONTRACT
// ============================================================================
describe("CI targeted source-to-test mappings", () => {
    const workflow = readWorkflow(".github/workflows/tests.yml");
    const directMappings = [
        ["src/core/knowledge/equation_path.js", "test/equation_path_test.js"],
        ["src/core/study/learner_knowledge.js", "test/learner_knowledge_test.js"],
        ["src/core/physics/numerical_quadrature.js", "test/numerical_quadrature_test.js"],
        ["src/core/knowledge/solution_derivation.js", "test/solution_derivation_test.js"],
        ["src/core/physics/unit_catalog.js", "test/unit_catalog_test.js"],
        ["src/core/physics/unit_conversion_activity.js", "test/unit_conversion_activity_test.js"],
        ["src/core/physics/unit_forms.js", "test/unit_forms_test.js"],
        ["src/ui/equations/equation_selection_view.js", "test/equation_selection_view_test.js"],
        ["src/ui/mcq/mcq_math_typesetting.js", "test/mcq_math_typesetting_test.js"],
        ["src/ui/assessment/assessment_sessions.js", "test/assessment_sessions_test.js"],
        ["src/ui/mcq/mcq_view.js", "test/mcq_launcher_activity_test.js"],
        ["src/ui/mcq/mcq_question_media.js", "test/mcq_question_media_test.js"],
        ["src/ui/carousel_view.js", "test/carousel_tooltip_view_test.js"],
        ["src/ui/tooltip_view.js", "test/carousel_tooltip_view_test.js"],
        ["src/ui/mcq/mcq_setup_view.js", "test/mcq_setup_view_test.js"],
        ["src/ui/mcq/mcq_timer.js", "test/mcq_timer_test.js"],
        ["src/ui/study/study_topic_tags.js", "test/study_topic_tags_test.js"],
        ["src/ui/spatial/spatial_svg_atlas.js", "test/spatial_svg_atlas_test.js"],
        ["src/ui/theme_controller.js", "test/theme_controller_test.js"],
        ["src/ui/topic/topic_reference_view.js", "test/topic_reference_view_test.js"],
        ["src/ui/unit/unit_conversion_view.js", "test/unit_conversion_view_test.js"],
        ["src/ui/xmb_model.js", "test/xmb_model_test.js"]
    ];
    for (const [sourcePath, testPath] of directMappings) {
        test(`${sourcePath} selects ${testPath}`, () => {
            assert.ok(selectTestsForChangedPaths([sourcePath]).includes(testPath));
        });
    }
    for (const [sourcePath, testPath] of [
        ["src/core/spatial/spatial_composition.js", "test/spatial_composition_test.js"],
        ["src/core/spatial/spatial_geometry.js", "test/spatial_geometry_test.js"],
        ["src/core/spatial/spatial_process_view.js", "test/spatial_process_view_test.js"]
    ]) {
        test(`${sourcePath} selects its dedicated spatial suite`, () => {
            assert.ok(selectTestsForChangedPaths([sourcePath]).includes(testPath));
        });
    }
    test("TypeScript source and generated JavaScript select the same tests", () => {
        assert.deepEqual(selectTestsForChangedPaths(["src/core/knowledge/equation_path.ts"]), selectTestsForChangedPaths(["src/core/knowledge/equation_path.js"]));
    });
    test("shaft power-and-loads source selects its dedicated regression suite", () => {
        assert.ok(selectTestsForChangedPaths([
            "src/topics/machine_design/shafting/power_and_loads/index.ts"
        ]).includes("test/shaft_power_loads_test.js"));
    });
    test("the explicit matrix shard list contains every shard exactly once", () => {
        const shards = workflow.jobs.matrix.strategy.matrix.shard;
        assert.deepEqual(shards, Array.from({ length: 16 }, (_, index) => index));
    });
});
// TEST INVENTORY AND CHANGED-PATH INTEGRITY
// ============================================================================
describe("CI test inventory integrity", () => {
    test("default runner derives its suite from discovered test roots rather than a duplicated manual list", () => {
        const runnerSource = fs.readFileSync(new URL("../scripts/ci/run_tests.js", import.meta.url), "utf8");
        const source = ts.createSourceFile("scripts/ci/run_tests.js", runnerSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
        assert.equal(source.parseDiagnostics.length, 0);
        const declarations = new Map();
        for (const statement of source.statements) {
            if (!ts.isVariableStatement(statement))
                continue;
            for (const declaration of statement.declarationList.declarations) {
                if (ts.isIdentifier(declaration.name))
                    declarations.set(declaration.name.text, declaration.initializer);
            }
        }
        const discovered = declarations.get("discoveredTestFiles");
        assert.ok(discovered && ts.isCallExpression(discovered));
        assert.ok(ts.isIdentifier(discovered.expression));
        assert.equal(discovered.expression.text, "discoverTestFiles");
        assert.equal(discovered.arguments.length, 1);
        assert.ok(ts.isIdentifier(discovered.arguments[0]));
        assert.equal(discovered.arguments[0].text, "ROOT");
        const available = declarations.get("availableTestFiles");
        assert.ok(available && ts.isCallExpression(available));
        assert.ok(ts.isPropertyAccessExpression(available.expression));
        assert.ok(ts.isIdentifier(available.expression.expression));
        assert.equal(available.expression.expression.text, "discoveredTestFiles");
        assert.equal(available.expression.name.text, "filter");
    });
    const helpers = { "test/helper_test.js": "test/run_test.js" };
    test("discovers nested test suites under the canonical test root in stable order", () => {
        const fixtureRoot = fs.mkdtempSync(path.join(process.cwd(), "tmp", "test-discovery-"));
        try {
            fs.mkdirSync(path.join(fixtureRoot, "test", "nested"), { recursive: true });
            fs.mkdirSync(path.join(fixtureRoot, "test", "agent-workspace"), { recursive: true });
            for (const file of [
                "test/a_test.js",
                "test/nested/b.test.js",
                "test/agent-workspace/c.test.js",
                "test/not-a-test.js",
                "test/agent-workspace/ignored.ts"
            ]) {
                fs.writeFileSync(path.join(fixtureRoot, file), "");
            }
            assert.deepEqual(discoverTestFiles(fixtureRoot), [
                "test/a_test.js",
                "test/agent-workspace/c.test.js",
                "test/nested/b.test.js"
            ]);
        }
        finally {
            fs.rmSync(fixtureRoot, { recursive: true, force: true });
        }
    });
    test("accepts a complete standalone inventory with explicitly owned helpers", () => {
        assert.deepEqual(validateTestInventory({
            listedTestFiles: ["test/a_test.js", "test/run_test.js"],
            discoveredTestFiles: ["test/a_test.js", "test/helper_test.js", "test/run_test.js"],
            helperTestFiles: helpers
        }), { standaloneCount: 2, helperCount: 1, discoveredCount: 3 });
    });
    test("rejects an unregistered newly added test", () => {
        assert.throws(() => validateTestInventory({
            listedTestFiles: ["test/a_test.js"],
            discoveredTestFiles: ["test/a_test.js", "test/new_test.js"]
        }), /unclassified test files.*test\/new_test\.js/);
    });
    test("rejects stale and duplicate inventory entries", () => {
        assert.throws(() => validateTestInventory({
            listedTestFiles: ["test/a_test.js", "test/removed_test.js"],
            discoveredTestFiles: ["test/a_test.js"]
        }), /stale inventory paths.*test\/removed_test\.js/);
        assert.throws(() => validateTestInventory({
            listedTestFiles: ["test/a_test.js", "test/a_test.js"],
            discoveredTestFiles: ["test/a_test.js"]
        }), /duplicate inventory entries.*test\/a_test\.js/);
    });
    test("rejects missing helpers and helpers with invalid owners", () => {
        assert.throws(() => validateTestInventory({
            listedTestFiles: ["test/run_test.js"],
            discoveredTestFiles: ["test/run_test.js"],
            helperTestFiles: helpers
        }), /missing helper suites/);
        assert.throws(() => validateTestInventory({
            listedTestFiles: ["test/a_test.js"],
            discoveredTestFiles: ["test/a_test.js", "test/helper_test.js"],
            helperTestFiles: helpers
        }), /invalid helper owners/);
    });
    test("requires every helper to be imported exactly once by its declared owner", () => {
        const fixtureRoot = fs.mkdtempSync(path.join(process.cwd(), "tmp", "helper-owner-"));
        fs.mkdirSync(path.join(fixtureRoot, "test"), { recursive: true });
        const owner = path.join(fixtureRoot, "test/run_test.js");
        try {
            fs.writeFileSync(owner, 'const example = "./helper_test.js";\n// import "./helper_test.js";');
            assert.throws(() => validateHelperImports(helpers, fixtureRoot), /found 0 references/);
            fs.writeFileSync(owner, 'import { run } from "./helper_test.js";');
            assert.equal(validateHelperImports(helpers, fixtureRoot), true);
            fs.writeFileSync(owner, 'import "./helper_test.js";\nimport "./helper_test.js";');
            assert.throws(() => validateHelperImports(helpers, fixtureRoot), /found 2 references/);
        }
        finally {
            fs.rmSync(fixtureRoot, { recursive: true, force: true });
        }
    });
});
describe("CI changed-path existence semantics", () => {
    test("retains added, modified, and rename-destination paths while excluding deleted and old rename paths", () => {
        const fixtureRoot = fs.mkdtempSync(path.join(process.cwd(), "tmp", "changed-paths-"));
        try {
            fs.mkdirSync(path.join(fixtureRoot, "renamed"), { recursive: true });
            for (const file of ["added.js", "modified.js", "renamed/new.js"]) {
                fs.writeFileSync(path.join(fixtureRoot, file), "");
            }
            const changed = ["added.js", "modified.js", "deleted.js", "renamed/old.js", "renamed/new.js"];
            assert.deepEqual(filterExistingChangedPaths(changed, file => fs.existsSync(path.join(fixtureRoot, file)) && fs.statSync(path.join(fixtureRoot, file)).isFile()), ["added.js", "modified.js", "renamed/new.js"]);
        }
        finally {
            fs.rmSync(fixtureRoot, { recursive: true, force: true });
        }
    });
    test("targeted workflow preserves NUL-safe deleted paths and delegates routing to the canonical plan", () => {
        const workflow = readWorkflow(".github/workflows/tests.yml");
        const step = findWorkflowStep(workflow, "targeted", "Determine relevant tests");
        assert.equal(step.env.BASE_SHA, "${{ github.event.pull_request.base.sha }}");
        for (const fragment of ["git diff --name-only -z \"origin/$GITHUB_BASE_REF...HEAD\" | node scripts/ci/filter_existing_changed_paths.js > \"$changed_paths_file\"", "git fetch --no-tags origin \"+refs/heads/${GITHUB_BASE_REF}:refs/remotes/origin/${GITHUB_BASE_REF}\"", "git merge-base \"origin/$GITHUB_BASE_REF\" HEAD", "git merge-base", "filter_existing_changed_paths.js", "Resolved merge base"]) {
            assert.ok(step.run.includes(fragment), `targeted workflow shell step is missing: ${fragment}`);
        }
        assert.ok(step.run.includes("git merge-base"));
        assert.ok(step.run.includes("filter_existing_changed_paths.js"));
    });
});
// CI TEST PARTITION CONTRACTS
// ============================================================================
describe("CI test partition contracts", () => {
    test("test-file selection preserves explicit scope and supports exclusions", () => {
        const available = ["test/a.js", "test/b.js", "test/c.js"];
        assert.deepEqual(selectTestFiles(available, { requestedTestFiles: ["test/c.js", "test/a.js", "test/c.js"] }), ["test/c.js", "test/a.js"]);
        assert.deepEqual(selectTestFiles(available, { excludedTestFiles: ["test/b.js"] }), ["test/a.js", "test/c.js"]);
        assert.deepEqual(selectTestFiles(available, {
            requestedTestFiles: ["test/c.js", "test/a.js"],
            excludedTestFiles: ["test/a.js"]
        }), ["test/c.js"]);
        assert.throws(() => selectTestFiles(available, { requestedTestFiles: ["test/missing.js"] }), /Unknown or unavailable test files/);
        assert.throws(() => selectTestFiles(available, { excludedTestFiles: ["test/missing.js"] }), /Unknown or unavailable test files/);
        assert.throws(() => selectTestFiles(available, { requestedTestFiles: ["test/a.js"], excludedTestFiles: ["test/a.js"] }), /No test files selected/);
    });
    test("helper test-file requests resolve to their owning runner suite", () => {
        const available = ["test/run_test.js", "test/a.js"];
        const helpers = { "test/topic_mix_test.js": "test/run_test.js" };
        assert.deepEqual(selectTestFiles(available, {
            requestedTestFiles: ["test/topic_mix_test.js"],
            helperTestFiles: helpers
        }), ["test/run_test.js"]);
        assert.deepEqual(selectTestFiles(available, {
            requestedTestFiles: ["test/topic_mix_test.js", "test/run_test.js"],
            helperTestFiles: helpers
        }), ["test/run_test.js"]);
        assert.deepEqual(selectTestFiles(available, {
            requestedTestFiles: ["test/a.js", "test/topic_mix_test.js"],
            excludedTestFiles: ["test/topic_mix_test.js"],
            helperTestFiles: helpers
        }), ["test/a.js"]);
    });
    test("matrix work-item builder covers each target/system and generator mode/seed exactly once", () => {
        const topics = Array.from({ length: 37 }, (_, index) => ({
            id: `topic-${index}`,
            varsDb: { a: {}, b: {}, constant: { isConstant: true } },
            solverRelations: [{ id: "eq", baseFormula: "a=b+constant", nodes: ["a", "b", "constant"] }]
        }));
        const workItems = buildMatrixWorkItems(topics, GEN_SEEDS);
        assert.equal(workItems.length, topics.length * (4 + 3 * GEN_SEEDS.length));
        const key = item => `${item.topicId}|${item.layer}|${item.system || item.mode}|${item.targetVar || item.seed}`;
        assert.equal(new Set(workItems.map(key)).size, workItems.length);
        for (const topic of topics) {
            const items = workItems.filter(item => item.topicId === topic.id);
            for (const system of ["SI", "US"]) {
                assert.deepEqual(items.filter(item => item.layer === "steps" && item.system === system)
                    .map(item => item.targetVar).sort(), ["a", "b"]);
            }
            for (const mode of ["SI", "US", "MIXED"]) {
                assert.deepEqual(items.filter(item => item.layer === "generator" && item.mode === mode)
                    .map(item => item.seed), GEN_SEEDS);
            }
        }
        assert.throws(() => buildMatrixWorkItems([], GEN_SEEDS), /non-empty array/);
        assert.throws(() => buildMatrixWorkItems([topics[0], { ...topics[0] }], GEN_SEEDS), /unique/);
        assert.throws(() => buildMatrixWorkItems(topics, []), /generator seeds/i);
    });
    test("weighted matrix partitioning is deterministic and balances skewed workloads", () => {
        const items = Array.from({ length: 8 }, (_, index) => ({
            topicId: `topic-${index}`, layer: "steps", system: "SI"
        }));
        const weights = [100, 90, 80, 70, 60, 50, 40, 30];
        const first = partitionMatrixWorkItems(items, weights, 4);
        const second = partitionMatrixWorkItems(items, weights, 4);
        assert.deepEqual(first, second);
        assert.deepEqual(first.loads, [130, 130, 130, 130]);
        assert.deepEqual(first.partitions.flat().map(item => item.topicId).sort(), items.map(item => item.topicId).sort());
    });
    test("matrix workload estimates reflect relation and formula complexity", () => {
        const topic = {
            varsDb: {
                a: {}, b: {}, c: {}, d: {}, constant: { isConstant: true }
            },
            solverRelations: [
                { id: "simple", baseFormula: "a=b", nodes: ["a", "b"] },
                { id: "complex", baseFormula: "a=(b+c)*d", nodes: ["a", "b", "c", "d", "constant"] }
            ]
        };
        const stepWeight = estimateMatrixWorkItemWeight(topic, {
            topicId: "fixture", layer: "steps", system: "SI", targetVar: "a"
        });
        const generatorWeight = estimateMatrixWorkItemWeight(topic, {
            topicId: "fixture", layer: "generator", mode: "SI", seed: GEN_SEEDS[0]
        });
        assert.ok(Number.isFinite(stepWeight) && stepWeight > 0);
        assert.ok(Number.isFinite(generatorWeight) && generatorWeight > 0);
        assert.ok(stepWeight > generatorWeight);
    });
    test("matrix work-item shards partition every work item exactly once", () => {
        const topics = Array.from({ length: 37 }, (_, index) => ({
            id: `topic-${index}`,
            varsDb: { a: {}, b: {}, constant: { isConstant: true } },
            solverRelations: [{ id: "eq", baseFormula: "a=b+constant", nodes: ["a", "b", "constant"] }]
        }));
        const workItems = buildMatrixWorkItems(topics, GEN_SEEDS);
        const topicById = new Map(topics.map(topic => [topic.id, topic]));
        const weights = workItems.map(item => estimateMatrixWorkItemWeight(topicById.get(item.topicId), item));
        for (const shardTotal of [1, 2, 4, 8, 16]) {
            const shards = Array.from({ length: shardTotal }, (_, shardIndex) => selectMatrixWorkShard(workItems, shardIndex, shardTotal, weights));
            const assigned = shards.flat();
            assert.equal(assigned.length, workItems.length);
            const key = item => `${item.topicId}|${item.layer}|${item.system || item.mode}|${item.targetVar || item.seed}`;
            assert.equal(new Set(assigned.map(key)).size, workItems.length);
            assert.deepEqual(assigned.map(key).sort(), workItems.map(key).sort());
            assert.ok(shards.every(shard => shard.length > 0));
        }
    });
    test("matrix topic selection resolves full and single-topic diagnostic scopes", () => {
        const topicIds = ["topic-a", "topic-b", "topic-c", "topic-d"];
        assert.deepEqual(selectMatrixTopics(topicIds), topicIds);
        assert.deepEqual(selectMatrixTopics(topicIds, { topicFilter: "topic-c" }), ["topic-c"]);
        assert.throws(() => selectMatrixTopics(topicIds, { topicFilter: "missing" }), /Unknown MATRIX_TOPIC/);
    });
    test("matrix work-item sharding rejects invalid and empty shards", () => {
        const topic = {
            id: "topic-a",
            varsDb: { a: {}, b: {} },
            solverRelations: [{ id: "eq", baseFormula: "a=b", nodes: ["a", "b"] }]
        };
        const workItems = buildMatrixWorkItems([topic], GEN_SEEDS);
        const weights = workItems.map(item => estimateMatrixWorkItemWeight(topic, item));
        assert.throws(() => selectMatrixWorkShard(workItems, -1, 2, weights), /shard index/);
        assert.throws(() => selectMatrixWorkShard(workItems, 0, 0, weights), /shard total/);
        assert.throws(() => selectMatrixWorkShard(workItems, 2, 2, weights), /shard index/);
        assert.throws(() => selectMatrixWorkShard([workItems[0]], 1, 2, [weights[0]]), /contains no work items/);
    });
});
// ============================================================================
// 9. E-18 WRITE-SET COLLISION PREFLIGHT
// ============================================================================
describe("Hygiene: E-18 write-set collision preflight", () => {
    const declaration = (paths, resources = [], depends_on = []) => "<!-- write-set:start -->\n" + JSON.stringify({ paths, resources, depends_on }) +
        "\n<!-- write-set:end -->";
    test("normalizes case, Unicode, and Windows separators while rejecting traversal", () => {
        assert.equal(normalizeRepoPath(String.raw `SRC\Topics\HVAC\Air.js`), "src/topics/hvac/air.js");
        assert.throws(() => normalizeRepoPath("../secret.js"), /non-normalized/);
        assert.throws(() => normalizeRepoPath("/absolute/file.js"), /absolute/);
    });
    test("disjoint write sets remain concurrently eligible", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["src/topics/hvac/air.js"], ["topic:hvac/air"]),
            files: [{ filename: "src/topics/hvac/air.js" }]
        }, [{
                number: 2, baseRef: "main", createdAt: "2026-01-01T00:00:00Z",
                body: declaration(["src/topics/machine_design/shaft.js"], ["topic:machine_design/shaft"]),
                files: [{ filename: "src/topics/machine_design/shaft.js" }]
            }]);
        assert.equal(result.ok, true);
        assert.deepEqual(result.conflicts, []);
    });
    test("same-path and case-folded rename collisions are blocked", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["test/Mechanical_Topics_Test.js"]),
            files: [{ filename: "test/Mechanical_Topics_Test.js" }]
        }, [{
                number: 2, baseRef: "main", createdAt: "2026-01-01T00:00:00Z",
                body: declaration(["test/mechanical_topics_test.js"]),
                files: [{ filename: "test/mechanical_topics_test.js", previous_filename: "test/old_mechanical_test.js" }]
            }]);
        assert.equal(result.ok, false);
        assert.ok(result.conflicts.some(item => item.kind === "path"));
    });
    test("shared semantic resources collide even when changed paths are disjoint", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["src/a.js"], ["generated:topic-registry"]),
            files: [{ filename: "src/a.js" }]
        }, [{
                number: 2, baseRef: "main", createdAt: "2026-01-01T00:00:00Z",
                body: declaration(["src/b.js"], ["generated:topic-registry"]),
                files: [{ filename: "src/b.js" }]
            }]);
        assert.equal(result.ok, false);
        assert.ok(result.conflicts.some(item => item.kind === "resource"));
    });
    test("different target branches are not serialized by a false path collision", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["src/shared.js"]),
            files: [{ filename: "src/shared.js" }]
        }, [{
                number: 2, baseRef: "feat/parent", createdAt: "2026-01-01T00:00:00Z",
                body: declaration(["src/shared.js"]),
                files: [{ filename: "src/shared.js" }]
            }]);
        assert.equal(result.ok, true);
    });
    test("undeclared changed paths, target overlap, and unresolved mergeability fail closed", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: null,
            body: declaration(["src/declared.js"]),
            files: [{ filename: "src/undeclared.js" }]
        }, [], [{ filename: "src/undeclared.js" }]);
        assert.equal(result.ok, false);
        assert.ok(result.errors.some(item => item.startsWith("candidate-write-set-incomplete")));
        assert.ok(result.errors.some(item => item.startsWith("candidate-mergeability-unknown")));
        assert.ok(result.conflicts.some(item => item.kind === "target-path"));
    });
    test("legacy peers are reported as incomplete semantic-resource coverage", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["src/a.js"]),
            files: [{ filename: "src/a.js" }]
        }, [{
                number: 2, baseRef: "main", createdAt: "2026-01-01T00:00:00Z",
                body: "legacy PR body",
                files: [{ filename: "src/b.js" }]
            }]);
        assert.equal(result.ok, true);
        assert.ok(result.warnings.some(item => item.includes("PR #2")));
    });
    test("target-branch preflight resolves the live branch SHA instead of the PR's stale base snapshot", async () => {
        const calls = [];
        const getJson = async (url) => {
            calls.push(url);
            if (url.endsWith("/branches/main"))
                return { commit: { sha: "live-target-sha" } };
            if (url.endsWith("/compare/live-target-sha...candidate-head")) {
                return { merge_base_commit: { sha: "shared-ancestor" }, too_large: false };
            }
            if (url.endsWith("/compare/shared-ancestor...live-target-sha")) {
                return { files: [{ filename: "src/changed-on-main.js" }], too_large: false };
            }
            throw new Error("Unexpected URL: " + url);
        };
        const files = await collectTargetBranchChanges("owner/repo", "main", "candidate-head", getJson);
        assert.deepEqual(files.map(file => file.filename), ["src/changed-on-main.js"]);
        assert.ok(calls.some(url => url.endsWith("/branches/main")));
        assert.ok(calls.every(url => !url.includes("stale-base-sha")));
    });
    test("missing declarations on post-policy peers block integration", () => {
        const result = analyzeWriteSetConflicts({
            number: 1, baseRef: "main", mergeable: true,
            body: declaration(["src/a.js"]),
            files: [{ filename: "src/a.js" }]
        }, [{
                number: 2, baseRef: "main", createdAt: "2026-12-12T00:00:01Z",
                body: "missing",
                files: [{ filename: "src/b.js" }]
            }]);
        assert.equal(result.ok, false);
        assert.ok(result.errors.some(item => item === "peer-write-set-missing: PR #2"));
    });
});
describe("Hygiene: TypeScript compiler-only JavaScript siblings", () => {
    test("type-only modules are declarations and need no generated JavaScript ignore", () => {
        const config = JSON.parse(fs.readFileSync(path.resolve("knip.json"), "utf8"));
        const expected = [];
        const sourceIgnores = config.ignore.filter(entry => typeof entry === "string" && entry.startsWith("src/") && !entry.startsWith("src/vendor/")).sort();
        assert.deepEqual(sourceIgnores, expected);
    });
});
test("statement corpus review runs for relevant ready PRs and main pushes", () => {
    const workflow = readWorkflow(".github/workflows/statement-review-corpus.yml");
    const pushPaths = workflow.on.push.paths;
    const pullRequest = workflow.on.pull_request;
    const paths = [...pushPaths, ...pullRequest.paths];
    assert.ok(!paths.includes("docs/architecture.md"));
    assert.ok(paths.includes("src/core/problem/problem_statement.ts"));
    assert.ok(paths.includes("src/core/assessment/assessment_generation.ts"));
    assert.ok(paths.includes("src/topics/**"));
    assert.deepEqual(workflow.on.push.branches, ["main"]);
    assert.deepEqual(pullRequest.branches, ["**"]);
    assert.deepEqual(pullRequest.types, ["opened", "synchronize", "reopened", "ready_for_review"]);
    assert.equal(workflow.jobs["review-corpus"].if, "github.event_name != 'pull_request' || !github.event.pull_request.draft");
    const checkout = findWorkflowStep(workflow, "review-corpus", "Checkout exact review head");
    assert.equal(checkout.with.ref, "${{ github.event.pull_request.head.sha || github.sha }}");
    assert.equal(workflow.concurrency["cancel-in-progress"], true);
});
test("browser and spatial acceptance workflows are exact-head ready-PR gates", () => {
    const browser = readWorkflow(".github/workflows/browser-performance.yml");
    const spatial = readWorkflow(".github/workflows/spatial-visual.yml");
    const expectedTypes = ["opened", "synchronize", "reopened", "ready_for_review"];
    for (const [workflow, jobName] of [[browser, "browser-baseline"], [spatial, "rendered-visuals"]]) {
        assert.deepEqual(workflow.on.pull_request.branches, ["**"]);
        assert.deepEqual(workflow.on.pull_request.types, expectedTypes);
        assert.equal(workflow.jobs[jobName].if, "github.event_name != 'pull_request' || !github.event.pull_request.draft");
        const checkout = findWorkflowStep(workflow, jobName, "Checkout exact verification head");
        assert.equal(checkout.with.ref, "${{ github.event.pull_request.head.sha || github.sha }}");
        assert.equal(workflow.concurrency["cancel-in-progress"], true);
    }
    assert.equal(browser.jobs["browser-baseline"].env.BROWSER_BENCH_REPETITIONS, "${{ (github.event_name == 'pull_request') && '3' || '10' }}");
});
test("TypeScript output freshness is checked at build level, not by per-module transpile snapshots", () => {
    const workflow = readWorkflow(".github/workflows/tests.yml");
    const scripts = workflowRunScripts(workflow, "typescript");
    assert.ok(scripts.some(script => script.includes("npm run build:types")));
    assert.ok(scripts.some(script => script.includes("git diff --exit-code -- src")));
    assert.ok(!scripts.some(script => script.includes("git status --porcelain -- src/")));
});
