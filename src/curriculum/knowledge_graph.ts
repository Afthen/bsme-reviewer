/**
 * Lazily builds the curriculum graph from the repository's canonical topic models.
 * No topic manifest is copied or synchronized into a second relationship registry.
 */
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../core/engineering_theory.js";
import { buildEngineeringKnowledgeGraph } from "../core/knowledge_graph.js";
import type { EngineeringKnowledgeGraph } from "../core/knowledge_graph.js";
import { loadAllTopics } from "../topics/index.js";

let graphPromise: Promise<EngineeringKnowledgeGraph> | null = null;

export function loadCurriculumKnowledgeGraph(): Promise<EngineeringKnowledgeGraph> {
  if (!graphPromise) {
    graphPromise = loadAllTopics()
      .then(topics => {
        const theory = createEngineeringKnowledgeTheory(topics);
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
