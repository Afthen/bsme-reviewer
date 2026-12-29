/**
 * Lazily builds the curriculum graph from the repository's canonical topic models.
 * No topic manifest is copied or synchronized into a second relationship registry.
 */
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "@core/knowledge/engineering_theory.js";
import { buildEngineeringKnowledgeGraph } from "@core/knowledge/knowledge_graph.js";
import type { EngineeringKnowledgeGraph } from "@core/knowledge/knowledge_graph.js";
import { loadAllTopics } from "@topics/index.js";
import { MESL_ALGEBRA_TOPICS } from "@curriculum/mesl/algebra.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "@curriculum/mesl/differential_calculus.js";
import { MESL_INTEGRAL_CALCULUS_TOPICS } from "@curriculum/mesl/integral_calculus.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "@curriculum/mesl/differential_equations.js";
import { MESL_GEOMETRY_TOPICS } from "@curriculum/mesl/geometry.js";
import { MESL_STATISTICS_TOPICS } from "@curriculum/mesl/statistics.js";
import { MESL_TRIGONOMETRY_TOPICS } from "@curriculum/mesl/trigonometry.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "@curriculum/mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "@curriculum/mesl/courses/multivariable_calculus.js";
import { MESL_STATICS_TOPICS } from "@curriculum/mesl/courses/statics.js";
import { MESL_DYNAMICS_TOPICS } from "@curriculum/mesl/courses/dynamics.js";
import { MESL_STRENGTH_TOPICS } from "@curriculum/mesl/courses/strength_of_materials.js";
import { MESL_ENGINEERING_ECONOMICS_TOPICS } from "@curriculum/mesl/courses/engineering_economics.js";

const MESL_KNOWLEDGE_TOPICS = Object.freeze([
  ...MESL_ALGEBRA_TOPICS,
  ...MESL_DIFFERENTIAL_CALCULUS_TOPICS,
  ...MESL_INTEGRAL_CALCULUS_TOPICS,
  ...MESL_DIFFERENTIAL_EQUATIONS_TOPICS,
  ...MESL_GEOMETRY_TOPICS,
  ...MESL_STATISTICS_TOPICS,
  ...MESL_TRIGONOMETRY_TOPICS,
  ...MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS,
  ...MESL_ADVANCED_ANALYSIS_TOPICS,
  ...MESL_STATICS_TOPICS,
  ...MESL_DYNAMICS_TOPICS,
  ...MESL_STRENGTH_TOPICS,
  ...MESL_ENGINEERING_ECONOMICS_TOPICS
]);

let graphPromise: Promise<EngineeringKnowledgeGraph> | null = null;

export function loadCurriculumKnowledgeGraph(): Promise<EngineeringKnowledgeGraph> {
  if (!graphPromise) {
    graphPromise = loadAllTopics()
      .then(topics => {
        // Keep the legacy topic registry and typed MESL course facts in one derived theory.
        // The graph is a projection; this array is not a second curriculum registry.
        const theory = createEngineeringKnowledgeTheory([...topics, ...MESL_KNOWLEDGE_TOPICS]);
        const discovery = discoverEngineeringKnowledgeStructures(theory);
        return buildEngineeringKnowledgeGraph(theory, discovery);
      })
      .catch(error => {
        graphPromise = null;
        throw error;
      });
  }
  return graphPromise;
}
