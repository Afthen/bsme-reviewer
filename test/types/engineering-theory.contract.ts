import { composeEngineeringKnowledgeTheory } from "../../src/core/knowledge/engineering_theory.js";
import type {
  BoundaryEqualityAssertion,
  EngineeringKnowledgeTheory,
  KnowledgeCompositionInput,
  KnowledgeTopicInput,
  QuantityCorrespondenceCandidate
} from "../../src/core/knowledge/engineering_theory.js";

const topic: KnowledgeTopicInput = {
  id: "contract-topic",
  varsDb: {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" }
  }
};
const theory: EngineeringKnowledgeTheory = {
  version: 1,
  models: [],
  quantities: [],
  relations: [],
  constraints: [],
  compositions: []
};
const assertion: BoundaryEqualityAssertion = {
  id: "boundary",
  leftQuantityId: "left",
  rightQuantityId: "right",
  evidence: { kind: "problem-assumption", assumptionId: "a", statement: "direct coupling", sourceEntityId: "premise", sourceField: "assumptions" }
};
const compositionInput: KnowledgeCompositionInput = {
  id: "composite",
  title: "Composite system",
  assertions: [assertion]
};
declare const candidate: QuantityCorrespondenceCandidate;
const cannotUnify: false = candidate.canUnify;
const compose: typeof composeEngineeringKnowledgeTheory = composeEngineeringKnowledgeTheory;
void [topic, theory, compositionInput, cannotUnify, compose];
