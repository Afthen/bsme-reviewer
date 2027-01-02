/**
 * Selects a deterministic test-file set from the canonical available inventory.
 * CI can run an explicit subset or exclude one suite for independent sharding.
 */
export function selectTestFiles(availableTestFiles: readonly string[], {
  requestedTestFiles = null,
  excludedTestFiles = [],
  helperTestFiles = {}
}: {
  readonly requestedTestFiles?: readonly string[] | null;
  readonly excludedTestFiles?: readonly string[];
  readonly helperTestFiles?: Readonly<Record<string, string>>;
} = {}): string[] {
  if (!Array.isArray(availableTestFiles) ||
      (requestedTestFiles !== null && !Array.isArray(requestedTestFiles)) ||
      !Array.isArray(excludedTestFiles) ||
      !helperTestFiles || typeof helperTestFiles !== "object" || Array.isArray(helperTestFiles)) {
    throw new TypeError("Test-file selections must be arrays.");
  }

  const normalize = (file: string): string => helperTestFiles[file] ?? file;
  const requested: string[] = requestedTestFiles === null
    ? [...availableTestFiles]
    : [...new Set(requestedTestFiles.map(normalize))];
  const excluded: string[] = [...new Set(excludedTestFiles.map(normalize))];
  const available = new Set(availableTestFiles);
  const unknown = [...new Set([...requested, ...excluded])]
    .filter((file: string) => !available.has(file));

  if (unknown.length > 0) {
    throw new Error(`Unknown or unavailable test files: ${unknown.join(", ")}`);
  }

  const excludedSet = new Set(excluded);
  const selected = requested.filter((file: string) => !excludedSet.has(file));
  if (selected.length === 0) {
    throw new Error("No test files selected. Set BSME_TEST_FILES or run the full suite.");
  }
  return selected;
}

/**
 * Keep only changed paths that still resolve to regular files.
 * Added, modified, and rename-destination paths survive; deleted/old rename paths do not.
 */
export function filterExistingChangedPaths(
  changedPaths: readonly string[],
  fileExists: (path: string) => boolean
): string[] {
  if (!Array.isArray(changedPaths) || typeof fileExists !== "function") {
    throw new TypeError("Changed paths and a file-existence predicate are required.");
  }
  return changedPaths.filter((file: string) => file.length > 0 && fileExists(file));
}


const TEST_GROUPS = Object.freeze({
  spatial: [
    "test/spatial_layout_test.js", "test/spatial_vertical_slices_test.js",
    "test/spatial_svg_renderer_test.js", "test/spatial_model_test.js",
    "test/spatial_composition_test.js", "test/spatial_geometry_test.js",
    "test/spatial_process_view_test.js", "test/spatial_svg_atlas_test.js"
  ],
  shafting: [
    "test/shaft_power_loads_test.js", "test/shaft_rigidity_torsion_test.js",
    "test/shaft_torsional_vibration_reference_test.js", "test/shaft_key_system_test.js",
    "test/shaft_application_reference_test.js", "test/shafting_system_projection_test.js",
    "test/physical_constraints_test.js", "test/topic_system_contract_test.js"
  ],
  powerplant: [
    "test/powerplant_design_topics_test.js", "test/problem_statement_test.js",
    "test/refrigeration_test.js", "test/statement_ir_test.js", "test/steam_properties_test.js",
    "test/topic_system_contract_test.js"
  ],
  hvac: [
    "test/hvac_bypass_adp_test.js", "test/hvac_dryers_projection_test.js",
    "test/hvac_mixed_air_reference_test.js", "test/hvac_saturation_properties_test.js",
    "test/physical_constraints_test.js", "test/topic_system_contract_test.js"
  ],
  machineDesign: [
    "test/mechanical_topics_test.js", "test/gear_form_factors_test.js",
    "test/gear_relations_test.js", "test/gear_schema_test.js",
    "test/gear_system_migration_test.js", "test/physical_constraints_test.js"
  ],
  topic: [
    "test/run_test.js", "test/topic_system_contract_test.js",
    "test/physical_constraints_test.js"
  ],
  mcq: [
    "test/run_test.js", "test/mcq_mastery_storage_test.js",
    "test/assessment_sessions_test.js", "test/mcq_launcher_activity_test.js", "test/mcq_question_media_test.js",
    "test/mcq_setup_view_test.js", "test/mcq_timer_test.js",
    "test/mcq_math_typesetting_test.js"
  ],
  mastery: [
    "test/run_test.js", "test/taxonomy_test.js",
    "test/mastery_selection_test.js", "test/topic_mastery_tree_test.js"
  ],
  ui: [
    "test/run_test.js", "test/sidebar_view_test.js",
    "test/carousel_tooltip_view_test.js",
    "test/topic_mastery_tree_test.js", "test/architecture_invariants_test.js",
    "test/github_platform_contract_test.js", "test/theme_controller_test.js"
  ],
  core: ["test/run_test.js", "test/architecture_invariants_test.js"]
});

const EXACT_TEST_RULES = Object.freeze([
  { paths: ["src/core/assessment/assessment_authored_algebra.js", "src/curriculum/mesl/algebra.js", "src/curriculum/catalog.json"], tests: ["test/algebra_migration_fixture_test.js", "test/assessment_generation_test.js", "test/curriculum_catalog_test.js", "test/mesl_algebra_knowledge_test.js", "test/mesl_engineering_economics_knowledge_test.js"] },
  { paths: ["src/curriculum/knowledge_graph.js", "src/curriculum/mesl/courses/engineering_economics.js"], tests: ["test/mesl_engineering_economics_knowledge_test.js", "test/knowledge_graph_projection_test.js"] },
  { paths: ["src/ui/topic/topic_mastery_tree.js", "src/mastery/aggregation.js"], tests: ["test/topic_mastery_tree_test.js"] },
  { paths: ["src/mcq/assessment_adapter.js"], tests: ["test/assessment_generation_test.js", ...TEST_GROUPS.mcq] },
  { paths: ["src/mcq/machine_design/basics/set.json", "src/mcq/machine_design_blueprint.js", "src/mcq/me_laws/ethics_codes_standards/set.json", "src/mcq/me_laws_blueprint.js", "src/mcq/manufacturing/machining_parameters/set.json", "src/mcq/manufacturing_blueprint.js", "src/mcq/power_plant/basics/set.json", "src/mcq/power_plant_blueprint.js", "src/mcq/pipe_cns/blueprint/set.json", "src/mcq/pipe_cns_blueprint.js", "src/mcq/industrial_plant/engineering/set.json", "src/mcq/industrial_plant_blueprint.js", "src/mcq/bosh/basic_occupational_safety_health/set.json", "src/mcq/bosh_blueprint.js", "src/mcq/mele_mcq_subject_tags.js"], tests: ["test/mele_exam_bank_test.js", "test/mcq_bank_generator_test.js"] },
  { paths: ["src/mastery/engine.js"], tests: ["test/taxonomy_test.js", "test/mastery_selection_test.js"] },
  { paths: ["src/ui/problem/problem_view.js", "src/core/problem/problem_session.js"], tests: ["test/problem_session_test.js", "test/unit_catalog_test.js", "test/strict_answer_frame_test.js"] },
  { paths: ["src/core/problem/problem_gen.js"], tests: ["test/unit_catalog_test.js", "test/physical_constraints_test.js", "test/powerplant_design_topics_test.js", "test/problem_statement_test.js"] },
  { paths: ["src/core/physics/physical_constraints.js", "src/core/knowledge/graph_solver.js", "src/core/knowledge/relation_builder.js"], tests: ["test/physical_constraints_test.js"] },
  { paths: ["src/core/problem/problem_statement.js"], tests: ["test/problem_statement_test.js", "test/statement_ir_test.js"] },
  { paths: ["src/topics/powerplant_design/renewable_power_plants/solar_photovoltaic/schema.js"], tests: ["test/problem_statement_test.js"] },
  { paths: ["src/topics/powerplant_design/fuel_and_combustion/combustion/schema.js"], tests: ["test/unit_catalog_test.js", "test/physical_constraints_test.js", "test/powerplant_design_topics_test.js"] },
  { paths: ["src/topics/powerplant_design/plant_safety/law/schema.js", "src/topics/powerplant_design/plant_safety/law/relations.js", "src/topics/powerplant_design/plant_safety/law/system.js", "src/topics/powerplant_design/plant_safety/law/index.js"], tests: ["test/plant_safety_test.js", "test/unit_catalog_test.js", "test/physical_constraints_test.js"] },
  { paths: ["src/topics/machine_design/shafting/rigidity_deflection/schema.js", "src/topics/machine_design/shafting/rigidity_deflection/relations.js"], tests: ["test/physical_constraints_test.js", "test/shafting_system_projection_test.js"] },
  { paths: ["src/core/knowledge/equation.js"], tests: ["test/equation_model_test.js"] },
  { paths: ["src/core/knowledge/equation_path.js"], tests: ["test/equation_path_test.js"] },
  { paths: ["src/core/study/learner_knowledge.js"], tests: ["test/learner_knowledge_test.js"] },
  { paths: ["src/core/physics/numerical_quadrature.js"], tests: ["test/numerical_quadrature_test.js"] },
  { paths: ["src/core/knowledge/solution_derivation.js"], tests: ["test/solution_derivation_test.js"] },
  { paths: ["src/core/physics/unit_catalog.js"], tests: ["test/unit_catalog_test.js"] },
  { paths: ["src/core/knowledge/topic_mix.js"], tests: ["test/topic_mix_test.js", "test/topic_mastery_tree_test.js", "test/mastery_selection_test.js"] },
  { paths: ["src/core/knowledge/topic_system_projection.js"], tests: ["test/topic_system_projection_test.js", "test/topic_system_contract_test.js"] },
  { paths: ["src/core/physics/unit_conversion_activity.js"], tests: ["test/unit_conversion_activity_test.js"] },
  { paths: ["src/core/physics/unit_forms.js", "src/ui/unit/unit_dial_model.js"], tests: ["test/unit_forms_test.js"] },
  { paths: ["src/ui/carousel_view.js", "src/ui/tooltip_view.js"], tests: ["test/carousel_tooltip_view_test.js"] },
  { paths: ["src/ui/equations/equation_selection_view.js"], tests: ["test/equation_selection_view_test.js"] },
  { paths: ["src/ui/equations/equation_derivation_view.js"], tests: ["test/equation_model_test.js"] },
  { paths: ["src/ui/sidebar_view.js", "app.js", "index.html"], tests: TEST_GROUPS.ui },
  { paths: ["src/ui/mcq/mcq_math_typesetting.js"], tests: ["test/mcq_math_typesetting_test.js"] },
  { paths: ["src/ui/assessment/assessment_sessions.js"], tests: ["test/assessment_sessions_test.js", "test/mcq_launcher_activity_test.js"] },
  { paths: ["src/ui/mcq/mcq_view.js"], tests: ["test/mcq_launcher_activity_test.js", "test/mcq_setup_view_test.js", "test/mcq_timer_test.js"] },
  { paths: ["src/ui/mcq/mcq_question_media.js"], tests: ["test/mcq_question_media_test.js"] },
  { paths: ["src/ui/mcq/mcq_setup_view.js"], tests: ["test/mcq_setup_view_test.js"] },
  { paths: ["src/ui/mcq/mcq_timer.js"], tests: ["test/mcq_timer_test.js"] },
  { paths: ["src/ui/study/study_topic_tags.js"], tests: ["test/study_topic_tags_test.js"] },
  { paths: ["src/ui/theme_controller.js"], tests: ["test/theme_controller_test.js", "test/theme_contrast_test.js"] },
  { paths: ["src/ui/topic/topic_reference_view.js"], tests: ["test/topic_reference_view_test.js"] },
  { paths: ["src/ui/unit/unit_conversion_view.js"], tests: ["test/unit_conversion_view_test.js"] },
  { paths: ["src/ui/xmb_model.js"], tests: ["test/xmb_model_test.js"] }
]);

const PREFIX_TEST_RULES = Object.freeze([
  { prefix: "src/core/spatial/", tests: TEST_GROUPS.spatial },
  { prefix: "src/spatial_extensions/", tests: ["test/spatial_extension_proof_test.js", "test/spatial_layout_test.js", "test/spatial_composition_test.js", "test/spatial_svg_renderer_test.js"] },
  { prefix: "src/ui/spatial/", tests: TEST_GROUPS.spatial },
  { prefix: "src/topics/machine_design/shafting/", tests: TEST_GROUPS.shafting },
  { prefix: "src/topics/machine_design/common/", tests: TEST_GROUPS.machineDesign },
  { prefix: "src/topics/machine_design/", tests: TEST_GROUPS.machineDesign },
  { prefix: "src/topics/hvac/", tests: TEST_GROUPS.hvac },
  { prefix: "src/topics/powerplant_design/", tests: TEST_GROUPS.powerplant },
  { prefix: "src/topics/engineering_economics/project_analysis/cash_flow_equivalence/", tests: ["test/engineering_economics_problem_test.js", "test/topic_system_contract_test.js", "test/physical_constraints_test.js"] },
  { prefix: "src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/", tests: ["test/measurement_uncertainty_problem_test.js", "test/topic_system_contract_test.js", "test/physical_constraints_test.js"] },
  { prefix: "src/topics/manufacturing/machining/machining_parameters/", tests: ["test/machining_problem_test.js", "test/topic_system_contract_test.js", "test/physical_constraints_test.js"] },
  { prefix: "src/topics/powerplant_design/piping/piping_hydraulics/", tests: ["test/powerplant_piping_problem_test.js", "test/topic_system_contract_test.js", "test/physical_constraints_test.js"] },
  { prefix: "src/topics/", tests: TEST_GROUPS.topic },
  { prefix: "src/mcq/", tests: TEST_GROUPS.mcq },
  { prefix: "src/mastery/", tests: TEST_GROUPS.mastery },
  { prefix: "src/core/physics/steam_properties/", tests: ["test/steam_properties_test.js", "test/powerplant_design_topics_test.js"] },
  { prefix: "src/core/assessment/", tests: ["test/assessment_generation_test.js", "test/run_test.js"] },
  { prefix: "src/core/study/", tests: ["test/flow_state_test.js", "test/study_preferences_test.js", "test/study_activity_recipe_test.js", "test/study_session_test.js", "test/study_session_completion_test.js", "test/study_session_launcher_test.js", "test/study_session_timer_test.js", "test/learning_modes_test.js"] },
  { prefix: "src/core/mastery/", tests: ["test/test_mastery_test.js"] },
  { prefix: "src/core/", tests: TEST_GROUPS.core },
  { prefix: "src/ui/mcq/", tests: TEST_GROUPS.mcq },
  { prefix: "src/ui/study/", tests: ["test/study_preferences_test.js", "test/study_launcher_view_test.js", "test/study_activity_selector_test.js", "test/study_activity_recipe_test.js", "test/study_session_test.js", "test/study_session_completion_test.js", "test/study_session_launcher_test.js", "test/study_session_timer_test.js", "test/study_workspace_view_test.js", "test/review_later_view_test.js", "test/study_reading_view_test.js"] },
  { prefix: "src/ui/", tests: TEST_GROUPS.ui },
  { prefix: "src/cas/units/", tests: ["test/unit_catalog_test.js", "test/unit_frame_coherence_test.js", "test/prefix_policy_test.js"] },
  { prefix: "src/cas/", tests: ["test/run_test.js", "test/unit_catalog_test.js"] },
  { prefix: "src/vendor/iapws-if97/", tests: ["test/steam_properties_test.js", "test/powerplant_design_topics_test.js"] },
  { prefix: "src/topics/manufacturing/", tests: ["test/welding_test.js", "test/casting_test.js", "test/metal_forming_test.js", "test/sheet_metal_test.js", "test/metrology_test.js", "test/heat_treatment_test.js", "test/shop_machinery_test.js"] },
  { prefix: "src/", tests: ["test/run_test.js", "test/run_hygiene_test.js"] }
]);

function canonicalGeneratedSourcePath(file: string): string {
  // Keep the public /app.js entrypoint while treating root app.ts as its source.
  if (file === "app.ts") return "app.js";
  if (file.startsWith("src/") && file.endsWith(".ts") && !file.endsWith(".d.ts")) {
    return file.slice(0, -3) + ".js";
  }
  return file;
}

/**
 * Map canonical source/generated paths to a deterministic, conservative draft test set.
 * TypeScript sources are normalized to their generated sibling so both representations
 * share exactly one test-routing contract.
 */
export function selectTestsForChangedPaths(
  changedPaths: readonly string[],
  { fileExists = () => true }: { readonly fileExists?: (path: string) => boolean } = {}
): string[] {
  if (!Array.isArray(changedPaths) || typeof fileExists !== "function") {
    throw new TypeError("Changed paths and a file-existence predicate are required.");
  }
  const selected = new Set<string>();
  const add = (tests: readonly string[]): void => {
    for (const file of tests) selected.add(file);
  };
  const addChangedTest = (file: string): void => {
    if (fileExists(file)) add([file]);
    else add(["test/run_test.js", "test/run_hygiene_test.js"]);
  };

  for (const rawPath of changedPaths) {
    if (typeof rawPath !== "string" || rawPath.length === 0) continue;
    const file = canonicalGeneratedSourcePath(rawPath);

    if (
      file === "docs/pedagogy-screen-map.md" ||
      file === "docs/learning-ux-evidence.md" ||
      file === "docs/learner-journey.md" ||
      file === "docs/feature-map.md" ||
      file === "docs/multiple-choice.md"
    ) {
      add(["test/pedagogy_screen_map_test.js"]);
      continue;
    }

    if (file === "README.md" || file.startsWith("docs/")) continue;

    if (file.startsWith("styles/")) {
      add(["test/theme_controller_test.js", "test/theme_contrast_test.js", "test/sidebar_view_test.js"]);
      continue;
    }

    if (
      file === "package.json" || file === "package-lock.json" || file === ".nvmrc" ||
      (file.startsWith("tsconfig") && file.endsWith(".json"))
    ) {
      add(["test/run_test.js", "test/run_hygiene_test.js"]);
      continue;
    }

    if (file === "app.js") {
      add(["test/typescript_migration_inventory_test.js", ...TEST_GROUPS.ui, "test/run_hygiene_test.js"]);
      continue;
    }

    if (file.startsWith("types/")) {
      add(["test/typescript_migration_inventory_test.js"]);
      continue;
    }

    if (file.startsWith(".github/")) {
      add(["test/typescript_migration_inventory_test.js"]);
      add(["test/audit_workflow_coalescing_test.js", "test/run_hygiene_test.js", "test/workflow_yaml_contract_test.js"]);
      continue;
    }

    if (file.startsWith("scripts/")) {
      add(["test/typescript_migration_inventory_test.js"]);
      if (file === "scripts/dev/generate_mcq_bank.js" || file === "scripts/mcq_bank_templates/machine_design_basics.json" || file === "scripts/mcq_bank_templates/me_laws_ethics_codes_standards.json" || file === "scripts/mcq_bank_templates/manufacturing_machining_parameters.json" || file === "scripts/mcq_bank_templates/industrial_plant_engineering.json" || file === "scripts/mcq_bank_templates/bosh_basic_occupational_safety_health.json") {
        add(["test/mele_exam_bank_test.js", "test/mcq_bank_generator_test.js"]);
      } else if (file === "scripts/build/gen_registry.js") {
        add(["test/mcq_test.js", "test/topic_system_contract_test.js", "test/run_test.js"]);
      } else if (file === "scripts/governance/merged_branch_cleanup.js") {
        add(["test/merged_branch_cleanup_test.js"]);
      } else if (file === "scripts/ci/check_no_bak_files.js") {
        add(["test/no_bak_files_check_test.js"]);
      } else if (file === "scripts/ci/check_worktrees.js") {
        add(["test/worktree_check_test.js"]);
      } else if (
        file === "scripts/ci/test_file_selection.js" ||
        file === "scripts/ci/ci_verification_plan.mjs" ||
        file === "scripts/ci/filter_existing_changed_paths.js" ||
        file === "scripts/ci/test_inventory.js" ||
        file === "scripts/ci/run_tests.js"
      ) {
        add(["test/ci_verification_plan_test.js", "test/run_hygiene_test.js"]);
      } else if (file === "scripts/ci/test_matrix_sharding.js") {
        add(["test/derivation_matrix_test.js", "test/run_hygiene_test.js"]);
      } else if (file === "scripts/governance/audit-workflow-coalescing.cjs") {
        add(["test/audit_workflow_coalescing_test.js", "test/run_hygiene_test.js"]);
      } else {
        add(["test/run_hygiene_test.js"]);
      }
      continue;
    }

    if (file.startsWith("test/")) {
      add(["test/typescript_migration_inventory_test.js"]);
      if (
        file === "test/matrix_worker.js" || file === "test/matrix_helpers.js" ||
        file === "test/latex_oracle.js" || file === "test/derivation_matrix_test.js"
      ) {
        add(["test/derivation_matrix_test.js", "test/run_hygiene_test.js"]);
      } else if (file === "test/validator.js") {
        add(["test/topic_system_contract_test.js", "test/run_test.js", "test/physical_constraints_test.js"]);
      } else if (
        file === "test/fixtures/migration_inputs/algebra_pr759_source.json" ||
        file === "test/fixtures/migration_inputs/powerplant_pr835_source.json"
      ) {
        add(["test/algebra_migration_fixture_test.js"]);
      } else if (file.startsWith("test/fixtures/")) {
        add(["test/powerplant_design_topics_test.js"]);
      } else if (file === "test/topic_mix_test.js") {
        add(["test/topic_mastery_tree_test.js", "test/mastery_selection_test.js", "test/run_test.js"]);
      } else if (file.endsWith("_test.js") || file.endsWith(".test.js")) {
        addChangedTest(file);
      } else {
        add(["test/run_hygiene_test.js"]);
      }
      continue;
    }

    if (file.startsWith("src/")) {
      add(["test/typescript_migration_inventory_test.js"]);
      add(["test/run_test.js", "test/run_hygiene_test.js"]);
      for (const rule of EXACT_TEST_RULES) {
        if (rule.paths.includes(file)) add(rule.tests);
      }
      for (const rule of PREFIX_TEST_RULES) {
        if (file.startsWith(rule.prefix)) add(rule.tests);
      }
      if (
        file.startsWith("src/topics/") &&
        ["/index.js", "/diagram.js", "/spatial_composition.js"].some(suffix => file.endsWith(suffix))
      ) {
        add(TEST_GROUPS.spatial);
      }
      if (file.startsWith("src/topics/") && file.endsWith("/system.js")) {
        add(["test/topic_system_contract_test.js"]);
      }
      if (file.startsWith("src/topics/machine_design/shafting/power_and_loads/")) {
        add(TEST_GROUPS.shafting);
      }
      if (file.startsWith("src/topics/machine_design/shafting/rigidity_deflection/")) {
        add(["test/physical_constraints_test.js", "test/shafting_system_projection_test.js"]);
      }
      if (file.startsWith("src/topics/hvac/common/") || file.startsWith("src/topics/machine_design/common/")) {
        add(["test/physical_constraints_test.js"]);
      }
      continue;
    }

    add(["test/run_hygiene_test.js"]);
  }

  return [...selected].sort();
}
