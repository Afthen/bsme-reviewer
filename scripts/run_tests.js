/**
 * scripts/run_tests.js
 * Cross-platform test runner for Windows, macOS, Linux, and GitHub Codespaces.
 * Verifies generated registries, executes the test suite with quiet_reporter,
 * and provides true real-time streaming tee to terminal and tmp/test_out.txt.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { selectTestFiles } from "./test_file_selection.js";
import { discoverTestFiles, validateHelperImports, validateTestInventory } from "./test_inventory.js";

const ROOT = process.cwd();
const TMP_DIR = path.join(ROOT, "tmp");
const OUT_FILE = path.join(TMP_DIR, "test_out.txt");

fs.mkdirSync(TMP_DIR, { recursive: true });

// 1. Verify generated registries without mutating committed source files.
const genReg = path.join(ROOT, "scripts", "gen_registry.js");
if (fs.existsSync(genReg)) {
  execFileSync(process.execPath, [genReg, "--check"], { cwd: ROOT, stdio: "inherit" });
}

// 2. Build test file suite
const availableTestFiles = [
  "test/validator_contract_test.js",
  "test/validator_rng_test.js",
  "test/local_run_documentation_test.js",
  "test/strict_answer_frame_test.js",
  "test/accessibility_audit_script_test.js",
  "test/mastery_selection_test.js",
  "test/run_test.js",
  "test/problem_statement_test.js",
  "test/statement_ir_test.js",
  "test/topic_connections_test.js",
  "test/engineering_theory_test.js",
  "test/topic_system_contract_test.js",
  "test/topic_system_projection_test.js",
  "test/shafting_system_projection_test.js",
  "test/shaft_torsional_vibration_reference_test.js",
  "test/shaft_application_reference_test.js",
  "test/topic_reference_view_test.js",
  "test/physical_constraints_test.js",
  "test/thin_wall_applicability_test.js",
  "test/cooling_tower_balance_test.js",
  "test/hvac_mixed_air_reference_test.js",
  "test/hvac_dryers_projection_test.js",
  "test/hvac_saturation_properties_test.js",
  "test/hvac_bypass_adp_test.js",
  "test/sidebar_view_test.js",
  "test/mcq_timer_test.js",
  "test/mcq_launcher_activity_test.js",
  "test/mcq_setup_view_test.js",
  "test/pages_preview_build_test.js",
  "test/equation_path_test.js",
  "test/equation_selection_view_test.js",
  "test/study_launcher_view_test.js",
  "test/study_activity_selector_test.js",
  "test/study_activity_recipe_test.js",
  "test/study_topic_tags_test.js",
  "test/learner_knowledge_test.js",
  "test/solution_derivation_test.js",
  "test/unit_converter_privacy_test.js",
  "test/katex_asset_integrity_test.js",
  "test/study_session_test.js",
  "test/study_preferences_test.js",
  "test/problem_session_test.js",
  "test/topic_mastery_tree_test.js",
  "test/architecture_invariants_test.js",
  "test/powerplant_design_topics_test.js",
  "test/steam_properties_test.js",
  "test/numerical_quadrature_test.js",
  "test/mechanical_topics_test.js",
  "test/engineering_economics_problem_test.js",
  "test/measurement_uncertainty_problem_test.js",
  "test/proportionality_test.js",
  "test/taxonomy_test.js",
  "test/curriculum_catalog_test.js",
  "test/curriculum_explorer_view_test.js",
  "test/couplings_test.js",
  "test/run_hygiene_test.js",
  "test/skeleton_test.js",
  "test/unit_frame_coherence_test.js",
  "test/derivation_matrix_test.js",
  "test/equation_model_test.js",
  "test/rate_parts_test.js",
  "test/shared_token_sum_test.js",
  "test/patch_test.js",
  "test/trace_test.js",
  "test/section_d_test.js",
  "test/sibling_markup_test.js",
  "test/memo_equivalence_test.js",
  "test/solver_admission_test.js",
  "test/unit_catalog_test.js",
  "test/xmb_model_test.js",
  "test/unit_forms_test.js",
  "test/unit_conversion_view_test.js",
  "test/unit_conversion_activity_test.js",
  "test/theme_contrast_test.js",
  "test/theme_controller_test.js",
  "test/github_platform_contract_test.js",
  "test/patch_format_test.js",
  "test/prefix_policy_test.js",
  "test/ctx_test.js",
  "test/reporter_test.js",
  "test/spatial_model_test.js",
  "test/spatial_composition_test.js",
  "test/spatial_process_view_test.js",
  "test/spatial_layout_test.js",
  "test/spatial_geometry_test.js",
  "test/spatial_vertical_slices_test.js",
  "test/spatial_svg_renderer_test.js",
  "test/spatial_svg_atlas_test.js",
  "test/spatial_extension_proof_test.js",
  "test/mcq_mastery_storage_test.js",
  "test/mcq_question_media_test.js",
  "test/mcq_math_typesetting_test.js",
  "test/unit_conversion_flags_test.js",
  "test/merged_branch_cleanup_test.js",
  "test/agent_workspace_test.js",
  "test/agent_task_graph_test.js",
  "test/branch_lifecycle_report_test.js",
  "test/issue_pr_bijection_test.js",
  "test/audit_workflow_coalescing_test.js",
  "test/agent_ready_queue_test.js",
  "test/github_api_budget_test.js",
  "test/github_task_snapshot_test.js",
  "test/agent_event_audit_test.js"
];

const helperTestFiles = {
  "test/mcq_test.js": "test/run_test.js",
  "test/topic_mix_test.js": "test/run_test.js"
};
const discoveredTestFiles = discoverTestFiles(ROOT);
const inventorySummary = validateTestInventory({
  listedTestFiles: availableTestFiles,
  discoveredTestFiles,
  helperTestFiles
});
validateHelperImports(helperTestFiles, ROOT);


const parseTestFileList = value => value
  ? value.split(/[\s,]+/).filter(Boolean)
  : [];
const requestedTestFiles = parseTestFileList(process.env.BSME_TEST_FILES);
const excludedTestFiles = parseTestFileList(process.env.BSME_EXCLUDE_TEST_FILES);
const testFiles = selectTestFiles(availableTestFiles, {
  requestedTestFiles: requestedTestFiles.length > 0 ? requestedTestFiles : null,
  excludedTestFiles,
  helperTestFiles
});

const extraArgs = process.argv.slice(2);
const reporterPath = "./scripts/quiet_reporter.js";
const testArgs = [
  "--test",
  // Targeted subsets may include multiple suites that temporarily replace
  // global Math.random. Serialize their files to prevent cross-suite RNG races;
  // full verification remains parallelized at the workflow shard level.
  ...(requestedTestFiles.length > 0 ? ["--test-concurrency=1"] : []),
  `--test-reporter=${reporterPath}`,
  ...testFiles,
  ...extraArgs
];

const logStream = fs.createWriteStream(OUT_FILE, { flags: "w", encoding: "utf8" });

const child = spawn(process.execPath, testArgs, {
  cwd: ROOT,
  env: process.env,
  stdio: ["inherit", "pipe", "pipe"]
});

child.stdout.on("data", chunk => {
  process.stdout.write(chunk);
  logStream.write(chunk);
});

child.stderr.on("data", chunk => {
  process.stderr.write(chunk);
  logStream.write(chunk);
});

child.on("close", code => {
  logStream.end(() => {
    process.exit(code ?? 0);
  });
});
