import type {
  AssessmentQuestion,
  AssessmentGenerationRequest,
  AssessmentEngine,
  AssessmentResponseAdapter,
  AssessmentQuestionKind,
  AssessmentResponseKind,
  AssessmentResponseSpec,
  AssessmentReasoning,
  SingleChoiceResponseSpec,
  NumericResponseSpec
} from "../../src/core/assessment/assessment_types.js";
import type { EngineeringKnowledgeTheory } from "../../src/core/knowledge/engineering_theory.js";
import type { AssessmentResponseSubmission } from "../../src/core/assessment/assessment_validation.js";
import type { ProportionalityAssessmentDraft, GeneratedProblemAssessmentContext, ProportionalityPremiseContext, ProportionalityConceptualContext } from "../../src/core/assessment/assessment_generation.js";
import { adaptGeneratedProblemToAssessment, buildProportionalityAssessmentDraft, createProportionalityAssessment, createProportionalityConceptualAssessment, generateProportionalityAssessment } from "../../src/core/assessment/assessment_generation.js";
import { createAssessmentEngine } from "../../src/core/assessment/assessment_engine.js";
import { createAssessmentRuntime } from "../../src/core/assessment/assessment_runtime.js";
import type { AssessmentRuntimeSources } from "../../src/core/assessment/assessment_runtime.js";
import type { AssessmentEngineOptions, AssessmentProblemProvider } from "../../src/core/assessment/assessment_engine.js";
import type { GeneratedProblem } from "../../src/core/problem/problem_types.js";
import type { ProportionalityQuestionModel } from "../../src/core/assessment/proportionality.js";

const kinds: readonly AssessmentQuestionKind[] = [
  "conceptual-mcq",
  "numerical-mcq",
  "word-problem",
  "proportionality",
  "multi-step-mcq",
  "structured-multi-step"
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
const reasoning: AssessmentReasoning = {
  kind: "proportionality",
  model: {
    id: "power-law",
    dependentQuantityId: "power",
    relationId: "power:torque-speed",
    factors: [
      { quantityId: "torque", exponentNumerator: 1, exponentDenominator: 1 },
      { quantityId: "speed", exponentNumerator: 1, exponentDenominator: 1 }
    ],
    changes: [
      { quantityId: "torque", factor: 2 },
      { quantityId: "speed", factor: 0.5 }
    ]
  },
  expectedOutputFactor: 1,
  trend: "unchanged"
};
const presented = adapter.present(question);
const supportedResponseKinds: readonly AssessmentResponseKind[] = ["single-choice", "numeric", "structured"];
// @ts-expect-error Free-form response kinds are intentionally excluded from question contracts.
const unsupportedQuestionKind: AssessmentQuestionKind = "free-response";
// @ts-expect-error Free-form response kinds are intentionally excluded from adapter contracts.
const unsupportedResponseKind: AssessmentResponseKind = "free-response";
// @ts-expect-error Question response specifications must be single-choice, numeric, or structured.
const unsupportedResponseSpec: AssessmentResponseSpec = { kind: "free-response" };
// @ts-expect-error Persisted learner submissions cannot contain free-form text responses.
const unsupportedResponseSubmission: AssessmentResponseSubmission = { kind: "free-response", text: "explain" };
declare const proportionalityDraft: ProportionalityAssessmentDraft;
const generatedProportionality: AssessmentQuestion | null = createProportionalityAssessment(proportionalityDraft, "single-choice");
declare const generatedProblem: GeneratedProblem;
declare const generatedContext: GeneratedProblemAssessmentContext;
const adaptedProblem: AssessmentQuestion | null = adaptGeneratedProblemToAssessment(generatedProblem, generatedContext);
declare const proportionalityModel: ProportionalityQuestionModel;
declare const premiseContext: ProportionalityPremiseContext;
declare const conceptualContext: ProportionalityConceptualContext;
const generatedDraft = buildProportionalityAssessmentDraft(proportionalityModel, premiseContext);
const generatedByMode: AssessmentQuestion | null = generateProportionalityAssessment(proportionalityModel, premiseContext, "single-choice");
const conceptualQuestion: AssessmentQuestion | null = createProportionalityConceptualAssessment(proportionalityModel, conceptualContext);
declare const topicPool: AssessmentRuntimeSources["topics"];
const runtimeSources: AssessmentRuntimeSources = { topics: topicPool };
const runtime = createAssessmentRuntime(runtimeSources);
const runtimeResult = runtime.engine.generate(runtime.knowledge, request);
const engineOptions: AssessmentEngineOptions = {};
const assessmentEngine = createAssessmentEngine(engineOptions);
const engineResult = assessmentEngine.generate(knowledge, request);
const problemProvider: AssessmentProblemProvider = { generate: () => null };
void [kinds, choice, numeric, generated, questionKind, presented, supportedResponseKinds, unsupportedQuestionKind, unsupportedResponseKind, unsupportedResponseSpec, unsupportedResponseSubmission, reasoning, generatedProportionality, adaptedProblem, generatedDraft, generatedByMode, conceptualQuestion, engineResult, problemProvider, runtimeResult];
