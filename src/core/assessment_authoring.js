const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;
export function validateAuthoredAssessmentQuestion(question) {
    const issues = [];
    const origin = question.origin;
    const knowledge = question.knowledge;
    const solution = question.solution;
    for (const [label, value] of [
        ["question id", question.id],
        ["source id", origin.sourceId],
        ["collection id", origin.collectionId],
        ["collection title", origin.collectionTitle],
        ["subject", origin.subject],
        ["section id", origin.sectionId],
        ["section title", origin.sectionTitle],
        ["source question id", origin.sourceQuestionId],
        ["knowledge model id", knowledge.modelId]
    ]) {
        if (!nonEmpty(value))
            issues.push(`Missing ${label}.`);
    }
    if (!nonEmpty(question.prompt.stem))
        issues.push("Authored question stem is empty.");
    if (question.premise.version !== 1)
        issues.push("Authored premise version must be supported.");
    if (!nonEmpty(question.explanation))
        issues.push("Authored question explanation is required.");
    if (!question.premise.seed.startsWith("authored:"))
        issues.push("Authored premise seed must use the authored: namespace.");
    if (!question.premise.sourceModelIds.includes(knowledge.modelId))
        issues.push("Premise source models must include the anchored knowledge model.");
    if (origin.provenance.length === 0)
        issues.push("Authored source provenance is required.");
    if (knowledge.provenance.length === 0)
        issues.push("Knowledge-anchor provenance is required.");
    if (origin.provenance.some(source => source.modelId !== knowledge.modelId))
        issues.push("Authored provenance must resolve to the anchored model.");
    if (knowledge.provenance.some(source => source.modelId !== knowledge.modelId))
        issues.push("Knowledge provenance must resolve to the anchored model.");
    if (question.premise.facts.length === 0 || question.premise.facts.some(fact => fact.provenance.length === 0)) {
        issues.push("Every authored premise fact must retain provenance.");
    }
    if (knowledge.relationIds.length === 0)
        issues.push("Authored questions require at least one knowledge relation.");
    if (solution.steps.length === 0)
        issues.push("Authored questions require a solution derivation.");
    if (solution.finalQuantityIds.length === 0)
        issues.push("Authored questions require a final quantity.");
    if (question.prompt.targetQuantityIds.length === 0 ||
        question.prompt.targetQuantityIds.some(id => !knowledge.quantityIds.includes(id))) {
        issues.push("Prompt targets must be anchored knowledge quantities.");
    }
    if (solution.finalQuantityIds.some(id => !knowledge.quantityIds.includes(id))) {
        issues.push("Final quantities must be anchored knowledge quantities.");
    }
    for (const step of solution.steps) {
        if (!knowledge.relationIds.includes(step.relationId))
            issues.push(`Solution relation ${step.relationId} is not in the knowledge anchor.`);
        if (!knowledge.quantityIds.includes(step.targetQuantityId))
            issues.push(`Solution target ${step.targetQuantityId} is not in the knowledge anchor.`);
        if (step.inputQuantityIds.some(id => !knowledge.quantityIds.includes(id)))
            issues.push(`Solution step ${step.id} references an unanchored input quantity.`);
    }
    if (question.reasoning.kind === "relation-chain" &&
        question.reasoning.relationIds.some(id => !knowledge.relationIds.includes(id))) {
        issues.push("Reasoning relation chain must use anchored relations.");
    }
    const response = question.response;
    if (response.kind !== "single-choice") {
        issues.push("Authored MCQ questions require a single-choice response.");
    }
    else {
        const choices = response.choices;
        if (choices.length !== 4)
            issues.push("Authored MCQ questions require exactly four choices.");
        if (new Set(choices.map(choice => choice.id)).size !== choices.length)
            issues.push("Choice ids must be unique.");
        if (new Set(choices.map(choice => choice.text)).size !== choices.length)
            issues.push("Choice text must be unique.");
        const correct = choices.filter(choice => choice.role === "correct");
        if (correct.length !== 1 || correct[0]?.id !== response.correctChoiceId) {
            issues.push("Exactly one correct choice must match correctChoiceId.");
        }
        for (const choice of choices.filter(item => item.role === "distractor")) {
            const distractor = choice.distractor;
            if (!distractor || !nonEmpty(distractor.misconceptionId) ||
                !nonEmpty(distractor.diagnostic) || !nonEmpty(distractor.derivation)) {
                issues.push(`Distractor ${choice.id} requires a misconception, diagnostic, and derivation.`);
            }
        }
    }
    if (origin.validationStatus === "verified") {
        if (!solution.independentlyValidated || !nonEmpty(solution.oracleId)) {
            issues.push("Verified authored questions require an independent oracle.");
        }
    }
    else if (solution.independentlyValidated || solution.oracleId !== null) {
        issues.push("Candidate authored questions cannot claim an independent oracle.");
    }
    return Object.freeze({ valid: issues.length === 0, issues: Object.freeze(issues) });
}
export function compileAuthoredAssessmentQuestion(question) {
    const validation = validateAuthoredAssessmentQuestion(question);
    if (!validation.valid) {
        throw new Error(`Invalid authored assessment question ${question.id}: ${validation.issues.join("; ")}`);
    }
    return Object.freeze(question);
}
