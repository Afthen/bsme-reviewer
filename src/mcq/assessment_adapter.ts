import type { AssessmentGenerationResult, AssessmentQuestion } from "../core/assessment_types.js";
import type { EngineeringKnowledgeTheory } from "../core/engineering_theory.js";
import type { McqQuestion, McqSet } from "./mcq_types.js";

function isGeneratedMcq(question: AssessmentQuestion): boolean {
  return (question.kind === "conceptual-mcq" || question.kind === "scenario-mcq" || question.kind === "numerical-mcq" || question.kind === "multi-step-mcq") &&
    question.response.kind === "single-choice";
}

function formatExplanation(question: AssessmentQuestion): string {
  const derivation = question.solution.steps.map((step, index) =>
    `${index + 1}. ${step.explanation}`
  );
  const assumptions = question.premise.assumptions.length > 0
    ? [`Assumptions: ${question.premise.assumptions.join("; ")}`]
    : [];
  const evidence = question.knowledge.provenance.slice(0, 5).map(source =>
    source.description ?? `${source.sourceEntityId} — ${source.sourceField}`
  );
  const provenance = evidence.length > 0 ? [`Evidence: ${evidence.join("; ")}`] : [];
  return [...derivation, ...assumptions, `Independent oracle: ${question.solution.oracleId}`, ...provenance]
    .filter(value => value.trim().length > 0)
    .join("\n\n");
}

/**
 * Projects unified AssessmentQuestions into the existing MCQ renderer's
 * transport shape. The full typed question remains attached for provenance,
 * explanations, future response adapters, and durable session restoration.
 */
export function toGeneratedMcqSets(
  result: AssessmentGenerationResult,
  knowledge: EngineeringKnowledgeTheory
): readonly McqSet[] {
  const grouped = new Map<string, AssessmentQuestion[]>();
  for (const question of result.questions) {
    if (!isGeneratedMcq(question)) continue;
    const group = grouped.get(question.knowledge.modelId) ?? [];
    group.push(question);
    grouped.set(question.knowledge.modelId, group);
  }

  const sets: McqSet[] = [];
  for (const [modelId, questions] of [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const model = knowledge.models.find(scope => scope.id === modelId);
    const items: McqQuestion[] = [];
    for (const question of questions) {
      if (question.response.kind !== "single-choice") continue;
      const correct = question.response.choices.find(choice => choice.role === "correct");
      if (!correct) continue;
      items.push(Object.freeze({
        id: question.id,
        q: question.prompt.stem,
        options: Object.freeze(question.response.choices.map(choice => choice.text)) as unknown as string[],
        answer: correct.text,
        explanation: formatExplanation(question),
        assessment: question
      }));
    }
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
