import { createProportionalityResponseSpec, evaluateProportionality } from "@core/assessment/proportionality.js";
import { convertUnitValue } from "@cas/units/index.js";
import type {
  AssessmentDifficulty,
  AssessmentGenerationTrace,
  AssessmentPremise,
  AssessmentPrompt,
  AssessmentQuestion,
  GeneratedAssessmentQuestion,
  AssessmentSolution,
  AssessmentSolutionStep,
  AssessmentPremiseFact,
  KnowledgeAnchor,
  NumericResponseSpec,
  SingleChoiceResponseSpec,
  StructuredResponseSpec
} from "@core/assessment/assessment_types.js";
import type { ProportionalityQuestionModel } from "@core/assessment/proportionality.js";
import type { KnowledgeProvenance, KnowledgeConstraint } from "@core/knowledge/engineering_theory.js";
import type { GeneratedProblem, ProblemStep } from "@core/problem/problem_types.js";

export type ProportionalityResponseMode = "single-choice" | "numeric";

export interface ProportionalityAssessmentDraft {
  readonly id: string;
  readonly difficulty: AssessmentDifficulty;
  readonly prompt: AssessmentPrompt;
  readonly premise: AssessmentPremise;
  readonly solution: AssessmentSolution;
  readonly knowledge: KnowledgeAnchor;
  readonly generation: AssessmentGenerationTrace;
  readonly model: ProportionalityQuestionModel;
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Constructs a shared GeneratedAssessmentQuestion from a discovered, independently
 * validated proportionality relation. The same truth model supports MCQ and
 * numeric response modes; it never fabricates missing MCQ distractors.
 */
export function createProportionalityAssessment(
  draft: ProportionalityAssessmentDraft,
  responseMode: ProportionalityResponseMode
): GeneratedAssessmentQuestion | null {
  if (!draft || !nonEmpty(draft.id) || !nonEmpty(draft.prompt.stem) ||
      !nonEmpty(draft.solution.oracleId) || draft.solution.independentlyValidated !== true ||
      draft.premise.seed !== draft.generation.seed || draft.premise.facts.length === 0 ||
      draft.premise.sourceModelIds.length === 0 || draft.knowledge.provenance.length === 0 ||
      draft.premise.facts.some(fact => fact.provenance.length === 0) ||
      draft.solution.steps.length === 0) {
    return null;
  }

  const model = draft.model;
  const evaluation = evaluateProportionality(model);
  if (!evaluation.valid) return null;

  const quantityIds = new Set(draft.knowledge.quantityIds);
  if (!draft.knowledge.relationIds.includes(model.relationId) ||
      !draft.generation.selectedRelationIds.includes(model.relationId) ||
      !draft.knowledge.modelId ||
      !draft.generation.candidateModelIds.includes(draft.knowledge.modelId) ||
      !draft.generation.selectedModelIds.includes(draft.knowledge.modelId) ||
      !draft.premise.sourceModelIds.includes(draft.knowledge.modelId) ||
      draft.premise.sourceModelIds.some(id => !draft.generation.selectedModelIds.includes(id)) ||
      draft.generation.selectedModelIds.some(id => !draft.generation.candidateModelIds.includes(id)) ||
      !draft.prompt.targetQuantityIds.includes(model.dependentQuantityId) ||
      !draft.solution.finalQuantityIds.includes(model.dependentQuantityId) ||
      !draft.solution.steps.some(step =>
        step.relationId === model.relationId && step.targetQuantityId === model.dependentQuantityId
      ) ||
      !quantityIds.has(model.dependentQuantityId) ||
      model.factors.some(factor => !quantityIds.has(factor.quantityId)) ||
      model.changes.some(change => !quantityIds.has(change.quantityId))) {
    return null;
  }

  let response: AssessmentQuestion["response"];
  if (responseMode === "single-choice") {
    const choiceResponse = createProportionalityResponseSpec(evaluation);
    if (!choiceResponse) return null;
    response = choiceResponse;
  } else if (responseMode === "numeric") {
    const numericResponse: NumericResponseSpec = Object.freeze({
      kind: "numeric",
      targetQuantityId: model.dependentQuantityId,
      expectedValue: evaluation.outputFactor,
      unit: "ratio",
      absoluteTolerance: 1e-10,
      relativeTolerance: 1e-10
    });
    response = numericResponse;
  } else {
    return null;
  }

  return Object.freeze({
    id: draft.id,
    version: 1,
    kind: "proportionality",
    difficulty: draft.difficulty,
    response,
    prompt: draft.prompt,
    premise: draft.premise,
    solution: draft.solution,
    reasoning: Object.freeze({
      kind: "proportionality",
      model,
      expectedOutputFactor: evaluation.outputFactor,
      trend: evaluation.trend
    }),
    knowledge: draft.knowledge,
    origin: Object.freeze({ kind: "generated" as const }),
    generation: draft.generation
  });
}

export interface GeneratedProblemAssessmentContext {
  readonly difficulty: AssessmentDifficulty;
  readonly knowledge: KnowledgeAnchor;
  readonly generation: AssessmentGenerationTrace;
  readonly oracleId: string;
  /** Result from an independent physical/equation oracle, not the generator's own system state. */
  readonly oracleExpectedValue: number;
  readonly oracleStepValues: Readonly<Record<string, number>>;
  readonly assumptions?: readonly string[];
  readonly constraints?: readonly KnowledgeConstraint[];
  readonly absoluteTolerance?: number;
  readonly relativeTolerance?: number;
}

function explanationForStep(step: ProblemStep): string {
  return [step.principle, step.application, step.formula, step.rhsExpr, step.equationTex]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ");
}

/**
 * Adapts the existing physically validated numerical problem output into the
 * shared question model. The system factory is checked against the solver's
 * final step before numerical ground truth is accepted.
 */

export type GeneratedProblemAssessmentResult =
  | { readonly status: "accepted"; readonly question: GeneratedAssessmentQuestion }
  | { readonly status: "rejected"; readonly reason: string };

/**
 * Converts a physically validated generated problem into the shared question
 * model and reports the first contract invariant that prevents adaptation.
 * Oracle truth is never inferred from the generated system values.
 */
export function createGeneratedProblemAssessment(
  problem: GeneratedProblem,
  context: GeneratedProblemAssessmentContext
): GeneratedProblemAssessmentResult {
  const reject = (reason: string): GeneratedProblemAssessmentResult => ({
    status: "rejected",
    reason
  });

  if (!problem) return reject("generated problem is missing");
  if (!context) return reject("assessment context is missing");
  if (!nonEmpty(problem.topicId)) return reject("generated problem topic ID is missing");
  if (!nonEmpty(problem.statement)) return reject("generated problem statement is missing");
  if (!nonEmpty(context.oracleId)) return reject("independent oracle ID is missing");
  if (!Number.isFinite(context.oracleExpectedValue)) return reject("independent oracle expected value is not finite");
  if (!nonEmpty(context.generation.seed)) return reject("assessment generation seed is missing");
  if (problem.givens.length === 0) return reject("generated problem has no given quantities");
  if (problem.solution.length === 0) return reject("generated problem has no solution steps");
  if (context.knowledge.modelId !== problem.topicId) return reject("knowledge anchor model does not match the generated problem topic");
  if (context.knowledge.provenance.length === 0) return reject("knowledge anchor has no provenance");
  if (context.generation.compositionId !== problem.topicId &&
      !context.generation.selectedModelIds.includes(problem.topicId)) {
    return reject("generated problem topic is not among the selected source models");
  }
  if (context.generation.selectedModelIds.some(id => !context.generation.candidateModelIds.includes(id))) {
    return reject("selected source models are not present in the candidate model set");
  }

  const goalVar = problem.goalVar ?? problem.targets?.[0];
  if (!nonEmpty(goalVar)) return reject("generated problem has no goalVar or target quantity");
  const truth = problem.system[goalVar];
  if (typeof truth !== "number" || !Number.isFinite(truth)) {
    return reject("generated problem goal quantity has no finite system value: " + goalVar);
  }
  const unit = problem.varsDb[goalVar]?.unit ?? problem.system._u?.[goalVar];
  if (!nonEmpty(unit)) return reject("generated problem goal quantity has no declared unit: " + goalVar);

  const quantityIds = new Set(context.knowledge.quantityIds);
  if (!quantityIds.has(goalVar)) return reject("goal quantity is absent from the knowledge anchor: " + goalVar);
  if (context.knowledge.relationIds.length === 0) return reject("knowledge anchor has no source relations");

  const sourceStepIndices = problem.solution.map((step, index) =>
    typeof step.stepIdx === "number" ? step.stepIdx : index
  );
  const stepIdsBySourceIndex = new Map<number, string>();
  const seenStepIds = new Set<string>();
  for (const [index, step] of problem.solution.entries()) {
    const sourceStepIndex = sourceStepIndices[index] ?? index;
    if (!Number.isSafeInteger(sourceStepIndex) || sourceStepIndex < 0) {
      return reject("solution step " + (index + 1) + " has an invalid source step index");
    }
    if (index > 0 && sourceStepIndex <= (sourceStepIndices[index - 1] ?? -1)) {
      return reject("solution source step indices are not in strictly increasing solver order");
    }
    const stepId = nonEmpty(step.id) ? step.id : problem.topicId + ":step:" + (sourceStepIndex + 1);
    if (seenStepIds.has(stepId)) return reject("solution steps do not have unique stable IDs: " + stepId);
    seenStepIds.add(stepId);
    stepIdsBySourceIndex.set(sourceStepIndex, stepId);
  }

  const solutionSteps: AssessmentSolutionStep[] = [];
  for (const [index, step] of problem.solution.entries()) {
    const sourceStepIndex = sourceStepIndices[index] ?? index;
    const relationId = step.eqId ?? step.masteryId;
    const targetQuantityId = step.targetVar;
    const inputQuantityIds = step.inputVars ?? step.nodes?.filter(id => id !== targetQuantityId) ?? [];
    const dependsOnIndices = step.parentIndices ?? [];
    const dependsOn: string[] = [];
    for (const parentIndex of dependsOnIndices) {
      if (!Number.isSafeInteger(parentIndex) || parentIndex < 0 || parentIndex >= sourceStepIndex) {
        return reject("solution step " + (index + 1) + " has a dependency that is not an earlier source step");
      }
      const parentStepId = stepIdsBySourceIndex.get(parentIndex);
      if (!parentStepId) {
        return reject("solution step " + (index + 1) + " depends on source step " + parentIndex +
          " that is absent from the filtered solution projection");
      }
      dependsOn.push(parentStepId);
    }
    const explanation = explanationForStep(step);
    if (!nonEmpty(relationId)) return reject("solution step " + (index + 1) + " has no source relation ID");
    if (!nonEmpty(targetQuantityId)) return reject("solution step " + (index + 1) + " has no target quantity ID");
    if (!explanation) return reject("solution step " + (index + 1) + " has no explainable derivation");
    if (!context.knowledge.relationIds.includes(relationId)) {
      return reject("solution step " + (index + 1) + " relation is absent from the knowledge anchor: " + relationId);
    }
    if (!context.generation.selectedRelationIds.includes(relationId)) {
      return reject("solution step " + (index + 1) + " relation is not selected by the generation trace: " + relationId);
    }
    if (!quantityIds.has(targetQuantityId)) {
      return reject("solution step " + (index + 1) + " target is absent from the knowledge anchor: " + targetQuantityId);
    }
    const unknownInput = inputQuantityIds.find(id => !quantityIds.has(id));
    if (unknownInput) return reject("solution step " + (index + 1) + " input is absent from the knowledge anchor: " + unknownInput);
    solutionSteps.push(Object.freeze({
      id: stepIdsBySourceIndex.get(sourceStepIndex) ?? problem.topicId + ":step:" + (sourceStepIndex + 1),
      relationId,
      targetQuantityId,
      inputQuantityIds: Object.freeze([...inputQuantityIds]),
      explanation,
      dependsOn: Object.freeze(dependsOn)
    }));
  }

  const finalStep = [...problem.solution].reverse().find(step => step.targetVar === goalVar);
  if (!finalStep) return reject("solution has no final step for the goal quantity: " + goalVar);
  if (typeof finalStep.expectedVal !== "number" || !Number.isFinite(finalStep.expectedVal)) {
    return reject("final solution step has no finite expected value");
  }
  const absoluteTolerance = context.absoluteTolerance ?? 1e-9;
  const relativeTolerance = context.relativeTolerance ?? 1e-9;
  if (!Number.isFinite(absoluteTolerance) || absoluteTolerance < 0) {
    return reject("absolute oracle tolerance is invalid");
  }
  if (!Number.isFinite(relativeTolerance) || relativeTolerance < 0) {
    return reject("relative oracle tolerance is invalid");
  }
  const allowedDifference = absoluteTolerance + relativeTolerance * Math.abs(context.oracleExpectedValue);
  if (Math.abs(finalStep.expectedVal - context.oracleExpectedValue) > allowedDifference) {
    return reject("final solver value disagrees with the independent oracle");
  }
  if (Math.abs(truth - context.oracleExpectedValue) > allowedDifference) {
    return reject("generated system goal value disagrees with the independent oracle");
  }

  const premiseFacts: AssessmentPremiseFact[] = [];
  for (const given of problem.givens) {
    const value = problem.system[given];
    const givenUnit = problem.varsDb[given]?.unit ?? problem.system._u?.[given];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return reject("given quantity has no finite generated system value: " + given);
    }
    if (!nonEmpty(givenUnit)) return reject("given quantity has no declared unit: " + given);
    if (!quantityIds.has(given)) return reject("given quantity is absent from the knowledge anchor: " + given);
    const provenance: KnowledgeProvenance[] = [{
      modelId: problem.topicId,
      sourceEntityId: problem.topicId,
      sourceField: "system." + given,
      evidenceKind: "derived"
    }, ...context.knowledge.provenance];
    premiseFacts.push(Object.freeze({
      id: "given:" + given,
      role: "given",
      text: given + " = " + value + " " + givenUnit,
      quantityId: given,
      value,
      unit: givenUnit,
      provenance: Object.freeze(provenance)
    }));
  }

  const response: NumericResponseSpec = Object.freeze({
    kind: "numeric",
    targetQuantityId: goalVar,
    expectedValue: context.oracleExpectedValue,
    unit,
    absoluteTolerance,
    relativeTolerance
  });
  const relationIds = [...new Set(solutionSteps.map(step => step.relationId))];
  const problemTitle = problem.title;
  const question: GeneratedAssessmentQuestion = Object.freeze({
    id: "assessment:" + problem.topicId + ":" + context.generation.seed + ":" + goalVar,
    version: 1,
    kind: "word-problem",
    difficulty: context.difficulty,
    response,
    prompt: Object.freeze({
      stem: problem.statement,
      context: Object.freeze(nonEmpty(problemTitle) ? [problemTitle] : []),
      instructions: Object.freeze(["Determine " + goalVar + " and show the governing derivation."]),
      targetQuantityIds: Object.freeze([goalVar])
    }),
    premise: Object.freeze({
      id: "premise:" + problem.topicId + ":" + context.generation.seed,
      version: 1,
      facts: Object.freeze(premiseFacts),
      assumptions: Object.freeze([...(context.assumptions ?? [])]),
      constraints: Object.freeze([...(context.constraints ?? [])]),
      sourceModelIds: Object.freeze([...context.generation.selectedModelIds]),
      seed: context.generation.seed
    }),
    solution: Object.freeze({
      steps: Object.freeze(solutionSteps),
      finalQuantityIds: Object.freeze([goalVar]),
      oracleId: context.oracleId,
      independentlyValidated: true
    }),
    reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze(relationIds) }),
    knowledge: context.knowledge,
    origin: Object.freeze({ kind: "generated" as const }),
    generation: context.generation
  });
  return { status: "accepted", question };
}

export function adaptGeneratedProblemToAssessment(
  problem: GeneratedProblem,
  context: GeneratedProblemAssessmentContext
): GeneratedAssessmentQuestion | null {
  const result = createGeneratedProblemAssessment(problem, context);
  return result.status === "accepted" ? result.question : null;
}


/**
 * Produces field-level numeric assessment only from the independent equation replay.
 * Each intermediate/final value has its own unit-aware expected-value oracle.
 */
export function createStructuredMultiStepAssessment(
  question: GeneratedAssessmentQuestion,
  problem: GeneratedProblem,
  oracleStepValues: Readonly<Record<string, number>>
): GeneratedAssessmentQuestion | null {
  if (!question || question.kind !== "word-problem" || question.response.kind !== "numeric" ||
      !problem || problem.solution.length < 2 || !oracleStepValues) return null;
  const fields: StructuredResponseSpec["fields"][number][] = [];
  const seen = new Set<string>();
  for (const step of question.solution.steps) {
    const quantityId = step.targetQuantityId;
    if (seen.has(quantityId)) continue;
    const rawExpectedValue = oracleStepValues[quantityId];
    const metadata = problem.varsDb[quantityId];
    const unit = metadata?.unit ?? problem.system._u?.[quantityId];
    const sourceUnit = problem.system._u?.[quantityId] ?? unit;
    if (typeof rawExpectedValue !== "number" || !Number.isFinite(rawExpectedValue) ||
        !nonEmpty(unit) || !nonEmpty(sourceUnit)) return null;
    // Independent replay returns values in sampled system units; response contracts use canonical schema units.
    let expectedValue = rawExpectedValue;
    if (sourceUnit !== unit) {
      try {
        expectedValue = convertUnitValue(rawExpectedValue, sourceUnit, unit, metadata?.dimension ?? null);
      } catch {
        return null;
      }
    }
    if (!Number.isFinite(expectedValue)) return null;
    const label = nonEmpty(metadata?.name) ? metadata.name :
      nonEmpty(metadata?.symbol) ? metadata.symbol : quantityId;
    fields.push(Object.freeze({
      id: "step:" + step.id,
      label: label + " (" + unit + ")",
      response: Object.freeze({ kind: "numeric" as const, targetQuantityId: quantityId,
        expectedValue, unit, absoluteTolerance: 1e-8, relativeTolerance: 1e-8 })
    }));
    seen.add(quantityId);
  }
  const correctRelationId = question.solution.steps[0]?.relationId;
  const anchoredRelations = new Set(question.knowledge.relationIds);
  const relationOptions = [...problem.equations, ...(problem.solverRelations ?? [])]
    .filter((equation, index, all) => anchoredRelations.has(equation.id) &&
      all.findIndex(candidate => candidate.id === equation.id) === index &&
      nonEmpty(equation.baseFormula ?? equation.canonicalTex))
    .sort((left, right) => left.id.localeCompare(right.id));
  const correctRelation = relationOptions.find(equation => equation.id === correctRelationId);
  if (correctRelation && relationOptions.length >= 2 && question.knowledge.provenance.length > 0) {
    const options = [correctRelation, ...relationOptions.filter(equation => equation.id !== correctRelation.id).slice(0, 3)]
      .map(equation => Object.freeze({
        id: equation.id,
        label: (nonEmpty(equation.name) ? equation.name : equation.id) + " — " +
          (equation.canonicalTex ?? equation.baseFormula ?? ""),
        evidenceId: equation.id,
        provenance: Object.freeze([...question.knowledge.provenance])
      }));
    if (options.length >= 2) fields.push(Object.freeze({
      id: "decision:governing-equation",
      label: "Select the governing equation",
      response: Object.freeze({ kind: "selection" as const, purpose: "governing-equation" as const,
        options: Object.freeze(options), correctOptionId: correctRelation.id })
    }));
  }
  const targetQuantityIds = fields.flatMap(field =>
    field.response.kind === "numeric" ? [field.response.targetQuantityId] : []);
  if (fields.filter(field => field.response.kind === "numeric").length < 2 ||
      !targetQuantityIds.includes(question.response.targetQuantityId)) return null;
  const response: StructuredResponseSpec = Object.freeze({ kind: "structured", fields: Object.freeze(fields) });
  return Object.freeze({
    ...question,
    id: question.id + ":structured-multi-step",
    kind: "structured-multi-step",
    response,
    prompt: Object.freeze({
      ...question.prompt,
      stem: question.prompt.stem + " Enter each intermediate and final quantity in the fields below.",
      instructions: Object.freeze([
        "Select the governing equation when the available evidence supports a bounded choice.",
        "Complete every derivation step in order.",
        "Enter each intermediate and final quantity using the unit shown."
      ]),
      targetQuantityIds: Object.freeze(targetQuantityIds)
    })
  });
}

export interface ProportionalityPremiseContext {
  readonly difficulty: AssessmentDifficulty;
  readonly knowledge: KnowledgeAnchor;
  readonly generation: AssessmentGenerationTrace;
  readonly oracleId: string;
  readonly oracleExpectedOutputFactor: number;
  readonly quantityLabels: Readonly<Record<string, string>>;
  readonly assumptions?: readonly string[];
  readonly constraints?: readonly KnowledgeConstraint[];
  readonly tolerance?: number;
}

function describeInputFactor(label: string, factor: number): string {
  const formatted = Number(factor.toPrecision(6)).toString();
  if (factor > 1) return `${label} increases to ${formatted}× its original value`;
  if (factor < 1) return `${label} decreases to ${formatted}× its original value`;
  return `${label} remains unchanged`;
}

/** Builds a deterministic, provenance-backed premise from a discovered law and input changes. */
export function buildProportionalityAssessmentDraft(
  model: ProportionalityQuestionModel,
  context: ProportionalityPremiseContext
): ProportionalityAssessmentDraft | null {
  if (!model || !context) return null;
  const tolerance = context.tolerance ?? 1e-9;
  if (!nonEmpty(context.oracleId) || !nonEmpty(context.generation.seed) ||
      !Number.isFinite(tolerance) || tolerance < 0 ||
      !Number.isFinite(context.oracleExpectedOutputFactor) ||
      !context.knowledge.provenance.length || !context.knowledge.modelId ||
      !context.knowledge.relationIds.includes(model.relationId) ||
      !context.generation.selectedRelationIds.includes(model.relationId) ||
      !context.generation.selectedModelIds.includes(context.knowledge.modelId) ||
      context.generation.selectedModelIds.length === 0 ||
      context.generation.selectedModelIds.some(id => !context.generation.candidateModelIds.includes(id))) {
    return null;
  }

  const evaluation = evaluateProportionality(model, tolerance);
  if (!evaluation.valid ||
      Math.abs(evaluation.outputFactor - context.oracleExpectedOutputFactor) >
        tolerance * Math.max(1, Math.abs(context.oracleExpectedOutputFactor))) {
    return null;
  }

  const quantityIds = new Set(context.knowledge.quantityIds);
  if (!quantityIds.has(model.dependentQuantityId) ||
      model.factors.some(factor => !quantityIds.has(factor.quantityId)) ||
      model.changes.some(change => !quantityIds.has(change.quantityId))) {
    return null;
  }

  const dependentLabel = context.quantityLabels[model.dependentQuantityId];
  if (!nonEmpty(dependentLabel)) return null;
  const changedInputs = model.changes.filter(change => Math.abs(change.factor - 1) > tolerance);
  if (changedInputs.length === 0) return null;
  const descriptions = changedInputs.map(change => {
    const label = context.quantityLabels[change.quantityId];
    return nonEmpty(label) ? describeInputFactor(label, change.factor) : null;
  });
  if (descriptions.some(description => description === null)) return null;

  const facts: AssessmentPremiseFact[] = changedInputs.map((change, index) => Object.freeze({
    id: `condition:${change.quantityId}`,
    role: "condition" as const,
    text: descriptions[index] ?? "",
    quantityId: change.quantityId,
    value: change.factor,
    unit: "ratio",
    provenance: Object.freeze([...context.knowledge.provenance])
  }));
  const solutionSteps: AssessmentSolutionStep[] = [];
  for (const change of changedInputs) {
    const factor = model.factors.find(item => item.quantityId === change.quantityId);
    if (!factor) return null;
    solutionSteps.push(Object.freeze({
      id: `step:${model.relationId}:${change.quantityId}`,
      relationId: model.relationId,
      targetQuantityId: model.dependentQuantityId,
      inputQuantityIds: Object.freeze([change.quantityId]),
      explanation: `Apply exponent ${factor.exponentNumerator}/${factor.exponentDenominator} to the ${change.quantityId} change factor ${change.factor}.`,
      dependsOn: Object.freeze([])
    }));
  }

  const seed = context.generation.seed;
  const allAssumptions = [
    "All unlisted independent quantities are held constant.",
    ...(context.assumptions ?? [])
  ];
  const uniqueAssumptions = [...new Set(allAssumptions)];
  const stem = `How does ${dependentLabel} change if ${descriptions.join(" and ")}? Assume all other independent quantities remain constant.`;

  return Object.freeze({
    id: `assessment:proportionality:${model.relationId}:${seed}`,
    difficulty: context.difficulty,
    model,
    prompt: Object.freeze({
      stem,
      context: Object.freeze([]),
      instructions: Object.freeze(["Apply the governing relation to determine the dependent-quantity change."]),
      targetQuantityIds: Object.freeze([model.dependentQuantityId])
    }),
    premise: Object.freeze({
      id: `premise:proportionality:${model.relationId}:${seed}`,
      version: 1,
      facts: Object.freeze(facts),
      assumptions: Object.freeze(uniqueAssumptions),
      constraints: Object.freeze([...(context.constraints ?? [])]),
      sourceModelIds: Object.freeze([...context.generation.selectedModelIds]),
      seed
    }),
    solution: Object.freeze({
      steps: Object.freeze(solutionSteps),
      finalQuantityIds: Object.freeze([model.dependentQuantityId]),
      oracleId: context.oracleId,
      independentlyValidated: true
    }),
    knowledge: context.knowledge,
    origin: Object.freeze({ kind: "generated" as const }),
    generation: context.generation
  });
}

/** Generates a complete proportionality question from a discovered law and validated oracle result. */
export function generateProportionalityAssessment(
  model: ProportionalityQuestionModel,
  context: ProportionalityPremiseContext,
  responseMode: ProportionalityResponseMode
): GeneratedAssessmentQuestion | null {
  const draft = buildProportionalityAssessmentDraft(model, context);
  return draft ? createProportionalityAssessment(draft, responseMode) : null;
}


export interface ProportionalityConceptualContext {
  readonly difficulty: AssessmentDifficulty;
  readonly knowledge: KnowledgeAnchor;
  readonly generation: AssessmentGenerationTrace;
  readonly oracleId: string;
  readonly relationValidated: boolean;
  readonly independentQuantityId: string;
  readonly quantityLabels: Readonly<Record<string, string>>;
  readonly assumptions?: readonly string[];
  readonly constraints?: readonly KnowledgeConstraint[];
}

export interface ProportionalityScenarioContext extends ProportionalityConceptualContext {
  readonly scenarioTitle: string;
  readonly scenarioChangeFactor: number;
  readonly oracleExpectedOutputFactor: number;
  readonly assumptionIds: readonly string[];
}

/**
 * Builds a concrete engineering scenario MCQ from a discovered law. The
 * proportionality evaluator supplies misconception candidates, while the
 * independently computed monomial oracle must agree before the question ships.
 */
export function createProportionalityScenarioAssessment(
  model: ProportionalityQuestionModel,
  context: ProportionalityScenarioContext
): GeneratedAssessmentQuestion | null {
  if (!context || !nonEmpty(context.scenarioTitle) ||
      !Number.isFinite(context.scenarioChangeFactor) || context.scenarioChangeFactor <= 0 ||
      !Number.isFinite(context.oracleExpectedOutputFactor) || context.oracleExpectedOutputFactor <= 0 ||
      !Array.isArray(context.assumptionIds) ||
      !context.relationValidated || !nonEmpty(context.oracleId) ||
      !context.generation.seed || !context.knowledge.provenance.length ||
      !context.knowledge.relationIds.includes(model.relationId) ||
      !context.generation.selectedRelationIds.includes(model.relationId)) return null;

  const factor = model.factors.find(item => item.quantityId === context.independentQuantityId);
  const dependentLabel = context.quantityLabels[model.dependentQuantityId];
  const independentLabel = context.quantityLabels[context.independentQuantityId];
  if (!factor || !dependentLabel || !independentLabel ||
      !context.knowledge.quantityIds.includes(model.dependentQuantityId) ||
      !context.knowledge.quantityIds.includes(context.independentQuantityId)) return null;

  const changes = Object.freeze([Object.freeze({
    quantityId: context.independentQuantityId,
    factor: context.scenarioChangeFactor
  })]);
  const scenarioModel: ProportionalityQuestionModel = Object.freeze({ ...model, changes });
  const evaluation = evaluateProportionality(scenarioModel);
  if (!evaluation.valid ||
      Math.abs(evaluation.outputFactor - context.oracleExpectedOutputFactor) >
        1e-10 * Math.max(1, Math.abs(context.oracleExpectedOutputFactor))) return null;

  const formatFactor = (value: number): string =>
    Number(value.toPrecision(7)).toString() + " times its original value";
  const correctChoiceId = "correct:scenario-output-factor";
  const choices: SingleChoiceResponseSpec["choices"][number][] = [
    Object.freeze({
      id: correctChoiceId,
      text: dependentLabel + " becomes " + formatFactor(context.oracleExpectedOutputFactor) + ".",
      role: "correct"
    })
  ];
  const seen = new Set([choices[0]?.text]);
  for (const distractor of evaluation.distractors) {
    const text = dependentLabel + " becomes " + formatFactor(distractor.outputFactor) + ".";
    if (seen.has(text)) continue;
    seen.add(text);
    choices.push(Object.freeze({
      id: "distractor:" + distractor.id,
      text,
      role: "distractor",
      distractor: Object.freeze({
        id: "distractor:" + distractor.id,
        text,
        misconceptionId: distractor.id,
        diagnostic: distractor.diagnostic,
        derivation: distractor.derivation
      })
    }));
    if (choices.length === 4) break;
  }
  if (choices.length !== 4 || new Set(choices.map(choice => choice.text)).size !== 4) return null;

  const scenarioId = "scenario:" + model.relationId + ":" + context.independentQuantityId + ":" + context.generation.seed;
  const assumptions = [
    "Only " + independentLabel + " changes; all other independent quantities remain constant.",
    ...(context.assumptions ?? [])
  ];
  const relationText = "The " + context.scenarioTitle + " scenario is governed by relation " + model.relationId + ".";
  const changeText = independentLabel + " changes by a factor of " + context.scenarioChangeFactor + ".";
  const step: AssessmentSolutionStep = Object.freeze({
    id: "step:" + scenarioId,
    relationId: model.relationId,
    targetQuantityId: model.dependentQuantityId,
    inputQuantityIds: Object.freeze([context.independentQuantityId]),
    explanation: "Apply the signed exponent " + factor.exponentNumerator + "/" + factor.exponentDenominator +
      " to the input factor " + context.scenarioChangeFactor + "; the independent monomial oracle gives " +
      context.oracleExpectedOutputFactor + ".",
    dependsOn: Object.freeze([])
  });

  return Object.freeze({
    id: "assessment:scenario:" + model.relationId + ":" + context.independentQuantityId + ":" + context.generation.seed,
    version: 1,
    kind: "scenario-mcq",
    difficulty: context.difficulty,
    response: Object.freeze({
      kind: "single-choice",
      choices: Object.freeze(choices),
      correctChoiceId
    }),
    prompt: Object.freeze({
      stem: "In a " + context.scenarioTitle + " system, " + independentLabel + " changes by a factor of " +
        context.scenarioChangeFactor + ". With all other independent quantities held constant, what happens to " +
        dependentLabel + "?",
      context: Object.freeze([relationText, changeText]),
      instructions: Object.freeze(["Choose the resulting factor relative to the original operating condition."]),
      targetQuantityIds: Object.freeze([model.dependentQuantityId])
    }),
    premise: Object.freeze({
      id: "premise:" + scenarioId,
      version: 1,
      facts: Object.freeze([
        Object.freeze({
          id: "scenario:" + scenarioId,
          role: "context" as const,
          text: relationText + " " + changeText,
          quantityId: model.dependentQuantityId,
          provenance: Object.freeze([...context.knowledge.provenance])
        })
      ]),
      assumptions: Object.freeze([...new Set(assumptions)]),
      constraints: Object.freeze([...(context.constraints ?? [])]),
      sourceModelIds: Object.freeze([...context.generation.selectedModelIds]),
      seed: context.generation.seed
    }),
    solution: Object.freeze({
      steps: Object.freeze([step]),
      finalQuantityIds: Object.freeze([model.dependentQuantityId]),
      oracleId: context.oracleId,
      independentlyValidated: true
    }),
    reasoning: Object.freeze({
      kind: "scenario",
      scenarioId,
      sourceModelIds: Object.freeze([...context.generation.selectedModelIds]),
      compositionId: context.generation.compositionId,
      assumptionIds: Object.freeze([...context.assumptionIds])
    }),
    knowledge: context.knowledge,
    origin: Object.freeze({ kind: "generated" as const }),
    generation: context.generation
  });
}

function greatestCommonDivisor(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a || 1;
}

function proportionalityStatement(
  dependentLabel: string,
  independentLabel: string,
  exponentNumerator: number,
  exponentDenominator: number
): string {
  const divisor = greatestCommonDivisor(exponentNumerator, exponentDenominator);
  const magnitudeNumerator = Math.abs(exponentNumerator) / divisor;
  const magnitudeDenominator = exponentDenominator / divisor;
  const direction = exponentNumerator > 0 ? "directly" : "inversely";
  let power = "";
  if (magnitudeNumerator !== magnitudeDenominator) {
    if (magnitudeDenominator === 1 && magnitudeNumerator === 2) power = " squared";
    else if (magnitudeDenominator === 1 && magnitudeNumerator === 3) power = " cubed";
    else power = ` to the ${magnitudeNumerator}/${magnitudeDenominator} power`;
  }
  return `${dependentLabel} is ${direction} proportional to ${independentLabel}${power}`;
}

/** Generates a theoretical MCQ directly from one validated relation exponent. */
export function createProportionalityConceptualAssessment(
  model: ProportionalityQuestionModel,
  context: ProportionalityConceptualContext
): GeneratedAssessmentQuestion | null {
  if (!model || !context || !context.relationValidated || !nonEmpty(context.oracleId) ||
      !nonEmpty(context.generation.seed) || !nonEmpty(context.independentQuantityId) ||
      !context.knowledge.provenance.length || !context.knowledge.modelId ||
      !context.knowledge.relationIds.includes(model.relationId) ||
      !context.generation.selectedRelationIds.includes(model.relationId) ||
      !context.generation.selectedModelIds.includes(context.knowledge.modelId) ||
      context.generation.selectedModelIds.length === 0 ||
      context.generation.selectedModelIds.some(id => !context.generation.candidateModelIds.includes(id))) {
    return null;
  }

  const law = evaluateProportionality({ ...model, changes: [] });
  if (!law.valid) return null;
  const factor = model.factors.find(item => item.quantityId === context.independentQuantityId);
  if (!factor || factor.exponentNumerator === 0) return null;

  const quantityIds = new Set(context.knowledge.quantityIds);
  const dependentLabel = context.quantityLabels[model.dependentQuantityId];
  const independentLabel = context.quantityLabels[context.independentQuantityId];
  if (!quantityIds.has(model.dependentQuantityId) ||
      !quantityIds.has(context.independentQuantityId) ||
      !nonEmpty(dependentLabel) || !nonEmpty(independentLabel)) {
    return null;
  }

  const correctText = proportionalityStatement(
    dependentLabel,
    independentLabel,
    factor.exponentNumerator,
    factor.exponentDenominator
  );
  const unitMagnitude = Math.abs(factor.exponentNumerator) === factor.exponentDenominator;
  const alternateNumerator = unitMagnitude ? Math.abs(factor.exponentNumerator) * 2 : 1;
  const alternateDenominator = unitMagnitude ? factor.exponentDenominator : 1;
  const sign = factor.exponentNumerator > 0 ? 1 : -1;
  const alternateSameDirection = sign * alternateNumerator;
  const alternateReverseDirection = -alternateSameDirection;

  const distractorSpecs = [
    {
      id: "reverse-direction",
      numerator: -factor.exponentNumerator,
      denominator: factor.exponentDenominator,
      diagnostic: "Reverses direct and inverse dependence while preserving the exponent magnitude.",
      derivation: "Negate the relation exponent without changing its magnitude."
    },
    {
      id: unitMagnitude ? "double-exponent" : "ignore-exponent",
      numerator: alternateSameDirection,
      denominator: alternateDenominator,
      diagnostic: unitMagnitude
        ? "Doubles the exponent magnitude."
        : "Drops the exponent magnitude and assumes first-power dependence.",
      derivation: unitMagnitude
        ? "Multiply the exponent magnitude by two while keeping its direction."
        : "Replace the exponent magnitude with one while keeping its direction."
    },
    {
      id: unitMagnitude ? "reverse-and-double-exponent" : "reverse-and-ignore-exponent",
      numerator: alternateReverseDirection,
      denominator: alternateDenominator,
      diagnostic: unitMagnitude
        ? "Reverses the direction and doubles the exponent magnitude."
        : "Reverses the direction and drops the exponent magnitude.",
      derivation: unitMagnitude
        ? "Negate the exponent and multiply its magnitude by two."
        : "Negate the exponent direction and replace its magnitude with one."
    }
  ];

  const correctChoiceId = "correct:relation-influence";
  const choices: SingleChoiceResponseSpec["choices"][number][] = [
    Object.freeze({ id: correctChoiceId, text: correctText, role: "correct" })
  ];
  for (const distractor of distractorSpecs) {
    const text = proportionalityStatement(
      dependentLabel,
      independentLabel,
      distractor.numerator,
      distractor.denominator
    );
    if (choices.some(choice => choice.text === text)) return null;
    choices.push(Object.freeze({
      id: `distractor:${distractor.id}`,
      text,
      role: "distractor",
      distractor: Object.freeze({
        id: `distractor:${distractor.id}`,
        text,
        misconceptionId: distractor.id,
        diagnostic: distractor.diagnostic,
        derivation: distractor.derivation
      })
    }));
  }
  if (choices.length !== 4) return null;

  const assumptions = [
    "All other independent quantities are held constant.",
    ...(context.assumptions ?? [])
  ];
  const uniqueAssumptions = [...new Set(assumptions)];
  const relationText = `The governing relation ${model.relationId} connects ${dependentLabel} and ${independentLabel}.`;
  const solutionStep: AssessmentSolutionStep = Object.freeze({
    id: `step:${model.relationId}:${context.independentQuantityId}`,
    relationId: model.relationId,
    targetQuantityId: model.dependentQuantityId,
    inputQuantityIds: Object.freeze([context.independentQuantityId]),
    explanation: `The exponent of ${independentLabel} is ${factor.exponentNumerator}/${factor.exponentDenominator}; its sign determines direct or inverse proportionality.`,
    dependsOn: Object.freeze([])
  });
  const response: SingleChoiceResponseSpec = Object.freeze({
    kind: "single-choice",
    choices: Object.freeze(choices),
    correctChoiceId
  });

  return Object.freeze({
    id: `assessment:conceptual:${model.relationId}:${context.independentQuantityId}:${context.generation.seed}`,
    version: 1,
    kind: "conceptual-mcq",
    difficulty: context.difficulty,
    response,
    prompt: Object.freeze({
      stem: `With all other quantities held constant, which statement correctly describes how ${dependentLabel} depends on ${independentLabel}?`,
      context: Object.freeze([]),
      instructions: Object.freeze(["Select the relationship implied by the governing equation."]),
      targetQuantityIds: Object.freeze([model.dependentQuantityId])
    }),
    premise: Object.freeze({
      id: `premise:conceptual:${model.relationId}:${context.generation.seed}`,
      version: 1,
      facts: Object.freeze([Object.freeze({
        id: `relation:${model.relationId}`,
        role: "context" as const,
        text: relationText,
        quantityId: model.dependentQuantityId,
        provenance: Object.freeze([...context.knowledge.provenance])
      })]),
      assumptions: Object.freeze(uniqueAssumptions),
      constraints: Object.freeze([...(context.constraints ?? [])]),
      sourceModelIds: Object.freeze([...context.generation.selectedModelIds]),
      seed: context.generation.seed
    }),
    solution: Object.freeze({
      steps: Object.freeze([solutionStep]),
      finalQuantityIds: Object.freeze([model.dependentQuantityId]),
      oracleId: context.oracleId,
      independentlyValidated: true
    }),
    reasoning: Object.freeze({
      kind: "conceptual",
      conceptIds: Object.freeze([...context.knowledge.conceptIds]),
      evidenceRelationIds: Object.freeze([model.relationId]),
      misconceptionModelIds: Object.freeze(distractorSpecs.map(item => item.id))
    }),
    knowledge: context.knowledge,
    origin: Object.freeze({ kind: "generated" as const }),
    generation: context.generation
  });
}

function formatAssessmentValue(value: number, unit: string): string {
  const formatted = Number(value.toPrecision(8)).toString();
  return unit ? formatted + " " + unit : formatted;
}

interface NumericalDistractorCandidate {
  readonly value: number;
  readonly misconceptionId: string;
  readonly diagnostic: string;
  readonly derivation: string;
}

/** Converts a multi-step, independently validated word problem into a misconception-backed MCQ. */
export function createMultiStepNumericalMcq(
  question: GeneratedAssessmentQuestion,
  problem: GeneratedProblem
): GeneratedAssessmentQuestion | null {
  if (!question || !problem || question.kind !== "word-problem" ||
      question.response.kind !== "numeric" ||
      question.solution.independentlyValidated !== true ||
      question.solution.steps.length < 2 ||
      problem.solution.length < 2) {
    return null;
  }

  const numeric = question.response;
  if (!Number.isFinite(numeric.expectedValue) || numeric.expectedValue === 0) return null;
  const tolerance = numeric.absoluteTolerance + numeric.relativeTolerance * Math.abs(numeric.expectedValue);
  const candidates: NumericalDistractorCandidate[] = [];
  const intermediate = problem.solution.slice(0, -1).find(step => {
    const unit = problem.varsDb[step.targetVar]?.unit ?? problem.system._u?.[step.targetVar];
    const value = problem.system[step.targetVar];
    return unit === numeric.unit && typeof value === "number" &&
      Number.isFinite(value) && Math.abs(value - numeric.expectedValue) > tolerance;
  });
  if (intermediate) {
    const value = problem.system[intermediate.targetVar];
    if (typeof value === "number") {
      candidates.push({
        value,
        misconceptionId: "intermediate-value-substitution",
        diagnostic: "An intermediate result was selected instead of the final target quantity.",
        derivation: "Used the intermediate value for " + intermediate.targetVar + " as the final result."
      });
    }
  }
  candidates.push(
    {
      value: numeric.expectedValue * 2,
      misconceptionId: "factor-of-two-overcount",
      diagnostic: "A factor was applied twice during the multi-step derivation.",
      derivation: "The final result was multiplied by an extra factor of two."
    },
    {
      value: numeric.expectedValue / 2,
      misconceptionId: "factor-of-two-omission",
      diagnostic: "One factor of two was omitted during the multi-step derivation.",
      derivation: "The final result was divided by two after evaluating the governing relations."
    },
    {
      value: numeric.expectedValue * 10,
      misconceptionId: "decimal-place-high",
      diagnostic: "A decimal-place or unit-prefix conversion was applied in the wrong direction.",
      derivation: "The final value was scaled upward by one order of magnitude."
    },
    {
      value: numeric.expectedValue / 10,
      misconceptionId: "decimal-place-low",
      diagnostic: "A decimal-place or unit-prefix conversion was applied in the wrong direction.",
      derivation: "The final value was scaled downward by one order of magnitude."
    },
    {
      value: -numeric.expectedValue,
      misconceptionId: "sign-inversion",
      diagnostic: "The sign convention was reversed.",
      derivation: "The final magnitude was retained but its sign was inverted."
    }
  );

  const uniqueCandidates: NumericalDistractorCandidate[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate.value) ||
        Math.abs(candidate.value - numeric.expectedValue) <= tolerance ||
        uniqueCandidates.some(existing => Math.abs(existing.value - candidate.value) <= tolerance)) {
      continue;
    }
    uniqueCandidates.push(candidate);
  }
  if (uniqueCandidates.length < 3) return null;

  let hash = 0x811c9dc5;
  for (const character of question.generation.seed) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
  }
  const offset = hash % uniqueCandidates.length;
  const distractors = [...uniqueCandidates.slice(offset), ...uniqueCandidates.slice(0, offset)].slice(0, 3);
  const correctChoiceId = question.id + ":correct";
  const choices: SingleChoiceResponseSpec["choices"][number][] = [
    Object.freeze({
      id: correctChoiceId,
      text: formatAssessmentValue(numeric.expectedValue, numeric.unit),
      role: "correct"
    }),
    ...distractors.map((candidate, index) => {
      const id = question.id + ":distractor:" + (index + 1);
      const text = formatAssessmentValue(candidate.value, numeric.unit);
      return Object.freeze({
        id,
        text,
        role: "distractor" as const,
        distractor: Object.freeze({
          id,
          text,
          misconceptionId: candidate.misconceptionId,
          diagnostic: candidate.diagnostic,
          derivation: candidate.derivation
        })
      });
    })
  ];
  if (new Set(choices.map(choice => choice.text)).size !== 4) return null;

  const response: SingleChoiceResponseSpec = Object.freeze({
    kind: "single-choice",
    choices: Object.freeze(choices),
    correctChoiceId
  });
  return Object.freeze({
    ...question,
    id: question.id + ":multi-step-mcq",
    kind: "multi-step-mcq",
    response,
    prompt: Object.freeze({
      ...question.prompt,
      stem: question.prompt.stem + " Select the final result after completing every derivation step.",
      instructions: Object.freeze([...question.prompt.instructions, "Select one answer."])
    })
  });
}
