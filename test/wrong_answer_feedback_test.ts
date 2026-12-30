import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAssessmentResponse } from "@core/assessment/assessment_validation.js";
import { buildWrongAnswerFeedback } from "@core/study/wrong_answer_feedback.js";
import type { AssessmentQuestion, GeneratedAssessmentQuestion } from "@core/assessment/assessment_types.js";

const provenance = [{ modelId: "model-1", sourceEntityId: "entity-1", sourceField: "field-1", evidenceKind: "authored" as const }];

function baseQuestion(): GeneratedAssessmentQuestion {
  return {
    id: "question-wrong-answer",
    version: 1,
    kind: "structured-multi-step",
    difficulty: "foundational",
    origin: { kind: "generated" },
    generation: {
      generatorVersion: "1",
      seed: "seed-1",
      candidateModelIds: ["model-1"],
      selectedModelIds: ["model-1"],
      selectedRelationIds: ["relation-1"],
      discoveryVersion: 1,
      compositionId: null,
      rejectedCandidates: []
    },
    response: {
      kind: "structured",
      fields: [
        {
          id: "decision",
          label: "Method",
          response: {
            kind: "selection",
            purpose: "governing-equation",
            correctOptionId: "hooke",
            options: [
              { id: "hooke", label: "Hooke's law", evidenceId: "ev-1", provenance },
              { id: "bernoulli", label: "Bernoulli equation", evidenceId: "ev-2", provenance }
            ]
          }
        },
        {
          id: "deflection",
          label: "Deflection",
          response: {
            kind: "numeric",
            targetQuantityId: "deflection",
            expectedValue: 5,
            unit: "mm",
            absoluteTolerance: 0.01,
            relativeTolerance: 0
          }
        }
      ]
    },
    prompt: {
      stem: "Find the deflection.",
      context: [],
      instructions: ["Select the method and enter the deflection."],
      targetQuantityIds: ["deflection"]
    },
    premise: {
      id: "premise-1",
      version: 1,
      facts: [],
      assumptions: ["Steady axial loading below yield."],
      constraints: [],
      sourceModelIds: ["model-1"],
      seed: "seed-1"
    },
    solution: {
      steps: [
        {
          id: "step-1",
          relationId: "relation-1",
          targetQuantityId: "deflection",
          inputQuantityIds: [],
          explanation: "Use the axial deformation relation.",
          dependsOn: []
        }
      ],
      finalQuantityIds: ["deflection"],
      oracleId: "oracle-1",
      independentlyValidated: true
    },
    reasoning: { kind: "relation-chain", relationIds: ["relation-1"] },
    knowledge: {
      modelId: "model-1",
      quantityIds: ["deflection"],
      relationIds: ["relation-1"],
      constraintIds: [],
      conceptIds: [],
      provenance: []
    }
  };
}

test("wrong-answer feedback names the governing principle, the selected choice, and why it is wrong", () => {
  const question = baseQuestion();
  const submission = {
    kind: "structured" as const,
    fields: {
      decision: { kind: "selection" as const, optionId: "bernoulli" },
      deflection: { kind: "numeric" as const, value: 5, unit: "mm" }
    }
  };
  const evaluation = evaluateAssessmentResponse(question, submission);
  const feedback = buildWrongAnswerFeedback(question, evaluation, submission);
  assert.ok(feedback);
  assert.equal(feedback.fieldId, "decision");
  assert.match(feedback.principle, /Governing principle/i);
  assert.match(feedback.principle, /Method/);
  assert.match(feedback.explanation, /Bernoulli equation/);
  assert.match(feedback.explanation, /Hooke's law/);
  assert.match(feedback.explanation, /steady axial loading below yield/i);
  assert.match(feedback.explanation, /does not apply/i);
});

test("wrong-answer feedback names the quantity and unit for a wrong numeric field", () => {
  const question = baseQuestion();
  const submission = {
    kind: "structured" as const,
    fields: {
      decision: { kind: "selection" as const, optionId: "hooke" },
      deflection: { kind: "numeric" as const, value: 9, unit: "mm" }
    }
  };
  const evaluation = evaluateAssessmentResponse(question, submission);
  const feedback = buildWrongAnswerFeedback(question, evaluation, submission);
  assert.ok(feedback);
  assert.equal(feedback.fieldId, "deflection");
  assert.match(feedback.principle, /Deflection/);
  assert.match(feedback.explanation, /does not match the required result in mm/);
  assert.match(feedback.explanation, /steady axial loading below yield/i);
});

test("wrong-answer feedback names the assumption field and is absent for a correct answer", () => {
  const question = baseQuestion();
  if (question.response.kind !== "structured") throw new Error("fixture response must be structured");
  const assumptionField = {
    id: "condition",
    label: "Loading condition",
    response: {
      kind: "selection" as const,
      purpose: "assumption" as const,
      correctOptionId: "steady",
      options: [
        { id: "steady", label: "Steady loading", evidenceId: "ev-1", provenance },
        { id: "impact", label: "Impact loading", evidenceId: "ev-2", provenance }
      ]
    }
  };
  const withAssumption: AssessmentQuestion = {
    ...question,
    response: {
      kind: "structured",
      fields: [...question.response.fields, assumptionField]
    }
  };
  const wrongSubmissions = {
    kind: "structured" as const,
    fields: {
      decision: { kind: "selection" as const, optionId: "hooke" },
      deflection: { kind: "numeric" as const, value: 5, unit: "mm" },
      condition: { kind: "selection" as const, optionId: "impact" }
    }
  };
  const wrongEvaluation = evaluateAssessmentResponse(withAssumption, wrongSubmissions);
  const feedback = buildWrongAnswerFeedback(withAssumption, wrongEvaluation, wrongSubmissions);
  assert.ok(feedback);
  assert.equal(feedback.fieldId, "condition");
  assert.match(feedback.principle, /Assumption/i);
  assert.match(feedback.explanation, /Impact loading/);
  assert.match(feedback.explanation, /Steady loading/);
  assert.match(feedback.explanation, /do not support/i);

  const correctSubmission = {
    kind: "structured" as const,
    fields: {
      decision: { kind: "selection" as const, optionId: "hooke" },
      deflection: { kind: "numeric" as const, value: 5, unit: "mm" }
    }
  };
  const correctEvaluation = evaluateAssessmentResponse(question, correctSubmission);
  assert.equal(buildWrongAnswerFeedback(question, correctEvaluation, correctSubmission), null);
});
