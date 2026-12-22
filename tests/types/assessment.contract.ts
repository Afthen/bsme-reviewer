import type {
  AssessmentQuestion,
  AssessmentGenerationRequest,
  AssessmentEngine,
  AssessmentResponseAdapter,
  AssessmentQuestionKind,
  SingleChoiceResponseSpec,
  NumericResponseSpec
} from "../../src/core/assessment_types.js";
import type { EngineeringKnowledgeTheory } from "../../src/core/engineering_theory.js";

const kinds: readonly AssessmentQuestionKind[] = [
  "conceptual-mcq",
  "numerical-mcq",
  "word-problem",
  "proportionality",
  "multi-step-mcq",
  "free-response"
];

const choice: SingleChoiceResponseSpec = {
  kind: "single-choice",
  choices: [
    { id: "correct", text: "Correct result", role: "correct" },
    {
      id: "distractor-1",
      text: "Common error",
      role: "distractor",
      distractor: {
        id: "d1",
        text: "Common error",
        misconceptionId: "forgot-square",
        diagnostic: "The length term was not squared.",
        derivation: "Used a linear instead of quadratic relationship."
      }
    }
  ],
  correctChoiceId: "correct"
};

const numeric: NumericResponseSpec = {
  kind: "numeric",
  targetQuantityId: "quantity:torque",
  expectedValue: 120,
  unit: "N·m",
  absoluteTolerance: 0.01,
  relativeTolerance: 0.001
};

declare const question: AssessmentQuestion;
declare const knowledge: EngineeringKnowledgeTheory;
declare const engine: AssessmentEngine;
declare const request: AssessmentGenerationRequest;
declare const adapter: AssessmentResponseAdapter<unknown>;

const generated = engine.generate(knowledge, request);
const questionKind: AssessmentQuestionKind = question.kind;
const presented = adapter.present(question);
void [kinds, choice, numeric, generated, questionKind, presented];
