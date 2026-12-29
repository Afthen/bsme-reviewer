import type {
  AssessmentGenerationResult,
  AssessmentQuestion,
  AuthoredAssessmentQuestion,
  GeneratedAssessmentQuestion
} from "../core/assessment/assessment_types.js";
import { validateAuthoredAssessmentQuestion } from "../core/assessment/assessment_authoring.js";
import type { EngineeringKnowledgeTheory } from "../core/knowledge/engineering_theory.js";
import type { McqQuestion, McqSet } from "./mcq_types.js";

function isMcqKind(question: AssessmentQuestion): boolean {
  return question.kind === "conceptual-mcq" ||
    question.kind === "scenario-mcq" ||
    question.kind === "numerical-mcq" ||
    question.kind === "multi-step-mcq";
}

function isGeneratedMcq(question: AssessmentQuestion): question is GeneratedAssessmentQuestion {
  return question.origin.kind === "generated" && isMcqKind(question) && question.response.kind === "single-choice";
}

function isVerifiedAuthoredMcq(question: AssessmentQuestion): question is AuthoredAssessmentQuestion {
  if (question.origin.kind !== "authored") return false;
  if (!isMcqKind(question) || question.response.kind !== "single-choice" ||
      question.origin.validationStatus !== "verified" ||
      !question.solution.independentlyValidated || !question.solution.oracleId) return false;
  return validateAuthoredAssessmentQuestion(question as AuthoredAssessmentQuestion).valid;
}

function formatExplanation(question: AssessmentQuestion): string {
  const authoredExplanation = question.explanation?.trim();
  const derivation = authoredExplanation
    ? [authoredExplanation]
    : question.solution.steps.map((step, index) => `${index + 1}. ${step.explanation}`);
  const assumptions = question.premise.assumptions.length > 0
    ? [`Assumptions: ${question.premise.assumptions.join("; ")}`]
    : [];
  const evidence = question.knowledge.provenance.slice(0, 5).map(source =>
    source.description ?? `${source.sourceEntityId} — ${source.sourceField}`
  );
  const provenance = evidence.length > 0 ? [`Evidence: ${evidence.join("; ")}`] : [];
  const oracle = question.solution.oracleId ? [`Independent oracle: ${question.solution.oracleId}`] : [];
  return [...derivation, ...assumptions, ...oracle, ...provenance].filter(value => value.trim().length > 0).join("\n\n");
}

function toMcqQuestion(question: AssessmentQuestion): McqQuestion | null {
  const response = question.response;
  if (response.kind !== "single-choice") return null;
  const correct = response.choices.find(choice => choice.id === response.correctChoiceId);
  if (!correct) return null;
  return Object.freeze({
    id: question.id,
    q: question.prompt.stem,
    options: Object.freeze(response.choices.map(choice => choice.text)) as unknown as string[],
    answer: correct.text,
    explanation: formatExplanation(question),
    assessment: question
  });
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

export function toGeneratedMcqSets(
  result: AssessmentGenerationResult,
  knowledge: EngineeringKnowledgeTheory
): readonly McqSet[] {
  const grouped = new Map<string, GeneratedAssessmentQuestion[]>();
  for (const question of result.questions) {
    if (!isGeneratedMcq(question)) continue;
    const group = grouped.get(question.knowledge.modelId) ?? [];
    group.push(question);
    grouped.set(question.knowledge.modelId, group);
  }
  const sets: McqSet[] = [];
  for (const [modelId, questions] of [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const model = knowledge.models.find(scope => scope.id === modelId);
    const items = questions.map(toMcqQuestion).filter((item): item is McqQuestion => item !== null);
    if (items.length === 0) continue;
    sets.push(Object.freeze({
      id: `generated:${encodeURIComponent(modelId)}`,
      title: `Generated · ${model?.title ?? modelId}`,
      subject: model?.subject ?? "Engineering",
      count: items.length,
      baseUrl: null,
      questions: Object.freeze(items) as unknown as McqQuestion[],
      isGenerated: true
    }));
  }
  return Object.freeze(sets);
}

export function toAuthoredMcqSets(questions: readonly AssessmentQuestion[]): readonly McqSet[] {
  const grouped = new Map<string, AuthoredAssessmentQuestion[]>();
  for (const question of questions) {
    if (!isVerifiedAuthoredMcq(question)) continue;
    const key = `${question.origin.collectionId}::${question.origin.sectionId}`;
    const group = grouped.get(key) ?? [];
    group.push(question);
    grouped.set(key, group);
  }
  const sets: McqSet[] = [];
  for (const [, group] of [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const first = group[0];
    if (!first) continue;
    const origin = first.origin;
    const items = group.map(toMcqQuestion).filter((item): item is McqQuestion => item !== null);
    if (items.length === 0) continue;
    sets.push(Object.freeze({
      id: `authored_${slug(origin.collectionId)}_${slug(origin.sectionId)}`,
      title: `${origin.collectionTitle} — ${origin.sectionTitle}`,
      subject: origin.subject,
      category: origin.sectionTitle,
      count: items.length,
      baseUrl: null,
      questions: Object.freeze(items) as unknown as McqQuestion[],
      isGenerated: false
    }));
  }
  return Object.freeze(sets);
}
