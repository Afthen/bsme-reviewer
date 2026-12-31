import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createCiVerificationPlan } from "@scripts/ci/ci_verification_plan.mjs";
import { selectTestsForChangedPaths } from "@scripts/ci/test_file_selection.js";

test("test files run in isolated processes with the largest suite serialized first", () => {
  const runner = fs.readFileSync(new URL("../scripts/ci/run_tests.js", import.meta.url), "utf8");
  assert.ok(runner.includes("const TEST_CONCURRENCY = 4"));
  assert.ok(runner.includes('spawn(process.execPath, ['));
  assert.ok(runner.includes('orderedFiles[0] === "test/run_test.js"'));
});

test("MESL engineering-economics knowledge and curriculum graph sources route to their owning suites", () => {
  const sourcePaths = [
    "src/curriculum/mesl/courses/engineering_economics.ts",
    "src/curriculum/knowledge_graph.ts"
  ];
  for (const source of sourcePaths) {
    const generated = source.slice(0, -3) + ".js";
    const sourceTests = selectTestsForChangedPaths([source]);
    const generatedTests = selectTestsForChangedPaths([generated]);
    assert.deepEqual(sourceTests, generatedTests);
    assert.ok(sourceTests.includes("test/mesl_engineering_economics_knowledge_test.js"));
    assert.ok(sourceTests.includes("test/knowledge_graph_projection_test.js"));
  }
});

test("TypeScript sources and generated JavaScript route to the same topic-owned suites", () => {
  const source = "src/topics/machine_design/shafting/power_and_loads/index.ts";
  const generated = "src/topics/machine_design/shafting/power_and_loads/index.js";
  const tsTests = selectTestsForChangedPaths([source]);
  const jsTests = selectTestsForChangedPaths([generated]);
  assert.deepEqual(tsTests, jsTests);
  assert.ok(tsTests.includes("test/shaft_power_loads_test.js"));
  assert.ok(tsTests.includes("test/shafting_system_projection_test.js"));
  assert.ok(tsTests.includes("test/topic_system_contract_test.js"));
});

test("assessment and statement source changes select their owning domain suites", () => {
  const plan = createCiVerificationPlan([
    "src/core/assessment/assessment_generation.ts",
    "src/core/problem/problem_gen.ts",
    "src/core/problem/problem_statement.ts"
  ]);
  assert.ok(plan.testFiles.includes("test/assessment_generation_test.js"));
  assert.ok(plan.testFiles.includes("test/problem_statement_test.js"));
  assert.ok(plan.testFiles.includes("test/physical_constraints_test.js"));
  assert.ok(plan.requiredWorkflows.includes("Statement Corpus Review"));
  assert.ok(plan.requiredWorkflows.includes("Spatial Diagram Visual Verification"));
});

test("spatial source changes select spatial invariants and require rendered visual verification", () => {
  const plan = createCiVerificationPlan(["src/ui/spatial/spatial_svg_renderer.ts"]);
  assert.ok(plan.testFiles.includes("test/spatial_svg_renderer_test.js"));
  assert.ok(plan.testFiles.includes("test/spatial_layout_test.js"));
  assert.ok(plan.requiredWorkflows.includes("UI Quality"));
  assert.ok(plan.requiredWorkflows.includes("Browser Performance Baseline"));
  assert.ok(plan.requiredWorkflows.includes("Spatial Diagram Visual Verification"));
  assert.equal(plan.requirements.statementCorpus, false);
});

test("domain-owned spatial extensions select their proof and require rendered spatial verification", () => {
  const plan = createCiVerificationPlan(["src/spatial_extensions/open_belt_drive.ts"]);
  assert.ok(plan.testFiles.includes("test/spatial_extension_proof_test.js"));
  assert.ok(plan.testFiles.includes("test/spatial_composition_test.js"));
  assert.ok(plan.testFiles.includes("test/spatial_svg_renderer_test.js"));
  assert.ok(plan.requiredWorkflows.includes("Spatial Diagram Visual Verification"));
});

test("spatial scene view changes select spatial tests and all visual validation tiers", () => {
  const plan = createCiVerificationPlan(["src/ui/spatial/spatial_scene_view.ts"]);
  assert.ok(plan.testFiles.includes("test/spatial_svg_renderer_test.js"));
  assert.ok(plan.requiredWorkflows.includes("UI Quality"));
  assert.ok(plan.requiredWorkflows.includes("Browser Performance Baseline"));
  assert.ok(plan.requiredWorkflows.includes("Spatial Diagram Visual Verification"));
});

test("topic schema changes require topic, statement, and browser validation", () => {
  const plan = createCiVerificationPlan(["src/topics/hvac/air_properties/schema.ts"]);
  assert.ok(plan.testFiles.includes("test/topic_system_contract_test.js"));
  assert.ok(plan.testFiles.includes("test/physical_constraints_test.js"));
  assert.ok(plan.requiredWorkflows.includes("Statement Corpus Review"));
  assert.ok(plan.requiredWorkflows.includes("Browser Performance Baseline"));
});

test("dependency and TypeScript project configuration changes fail closed to smoke and hygiene", () => {
  const plan = createCiVerificationPlan(["package-lock.json", "tsconfig.physical-domain.json", ".nvmrc"]);
  assert.deepEqual(plan.testFiles, ["test/run_hygiene_test.js", "test/run_test.js"]);
  for (const workflow of ["UI Quality", "Browser Performance Baseline", "Spatial Diagram Visual Verification", "Statement Corpus Review"]) {
    assert.ok(plan.requiredWorkflows.includes(workflow));
  }
});

test("workflow changes run the CI policy contract; documentation-only changes need no targeted tests", () => {
  const workflowPlan = createCiVerificationPlan([".github/workflows/tests.yml"]);
  assert.ok(workflowPlan.testFiles.includes("test/audit_workflow_coalescing_test.js"));
  assert.ok(workflowPlan.testFiles.includes("test/run_hygiene_test.js"));
  assert.deepEqual(workflowPlan.requiredWorkflows, ["BSME Reviewer Tests"]);
  assert.deepEqual(createCiVerificationPlan(["docs/architecture.md", "README.md"]).testFiles, []);
});

test("unknown source paths retain general smoke and hygiene coverage", () => {
  const plan = createCiVerificationPlan(["src/new_subsystem/new_contract.ts"]);
  assert.deepEqual(plan.testFiles, ["test/run_hygiene_test.js", "test/run_test.js", "test/typescript_migration_inventory_test.js"]);
  assert.deepEqual(plan.requiredWorkflows, ["BSME Reviewer Tests", "UI Quality", "Browser Performance Baseline"]);
});

test("selected paths are unique and stable regardless of input order", () => {
  const paths = [
    "src/core/problem/problem_gen.ts",
    "src/topics/machine_design/shafting/power_and_loads/index.js",
    "src/core/problem/problem_gen.js"
  ];
  assert.deepEqual(selectTestsForChangedPaths(paths), selectTestsForChangedPaths([...paths].reverse()));
  assert.equal(new Set(selectTestsForChangedPaths(paths)).size, selectTestsForChangedPaths(paths).length);
});


test("changed test files under the canonical test root run themselves and the inventory", () => {
  const selected = selectTestsForChangedPaths([
    "test/typescript.test.js",
    "test/issue_pr_bijection_test.js"
  ]);
  assert.ok(selected.includes("test/issue_pr_bijection_test.js"));
  assert.ok(selected.includes("test/typescript.test.js"));
  assert.ok(selected.includes("test/typescript_migration_inventory_test.js"));
});

test("study core, equation derivation, and style changes retain their owning suites", () => {
  const selected = selectTestsForChangedPaths([
    "src/core/study/study_session.ts",
    "src/ui/equations/equation_derivation_view.ts",
    "styles/problem.css"
  ]);
  assert.ok(selected.includes("test/study_session_test.js"));
  assert.ok(selected.includes("test/equation_model_test.js"));
  assert.ok(selected.includes("test/theme_controller_test.js"));
  assert.ok(selected.includes("test/sidebar_view_test.js"));
});


test("deleted source paths still select their owning domain suites", () => {
  const plan = createCiVerificationPlan(
    ["src/topics/machine_design/shafting/power_and_loads/index.ts"],
    { fileExists: () => false }
  );
  assert.ok(plan.testFiles.includes("test/shaft_power_loads_test.js"));
  assert.ok(plan.testFiles.includes("test/physical_constraints_test.js"));
});

test("deleted test files fall back to executable smoke and hygiene suites", () => {
  const selected = selectTestsForChangedPaths(
    ["test/shaft_power_loads_test.js"],
    { fileExists: () => false }
  );
  assert.ok(!selected.includes("test/shaft_power_loads_test.js"));
  assert.ok(selected.includes("test/run_test.js"));
  assert.ok(selected.includes("test/run_hygiene_test.js"));
});

test("whole-repository migration inventory runs for root, tooling, and test-support changes", () => {
  const changedPaths = [
    "app.js",
    ".github/scripts/new-helper.mjs",
    "scripts/new-helper.cjs",
    "scripts/typescript-migration-baseline.json",
    "src/new-module.ts",
    "test/new_test.js",
    "test/fixtures/new-fixture.json",
    "types/new.ts"
  ];
  for (const changedPath of changedPaths) {
    const selected = selectTestsForChangedPaths([changedPath]);
    assert.ok(selected.includes("test/typescript_migration_inventory_test.js"), changedPath);
  }
});


test("re-intaken engineering topics route to independent numerical oracles from TS and generated JS paths", () => {
  const cases: readonly (readonly [string, string, string])[] = [
    ["src/topics/engineering_economics/project_analysis/cash_flow_equivalence/index.ts", "src/topics/engineering_economics/project_analysis/cash_flow_equivalence/index.js", "test/engineering_economics_problem_test.js"],
    ["src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/index.ts", "src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/index.js", "test/measurement_uncertainty_problem_test.js"],
    ["src/topics/manufacturing/machining/machining_parameters/index.ts", "src/topics/manufacturing/machining/machining_parameters/index.js", "test/machining_problem_test.js"],
    ["src/topics/powerplant_design/piping/piping_hydraulics/index.ts", "src/topics/powerplant_design/piping/piping_hydraulics/index.js", "test/powerplant_piping_problem_test.js"]
  ];
  for (const [source, generated, oracle] of cases) {
    const fromTs = selectTestsForChangedPaths([source]);
    const fromJs = selectTestsForChangedPaths([generated]);
    assert.deepEqual(fromTs, fromJs);
    assert.ok(fromTs.includes(oracle), oracle);
    assert.ok(fromTs.includes("test/topic_system_contract_test.js"));
    assert.ok(fromTs.includes("test/physical_constraints_test.js"));
  }
});


test("authored assessment adapter changes select the canonical integration suite", () => {
  const selected = selectTestsForChangedPaths(["src/mcq/assessment_adapter.ts"]);
  assert.ok(selected.includes("test/assessment_generation_test.js"));
  assert.ok(selected.includes("test/assessment_sessions_test.js"));
});


test("authored Algebra source and curriculum changes select migration-preservation oracles", () => {
  const changedPaths = [
    "src/core/assessment/assessment_authored_algebra.ts",
    "src/curriculum/mesl/algebra.ts",
    "src/curriculum/catalog.json",
    "test/fixtures/migration_inputs/algebra_pr759_source.json",
    "test/fixtures/migration_inputs/powerplant_pr835_source.json"
  ];
  for (const changedPath of changedPaths) {
    const selected = selectTestsForChangedPaths([changedPath]);
    assert.ok(selected.includes("test/algebra_migration_fixture_test.js"), changedPath);
  }
  const algebraModelTests = selectTestsForChangedPaths(["src/curriculum/mesl/algebra.ts"]);
  assert.ok(algebraModelTests.includes("test/mesl_algebra_knowledge_test.js"));
});

test("registry generator changes select both topic and MCQ registry suites", () => {
  const selected = selectTestsForChangedPaths(["scripts/build/gen_registry.js"]);
  assert.ok(selected.includes("test/mcq_test.js"));
  assert.ok(selected.includes("test/topic_system_contract_test.js"));
});


test("root app TypeScript source and generated entrypoint share app tests and required workflows", () => {
  const source = createCiVerificationPlan(["app.ts"]);
  const generated = createCiVerificationPlan(["app.js"]);
  assert.deepEqual(source.testFiles, generated.testFiles);
  for (const file of [
    "test/typescript_migration_inventory_test.js",
    "test/run_test.js",
    "test/architecture_invariants_test.js",
    "test/github_platform_contract_test.js",
    "test/run_hygiene_test.js"
  ]) assert.ok(source.testFiles.includes(file), file);
  for (const workflow of [
    "UI Quality",
    "Browser Performance Baseline",
    "Statement Corpus Review"
  ]) assert.ok(source.requiredWorkflows.includes(workflow), workflow);
});

test("problem presenter TypeScript and generated JavaScript route to answer-frame and persistence suites", () => {
  const source = selectTestsForChangedPaths(["src/ui/problem/problem_view.ts"]);
  const generated = selectTestsForChangedPaths(["src/ui/problem/problem_view.js"]);
  assert.deepEqual(source, generated);
  for (const file of [
    "test/problem_session_test.js",
    "test/unit_catalog_test.js",
    "test/strict_answer_frame_test.js"
  ]) assert.ok(source.includes(file), file);
});

test("pedagogy map and evidence docs route to the pedagogy screen map contract test", () => {
  for (const changedPath of [
    "docs/pedagogy-screen-map.md",
    "docs/learning-ux-evidence.md",
    "docs/learner-journey.md",
    "docs/feature-map.md",
    "docs/multiple-choice.md"
  ]) {
    const selected = selectTestsForChangedPaths([changedPath]);
    assert.ok(selected.includes("test/pedagogy_screen_map_test.js"), changedPath);
  }
});

test("a docs-only candidate after a range that touched src/ requires only BSME Reviewer Tests", () => {
  const plan = createCiVerificationPlan([
    "docs/learning-ux-evidence.md",
    "docs/learning-ux-flows.md"
  ]);
  assert.deepEqual(plan.requiredWorkflows, ["BSME Reviewer Tests"]);
});

test("Pages validation scopes required workflows to the candidate commit's own changes", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  assert.match(workflow, /rev-parse "\$CANDIDATE_SHA\^"/);
  assert.doesNotMatch(workflow, /base_sha="\$previous_deploy_sha"/);
  assert.match(workflow, /did not pass for \$CANDIDATE_SHA/);
});
