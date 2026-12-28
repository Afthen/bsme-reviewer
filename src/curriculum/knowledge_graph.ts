/**
 * Lazily builds the curriculum graph from the repository's canonical topic models.
 * No topic manifest is copied or synchronized into a second relationship registry.
 */
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../core/engineering_theory.js";
import type { KnowledgeTopicInput } from "../core/engineering_theory.js";
import { buildEngineeringKnowledgeGraph } from "../core/knowledge_graph.js";
import type { EngineeringKnowledgeGraph } from "../core/knowledge_graph.js";
import { loadAllTopics } from "../topics/index.js";
import { MESL_ALGEBRA_TOPICS } from "./mesl/algebra.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "./mesl/differential_calculus.js";
import { MESL_INTEGRAL_CALCULUS_TOPICS } from "./mesl/integral_calculus.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "./mesl/differential_equations.js";
import { MESL_GEOMETRY_TOPICS } from "./mesl/geometry.js";
import { MESL_STATISTICS_TOPICS } from "./mesl/statistics.js";
import { MESL_TRIGONOMETRY_TOPICS } from "./mesl/trigonometry.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "./mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "./mesl/courses/multivariable_calculus.js";
import { MESL_STATICS_TOPICS } from "./mesl/courses/statics.js";
import { MESL_DYNAMICS_TOPICS } from "./mesl/courses/dynamics.js";
import { MESL_STRENGTH_TOPICS } from "./mesl/courses/strength_of_materials.js";
import { MESL_ENGINEERING_ECONOMICS_TOPICS } from "./mesl/courses/engineering_economics.js";

const MESL_KNOWLEDGE_TOPICS: readonly KnowledgeTopicInput[] = Object.freeze([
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
        const knowledgeTopics: readonly KnowledgeTopicInput[] = [...topics, ...MESL_KNOWLEDGE_TOPICS];
        const theory = createEngineeringKnowledgeTheory(knowledgeTopics);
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
