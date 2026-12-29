import { validateAuthoredAssessmentQuestion } from "../core/assessment/assessment_authoring.js";
function isMcqKind(question) {
    return question.kind === "conceptual-mcq" ||
        question.kind === "scenario-mcq" ||
        question.kind === "numerical-mcq" ||
        question.kind === "multi-step-mcq";
}
function isGeneratedMcq(question) {
    return question.origin.kind === "generated" && isMcqKind(question) && question.response.kind === "single-choice";
}
function isVerifiedAuthoredMcq(question) {
    if (question.origin.kind !== "authored")
        return false;
    if (!isMcqKind(question) || question.response.kind !== "single-choice" ||
        question.origin.validationStatus !== "verified" ||
        !question.solution.independentlyValidated || !question.solution.oracleId)
        return false;
    return validateAuthoredAssessmentQuestion(question).valid;
}
function formatExplanation(question) {
    const authoredExplanation = question.explanation?.trim();
    const derivation = authoredExplanation
        ? [authoredExplanation]
        : question.solution.steps.map((step, index) => `${index + 1}. ${step.explanation}`);
    const assumptions = question.premise.assumptions.length > 0
        ? [`Assumptions: ${question.premise.assumptions.join("; ")}`]
        : [];
    const evidence = question.knowledge.provenance.slice(0, 5).map(source => source.description ?? `${source.sourceEntityId} — ${source.sourceField}`);
    const provenance = evidence.length > 0 ? [`Evidence: ${evidence.join("; ")}`] : [];
    const oracle = question.solution.oracleId ? [`Independent oracle: ${question.solution.oracleId}`] : [];
    return [...derivation, ...assumptions, ...oracle, ...provenance].filter(value => value.trim().length > 0).join("\n\n");
}
function toMcqQuestion(question) {
    const response = question.response;
    if (response.kind !== "single-choice")
        return null;
    const correct = response.choices.find(choice => choice.id === response.correctChoiceId);
    if (!correct)
        return null;
    return Object.freeze({
        id: question.id,
        q: question.prompt.stem,
        options: Object.freeze(response.choices.map(choice => choice.text)),
        answer: correct.text,
        explanation: formatExplanation(question),
        assessment: question
    });
}
function slug(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
export function toGeneratedMcqSets(result, knowledge) {
    const grouped = new Map();
    for (const question of result.questions) {
        if (!isGeneratedMcq(question))
            continue;
        const group = grouped.get(question.knowledge.modelId) ?? [];
        group.push(question);
        grouped.set(question.knowledge.modelId, group);
    }
    const sets = [];
    for (const [modelId, questions] of [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right))) {
        const model = knowledge.models.find(scope => scope.id === modelId);
        const items = questions.map(toMcqQuestion).filter((item) => item !== null);
        if (items.length === 0)
            continue;
        sets.push(Object.freeze({
            id: `generated:${encodeURIComponent(modelId)}`,
            title: `Generated · ${model?.title ?? modelId}`,
            subject: model?.subject ?? "Engineering",
            count: items.length,
            baseUrl: null,
            questions: Object.freeze(items),
            isGenerated: true
        }));
    }
    return Object.freeze(sets);
}
export function toAuthoredMcqSets(questions) {
    const grouped = new Map();
    for (const question of questions) {
        if (!isVerifiedAuthoredMcq(question))
            continue;
        const key = `${question.origin.collectionId}::${question.origin.sectionId}`;
        const group = grouped.get(key) ?? [];
        group.push(question);
        grouped.set(key, group);
    }
    const sets = [];
    for (const [, group] of [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right))) {
        const first = group[0];
        if (!first)
            continue;
        const origin = first.origin;
        const items = group.map(toMcqQuestion).filter((item) => item !== null);
        if (items.length === 0)
            continue;
        sets.push(Object.freeze({
            id: `authored_${slug(origin.collectionId)}_${slug(origin.sectionId)}`,
            title: `${origin.collectionTitle} — ${origin.sectionTitle}`,
            subject: origin.subject,
            category: origin.sectionTitle,
            count: items.length,
            baseUrl: null,
            questions: Object.freeze(items),
            isGenerated: false
        }));
    }
    return Object.freeze(sets);
}
