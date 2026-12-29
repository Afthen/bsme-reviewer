import { convertUnitValue } from "@cas/units/index.js";
import type {
  AssessmentQuestion,
  GeneratedAssessmentQuestion,
  NumericResponseSpec,
  SingleChoiceResponseSpec,
  StructuredResponseSpec,
  SymbolicResponseSpec,
  SelectionResponseSpec
} from "@core/assessment/assessment_types.js";

export type AssessmentStructuredFieldSubmission =
  | { readonly kind: "numeric"; readonly value: number; readonly unit?: string }
  | { readonly kind: "symbolic"; readonly expression: string }
  | { readonly kind: "selection"; readonly optionId: string };

export type AssessmentResponseSubmission =
  | { readonly kind: "single-choice"; readonly choiceId: string }
  | { readonly kind: "numeric"; readonly value: number; readonly unit?: string }
  | { readonly kind: "structured"; readonly fields: Readonly<Record<string, AssessmentStructuredFieldSubmission>> }

export interface AssessmentFieldEvaluation {
  readonly fieldId: string;
  readonly status: "correct" | "incorrect" | "invalid" | "unsupported";
  readonly isCorrect: boolean | null;
  readonly feedback: string;
}

export interface AssessmentResponseEvaluation {
  readonly status: "correct" | "partial" | "incorrect" | "unsupported" | "invalid";
  readonly isCorrect: boolean | null;
  readonly score: number | null;
  readonly feedback: string;
  readonly fieldResults?: readonly AssessmentFieldEvaluation[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAssessmentStructuredFieldSubmission(
  value: unknown
): value is AssessmentStructuredFieldSubmission {
  if (!isRecord(value)) return false;
  if (value.kind === "numeric") {
    return typeof value.value === "number" &&
      (value.unit === undefined || typeof value.unit === "string");
  }
  if (value.kind === "symbolic") return typeof value.expression === "string";
  if (value.kind === "selection") return typeof value.optionId === "string";
  return false;
}

function isAssessmentResponseSubmission(value: unknown): value is AssessmentResponseSubmission {
  if (!isRecord(value)) return false;
  if (value.kind === "single-choice") return typeof value.choiceId === "string";
  if (value.kind === "numeric") {
    return typeof value.value === "number" &&
      (value.unit === undefined || typeof value.unit === "string");
  }
  if (value.kind === "structured") {
    return isRecord(value.fields) &&
      Object.values(value.fields).every(isAssessmentStructuredFieldSubmission);
  }
  return false;
}

function responseResult(
  status: AssessmentResponseEvaluation["status"],
  isCorrect: boolean | null,
  score: number | null,
  feedback: string,
  extras: Pick<AssessmentResponseEvaluation, "fieldResults"> = {}
): AssessmentResponseEvaluation {
  return Object.freeze({ status, isCorrect, score, feedback, ...extras });
}

function evaluateNumeric(
  spec: NumericResponseSpec,
  value: number,
  submittedUnit?: string
): AssessmentResponseEvaluation {
  if (!Number.isFinite(spec.expectedValue) || !nonEmpty(spec.unit) ||
      !Number.isFinite(spec.absoluteTolerance) || spec.absoluteTolerance < 0 ||
      !Number.isFinite(spec.relativeTolerance) || spec.relativeTolerance < 0) {
    return responseResult("unsupported", null, null, "The question has an invalid numerical answer contract.");
  }
  if (!Number.isFinite(value)) return responseResult("invalid", null, null, "Enter a finite numerical answer.");

  let normalizedValue = value;
  const sourceUnit = submittedUnit ?? spec.unit;
  if (!nonEmpty(sourceUnit)) return responseResult("invalid", null, null, "A valid answer unit is required.");
  if (sourceUnit !== spec.unit) {
    try {
      normalizedValue = convertUnitValue(value, sourceUnit, spec.unit);
    } catch {
      return responseResult("invalid", null, null, "The submitted unit cannot be converted to the target unit.");
    }
  }
  if (!Number.isFinite(normalizedValue)) {
    return responseResult("invalid", null, null, "The converted answer is not finite.");
  }

  const tolerance = spec.absoluteTolerance + spec.relativeTolerance * Math.abs(spec.expectedValue);
  const correct = Math.abs(normalizedValue - spec.expectedValue) <= tolerance;
  return responseResult(
    correct ? "correct" : "incorrect",
    correct,
    correct ? 1 : 0,
    correct ? "Correct numerical result." : "Recheck the derivation and target unit (" + spec.unit + ")."
  );
}

function stripOuterGrouping(expression: string): string {
  if (expression.length < 2 || expression[0] !== "(" || expression[expression.length - 1] !== ")") {
    return expression;
  }
  let depth = 0;
  for (let index = 0; index < expression.length; index += 1) {
    const character = expression[index];
    if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    if (depth < 0) return expression;
    if (depth === 0 && index < expression.length - 1) return expression;
  }
  return depth === 0 ? expression.slice(1, -1) : expression;
}

function normalizeSymbolicExpression(value: string): string {
  const source = value.normalize("NFKC").toLowerCase();
  let normalized = "";
  for (let index = 0; index < source.length;) {
    const character = source.charAt(index);
    if (character === "\\") {
      let commandEnd = index + 1;
      while (commandEnd < source.length) {
        const code = source.charCodeAt(commandEnd);
        if (!((code >= 65 && code <= 90) || (code >= 97 && code <= 122))) break;
        commandEnd += 1;
      }
      const command = source.slice(index, commandEnd);
      if (command === "\\left" || command === "\\right") {
        index = commandEnd;
        continue;
      }
      if (command === "\\cdot" || command === "\\times") {
        normalized += "*";
        index = commandEnd;
        continue;
      }
      normalized += command;
      index = commandEnd;
      continue;
    }
    if (character.trim().length === 0) {
      index += 1;
      continue;
    }
    switch (character) {
      case "×":
      case "·":
      case "⋅":
        normalized += "*";
        break;
      case "÷":
        normalized += "/";
        break;
      case "−":
      case "–":
        normalized += "-";
        break;
      default:
        normalized += character;
        break;
    }
    index += 1;
  }
  return stripOuterGrouping(normalized);
}

function evaluateSymbolic(
  spec: SymbolicResponseSpec,
  expression: string
): AssessmentResponseEvaluation {
  if (!nonEmpty(spec.canonicalExpression)) {
    return responseResult("unsupported", null, null, "The question has no canonical symbolic answer.");
  }
  if (!nonEmpty(expression)) return responseResult("invalid", null, null, "Enter a symbolic expression.");
  const submitted = normalizeSymbolicExpression(expression);
  const accepted = [spec.canonicalExpression, ...spec.equivalentForms]
    .filter(nonEmpty)
    .map(normalizeSymbolicExpression);
  if (accepted.includes(submitted)) {
    return responseResult("correct", true, 1, "The expression matches an accepted canonical form.");
  }
  return responseResult(
    "unsupported",
    null,
    null,
    "This expression is not an accepted form; algebraic equivalence is not auto-graded without a symbolic proof."
  );
}


function evaluateSelection(spec: SelectionResponseSpec, optionId: string): AssessmentResponseEvaluation {
  if (!Array.isArray(spec.options) || spec.options.length < 2 || spec.options.length > 8 ||
      !["governing-equation", "assumption", "constraint"].includes(spec.purpose)) {
    return responseResult("unsupported", null, null, "The question has an invalid evidence-backed selection contract.");
  }
  const ids = spec.options.map(option => option?.id);
  const labels = spec.options.map(option => option?.label);
  if (new Set(ids).size !== ids.length || new Set(labels).size !== labels.length ||
      spec.options.some(option => !nonEmpty(option?.id) || !nonEmpty(option?.label) ||
        !nonEmpty(option?.evidenceId) || !Array.isArray(option?.provenance) || option.provenance.length === 0) ||
      !nonEmpty(spec.correctOptionId) || !spec.options.some(option => option.id === spec.correctOptionId)) {
    return responseResult("unsupported", null, null, "The question has an invalid evidence-backed selection contract.");
  }
  if (!nonEmpty(optionId) || !spec.options.some(option => option.id === optionId)) {
    return responseResult("invalid", null, null, "Select one of the available evidence-backed options.");
  }
  const correct = optionId === spec.correctOptionId;
  return responseResult(correct ? "correct" : "incorrect", correct, correct ? 1 : 0,
    correct ? "Correct engineering decision." : "Revisit the stated conditions and the evidence attached to the selected option.");
}

function evaluateStructured(
  spec: StructuredResponseSpec,
  submission: Extract<AssessmentResponseSubmission, { readonly kind: "structured" }>
): AssessmentResponseEvaluation {
  if (spec.fields.length === 0) {
    return responseResult("unsupported", null, null, "The structured question has no response fields.");
  }
  if (typeof submission.fields !== "object" || submission.fields === null || Array.isArray(submission.fields)) {
    return responseResult("invalid", null, null, "The structured response fields are malformed.");
  }
  const fieldIds = new Set(spec.fields.map(field => field.id));
  const unknownFields = Object.keys(submission.fields).filter(fieldId => !fieldIds.has(fieldId));
  if (unknownFields.length > 0) {
    return responseResult("invalid", null, null, "The submission contains unknown response fields.");
  }

  const fieldResults: AssessmentFieldEvaluation[] = [];
  for (const field of spec.fields) {
    const raw = submission.fields[field.id];
    if (!raw) {
      fieldResults.push(Object.freeze({
        fieldId: field.id,
        status: "invalid",
        isCorrect: null,
        feedback: "A required response field is missing."
      }));
      continue;
    }
    if (raw.kind !== field.response.kind) {
      fieldResults.push(Object.freeze({
        fieldId: field.id,
        status: "invalid",
        isCorrect: null,
        feedback: "The response type does not match this field."
      }));
      continue;
    }

    const evaluated = raw.kind === "numeric"
      ? evaluateNumeric(field.response as NumericResponseSpec, raw.value, raw.unit)
      : raw.kind === "symbolic"
        ? evaluateSymbolic(field.response as SymbolicResponseSpec, raw.expression)
        : evaluateSelection(field.response as SelectionResponseSpec, raw.optionId);
    fieldResults.push(Object.freeze({
      fieldId: field.id,
      status: evaluated.status === "correct" || evaluated.status === "incorrect" ||
        evaluated.status === "invalid" || evaluated.status === "unsupported"
        ? evaluated.status
        : "unsupported",
      isCorrect: evaluated.isCorrect,
      feedback: evaluated.feedback
    }));
  }

  const correctCount = fieldResults.filter(field => field.isCorrect === true).length;
  const invalid = fieldResults.some(field => field.status === "invalid");
  const unsupported = fieldResults.some(field => field.status === "unsupported");
  const allCorrect = correctCount === spec.fields.length;
  const status = invalid ? "invalid" : unsupported ? "unsupported" : allCorrect ? "correct" : correctCount > 0 ? "partial" : "incorrect";
  return responseResult(
    status,
    invalid || unsupported ? null : allCorrect,
    correctCount / spec.fields.length,
    correctCount + " of " + spec.fields.length + " response fields are correct.",
    { fieldResults: Object.freeze(fieldResults) }
  );
}

/** Evaluates every supported learner response through the shared assessment contract. */
export function evaluateAssessmentResponse(
  question: AssessmentQuestion,
  submission: unknown
): AssessmentResponseEvaluation {
  if (!question || !isAssessmentResponseSubmission(submission) ||
      question.response.kind !== submission.kind) {
    return responseResult("invalid", null, null, "The submitted response does not match this question's response type.");
  }

  switch (submission.kind) {
    case "single-choice": {
      if (question.response.kind !== "single-choice") break;
      const spec: SingleChoiceResponseSpec = question.response;
      const correctChoices = spec.choices.filter(choice => choice.role === "correct");
      const distractors = spec.choices.filter(choice => choice.role === "distractor");
      const ids = new Set(spec.choices.map(choice => choice.id));
      const texts = new Set(spec.choices.map(choice => choice.text));
      if (spec.choices.length !== 4 || correctChoices.length !== 1 || distractors.length !== 3 ||
          correctChoices[0]?.id !== spec.correctChoiceId || ids.size !== 4 || texts.size !== 4 ||
          distractors.some(choice => !nonEmpty(choice.distractor?.misconceptionId) ||
            !nonEmpty(choice.distractor?.diagnostic) || !nonEmpty(choice.distractor?.derivation))) {
        return responseResult("unsupported", null, null, "The MCQ does not satisfy the canonical single-answer contract.");
      }
      if (!nonEmpty(submission.choiceId) || !spec.choices.some(choice => choice.id === submission.choiceId)) {
        return responseResult("invalid", null, null, "Select one of the available choices.");
      }
      const correct = submission.choiceId === spec.correctChoiceId;
      return responseResult(
        correct ? "correct" : "incorrect",
        correct,
        correct ? 1 : 0,
        correct ? "Correct choice." : "Review the governing relation and the selected distractor's misconception."
      );
    }
    case "numeric":
      if (question.response.kind === "numeric") return evaluateNumeric(question.response, submission.value, submission.unit);
      break;
    case "structured":
      if (question.response.kind === "structured") return evaluateStructured(question.response, submission);
      break;

  }
  return responseResult("invalid", null, null, "The submitted response does not match this question's response type.");
}
