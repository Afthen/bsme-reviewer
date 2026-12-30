import type { AssessmentQuestion } from "@core/assessment/assessment_types.js";
import type {
  AssessmentResponseEvaluation,
  AssessmentResponseSubmission
} from "@core/assessment/assessment_validation.js";

export interface WrongAnswerFeedback {
  readonly fieldId: string | null;
  readonly principle: string;
  readonly explanation: string;
}

function fallbackFeedback(): WrongAnswerFeedback {
  return {
    fieldId: null,
    principle: "Governing principle and units",
    explanation: "Your answer does not match the required result. Recheck the governing principle, the given values, and the units."
  };
}

function assumptionSentence(question: AssessmentQuestion): string {
  const assumption = question.premise.assumptions.find(value => typeof value === "string" && value.trim().length > 0);
  return assumption ? ` The problem assumes ${assumption.trim().replace(/\.+$/u, "")}.` : "";
}

function selectedOptionLabel(
  question: AssessmentQuestion,
  submission: AssessmentResponseSubmission | null,
  fieldId: string
): string {
  if (question.response.kind !== "structured" || submission?.kind !== "structured") return "your choice";
  const field = question.response.fields.find(candidate => candidate.id === fieldId);
  const submitted = submission.fields[fieldId];
  if (!field || field.response.kind !== "selection" || submitted?.kind !== "selection") return "your choice";
  const option = field.response.options.find(candidate => candidate.id === submitted.optionId);
  return option?.label ?? "your choice";
}

function selectionFeedback(
  question: AssessmentQuestion,
  fieldId: string,
  fieldLabel: string,
  purpose: "governing-equation" | "assumption" | "constraint",
  submission: AssessmentResponseSubmission | null
): WrongAnswerFeedback {
  const response = question.response.kind === "structured"
    ? question.response.fields.find(field => field.id === fieldId)?.response
    : undefined;
  const options = response?.kind === "selection" ? response.options : [];
  const correctOptionId = response?.kind === "selection" ? response.correctOptionId : null;
  const correctLabel = options.find(option => option.id === correctOptionId)?.label;
  const selectedLabel = selectedOptionLabel(question, submission, fieldId);
  const principle = purpose === "governing-equation"
    ? `Governing principle for ${fieldLabel}`
    : purpose === "assumption"
      ? `Assumption for ${fieldLabel}`
      : `Constraint for ${fieldLabel}`;
  const reason = purpose === "governing-equation"
    ? `You chose "${selectedLabel}" as the governing principle. That relation does not apply to the stated conditions.`
    : purpose === "assumption"
      ? `You chose "${selectedLabel}" as the assumption. The stated conditions do not support it.`
      : `You chose "${selectedLabel}" as the constraint. It does not match the stated condition.`;
  const correction = correctLabel ? ` The matching choice is "${correctLabel}".` : "";
  return {
    fieldId,
    principle,
    explanation: `${reason}${correction}${assumptionSentence(question)}`
  };
}

export function buildWrongAnswerFeedback(
  question: AssessmentQuestion,
  evaluation: AssessmentResponseEvaluation,
  submission: AssessmentResponseSubmission | null
): WrongAnswerFeedback | null {
  if (evaluation.status === "correct" || !question) return null;
  if (question.response.kind !== "structured") return fallbackFeedback();
  const wrongResult = evaluation.fieldResults?.find(result => result.status === "incorrect");
  if (!wrongResult) return evaluation.status === "incorrect" || evaluation.status === "partial"
    ? fallbackFeedback()
    : null;
  const field = question.response.fields.find(candidate => candidate.id === wrongResult.fieldId);
  if (!field) return fallbackFeedback();
  if (field.response.kind === "selection") {
    return selectionFeedback(question, field.id, field.label, field.response.purpose, submission);
  }
  if (field.response.kind === "numeric") {
    return {
      fieldId: field.id,
      principle: `Governing relation for ${field.label}`,
      explanation: `Your value for ${field.label} does not match the required result in ${field.response.unit}. Check the governing relation, the given values, and the unit.${assumptionSentence(question)}`
    };
  }
  return {
    fieldId: field.id,
    principle: `Governing relation for ${field.label}`,
    explanation: `Your expression for ${field.label} is not an accepted form of the governing relation.${assumptionSentence(question)}`
  };
}
