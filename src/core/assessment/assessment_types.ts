import type {
  EngineeringKnowledgeTheory,
  KnowledgeProvenance,
  KnowledgeConstraint
} from "@core/knowledge/engineering_theory.js";
import type { ProportionalityQuestionModel, ProportionalityTrend } from "@core/assessment/proportionality.js";
import type { SelectedProblemResult } from "@core/problem/problem_selection.js";

/**
 * Shared assessment vocabulary. A generated problem and an MCQ are delivery
 * strategies over the same knowledge-backed question, not separate content
 * models. Assessment evidence remains independent from delivery mechanics.
 */
export type AssessmentQuestionKind =
  | "conceptual-mcq"
  | "scenario-mcq"
  | "numerical-mcq"
  | "word-problem"
  | "proportionality"
  | "multi-step-mcq"
  | "structured-multi-step";

export type AssessmentResponseKind =
  | "single-choice"
  | "numeric"
  | "structured";

export type AssessmentDifficulty = "foundational" | "intermediate" | "advanced";

export interface KnowledgeAnchor {
  readonly modelId: string;
  readonly quantityIds: readonly string[];
  readonly relationIds: readonly string[];
  readonly constraintIds: readonly string[];
  readonly conceptIds: readonly string[];
  readonly provenance: readonly KnowledgeProvenance[];
}

export interface AssessmentPremiseFact {
  readonly id: string;
  readonly role: "context" | "given" | "condition" | "target";
  readonly text: string;
  readonly quantityId?: string;
  readonly value?: number;
  readonly unit?: string;
  readonly provenance: readonly KnowledgeProvenance[];
}

export interface AssessmentPremise {
  readonly id: string;
  readonly version: 1;
  readonly facts: readonly AssessmentPremiseFact[];
  readonly assumptions: readonly string[];
  readonly constraints: readonly KnowledgeConstraint[];
  readonly sourceModelIds: readonly string[];
  readonly seed: string;
}

export interface AssessmentPrompt {
  readonly stem: string;
  readonly context: readonly string[];
  readonly instructions: readonly string[];
  readonly targetQuantityIds: readonly string[];
}

export interface AssessmentDistractor {
  readonly id: string;
  readonly text: string;
  readonly misconceptionId: string;
  readonly diagnostic: string;
  readonly derivation: string;
}

export interface SingleChoiceResponseSpec {
  readonly kind: "single-choice";
  readonly choices: readonly {
    readonly id: string;
    readonly text: string;
    readonly role: "correct" | "distractor";
    readonly distractor?: AssessmentDistractor;
  }[];
  readonly correctChoiceId: string;
}

export interface NumericResponseSpec {
  readonly kind: "numeric";
  readonly targetQuantityId: string;
  readonly expectedValue: number;
  readonly unit: string;
  readonly absoluteTolerance: number;
  readonly relativeTolerance: number;
}

export interface SymbolicResponseSpec {
  readonly kind: "symbolic";
  readonly targetQuantityId: string;
  readonly canonicalExpression: string;
  readonly equivalentForms: readonly string[];
}

export interface SelectionOption {
  readonly id: string;
  readonly label: string;
  readonly evidenceId: string;
  readonly provenance: readonly KnowledgeProvenance[];
}
export interface SelectionResponseSpec {
  readonly kind: "selection";
  readonly purpose: "governing-equation" | "assumption" | "constraint";
  readonly options: readonly SelectionOption[];
  readonly correctOptionId: string;
}
export interface StructuredResponseSpec {
  readonly kind: "structured";
  readonly fields: readonly {
    readonly id: string;
    readonly label: string;
    readonly response: NumericResponseSpec | SymbolicResponseSpec | SelectionResponseSpec;
  }[];
}

export type AssessmentResponseSpec =
  | SingleChoiceResponseSpec
  | NumericResponseSpec
  | StructuredResponseSpec;

export interface AssessmentSolutionStep {
  readonly id: string;
  readonly relationId: string;
  readonly targetQuantityId: string;
  readonly inputQuantityIds: readonly string[];
  readonly explanation: string;
  readonly dependsOn: readonly string[];
}

export interface AssessmentSolution {
  readonly steps: readonly AssessmentSolutionStep[];
  readonly finalQuantityIds: readonly string[];
  readonly oracleId: string | null;
  readonly independentlyValidated: boolean;
}

export interface AssessmentGenerationTrace {
  readonly generatorVersion: string;
  readonly seed: string;
  readonly candidateModelIds: readonly string[];
  readonly selectedModelIds: readonly string[];
  readonly selectedRelationIds: readonly string[];
  readonly discoveryVersion: number;
  readonly compositionId: string | null;
  readonly rejectedCandidates: readonly {
    readonly candidateId: string;
    readonly reason: string;
  }[];
}

export interface RelationChainReasoning {
  readonly kind: "relation-chain";
  readonly relationIds: readonly string[];
}

export interface ProportionalityReasoning {
  readonly kind: "proportionality";
  readonly model: ProportionalityQuestionModel;
  readonly expectedOutputFactor: number;
  readonly trend: ProportionalityTrend;
}

export interface ConceptualReasoning {
  readonly kind: "conceptual";
  readonly conceptIds: readonly string[];
  readonly evidenceRelationIds: readonly string[];
  readonly misconceptionModelIds: readonly string[];
}

export interface ScenarioReasoning {
  readonly kind: "scenario";
  readonly scenarioId: string;
  readonly sourceModelIds: readonly string[];
  readonly compositionId: string | null;
  readonly assumptionIds: readonly string[];
}

export type AssessmentReasoning =
  | RelationChainReasoning
  | ProportionalityReasoning
  | ConceptualReasoning
  | ScenarioReasoning;

export interface AssessmentQuestionBase {
  readonly id: string;
  readonly version: 1;
  readonly kind: AssessmentQuestionKind;
  readonly difficulty: AssessmentDifficulty;
  readonly response: AssessmentResponseSpec;
  readonly prompt: AssessmentPrompt;
  readonly premise: AssessmentPremise;
  readonly solution: AssessmentSolution;
  readonly reasoning: AssessmentReasoning;
  readonly knowledge: KnowledgeAnchor;
  readonly explanation?: string;
}

export interface GeneratedAssessmentQuestion extends AssessmentQuestionBase {
  readonly origin: { readonly kind: "generated" };
  readonly generation: AssessmentGenerationTrace;
}

export interface AuthoredAssessmentQuestionOrigin {
  readonly kind: "authored";
  readonly sourceId: string;
  readonly collectionId: string;
  readonly collectionTitle: string;
  readonly subject: string;
  readonly sectionId: string;
  readonly sectionTitle: string;
  readonly sourceQuestionId: string;
  readonly sourcePage: readonly (string | number)[];
  readonly provenance: readonly KnowledgeProvenance[];
  readonly validationStatus: "candidate" | "verified";
}

export interface AuthoredAssessmentQuestion extends AssessmentQuestionBase {
  readonly kind: "conceptual-mcq" | "scenario-mcq" | "numerical-mcq" | "multi-step-mcq";
  readonly response: SingleChoiceResponseSpec;
  readonly origin: AuthoredAssessmentQuestionOrigin;
}

export type AssessmentQuestion = GeneratedAssessmentQuestion | AuthoredAssessmentQuestion;

export interface AssessmentGenerationRequest {
  readonly count: number;
  readonly kinds: readonly AssessmentQuestionKind[];
  readonly difficulty?: readonly AssessmentDifficulty[];
  readonly modelIds?: readonly string[];
  readonly targetQuantityIds?: readonly string[];
  readonly seed: string;
  readonly maxCompositionDepth: number;
  readonly maxCandidateEvaluations: number;
}

export interface AssessmentGeneratedProblemArtifact {
  readonly questionId: string;
  readonly question: GeneratedAssessmentQuestion;
  readonly topic: SelectedProblemResult["topic"];
  readonly problem: SelectedProblemResult["problem"] & { readonly assessmentQuestion: GeneratedAssessmentQuestion };
  readonly generationMode: SelectedProblemResult["generationMode"];
}

export interface AssessmentGenerationResult {
  readonly status: "complete" | "partial" | "unavailable";
  readonly questions: readonly GeneratedAssessmentQuestion[];
  readonly artifacts: readonly AssessmentGeneratedProblemArtifact[];
  readonly diagnostics: readonly {
    readonly code: string;
    readonly message: string;
    readonly candidateId?: string;
  }[];
  readonly knowledgeVersion: EngineeringKnowledgeTheory["version"];
}

export interface AssessmentEngine {
  generate(
    knowledge: EngineeringKnowledgeTheory,
    request: AssessmentGenerationRequest
  ): AssessmentGenerationResult;
}

/** Presentation adapters are deliberately separate from canonical question truth. */
export interface AssessmentResponseAdapter<TView> {
  readonly kind: AssessmentResponseKind;
  present(question: AssessmentQuestion): TView;
}
