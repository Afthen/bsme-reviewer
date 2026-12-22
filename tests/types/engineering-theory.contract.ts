import type {
  EngineeringKnowledgeTheory,
  KnowledgeTopicInput,
  QuantityCorrespondenceCandidate
} from "../../src/core/engineering_theory.js";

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
  constraints: []
};
declare const candidate: QuantityCorrespondenceCandidate;
const cannotUnify: false = candidate.canUnify;
void [topic, theory, cannotUnify];
