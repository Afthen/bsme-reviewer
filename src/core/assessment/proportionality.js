function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
function uniqueId(value) {
    return typeof value === "string" && value.trim().length > 0;
}
function approximatelyEqual(left, right, tolerance) {
    return Math.abs(left - right) <= tolerance * Math.max(1, Math.abs(left), Math.abs(right));
}
function classifyTrend(factor, tolerance) {
    if (approximatelyEqual(factor, 1, tolerance))
        return "unchanged";
    return factor > 1 ? "increase" : "decrease";
}
function calculateFactor(factors, changes, strategy) {
    if (strategy === "assume-no-change")
        return 1;
    let result = 1;
    let appliedChangeCount = 0;
    for (const lawFactor of factors) {
        const inputFactor = changes.get(lawFactor.quantityId) ?? 1;
        const isChanged = !approximatelyEqual(inputFactor, 1, 1e-12);
        if (isChanged && strategy === "ignore-first-change" && appliedChangeCount === 0) {
            appliedChangeCount += 1;
            continue;
        }
        if (isChanged && strategy === "apply-first-change-only" && appliedChangeCount > 0)
            continue;
        if (isChanged)
            appliedChangeCount += 1;
        let exponent = lawFactor.exponentNumerator / lawFactor.exponentDenominator;
        if (strategy === "ignore-exponent")
            exponent = 1;
        if (strategy === "reverse-exponent")
            exponent *= -1;
        if (strategy === "double-exponent")
            exponent *= 2;
        if (strategy === "halve-exponent")
            exponent /= 2;
        if (strategy === "ignore-direct-factors" && exponent > 0)
            continue;
        if (strategy === "ignore-inverse-factors" && exponent < 0)
            continue;
        result *= Math.pow(inputFactor, exponent);
    }
    return result;
}
/**
 * Evaluates a proportionality law and creates deterministic misconception
 * candidates. Invalid inputs fail closed; duplicate or correct-answer distractors
 * are removed so an MCQ adapter can never receive ambiguous options.
 */
export function evaluateProportionality(input, tolerance = 1e-12) {
    if (!isRecord(input) || !uniqueId(input.id) || !uniqueId(input.dependentQuantityId) ||
        !uniqueId(input.relationId) || !Array.isArray(input.factors) ||
        !Array.isArray(input.changes) || input.factors.length === 0) {
        return { valid: false, reason: "invalid-model" };
    }
    if (!Number.isFinite(tolerance) || tolerance < 0) {
        return { valid: false, reason: "invalid-tolerance" };
    }
    const factors = input.factors;
    const changes = input.changes;
    const factorIds = new Set();
    const changeIds = new Set();
    const changesById = new Map();
    for (const factor of factors) {
        if (!factor || !uniqueId(factor.quantityId))
            return { valid: false, reason: "invalid-law" };
        if (factorIds.has(factor.quantityId))
            return { valid: false, reason: "duplicate-quantity" };
        factorIds.add(factor.quantityId);
        if (!Number.isSafeInteger(factor.exponentNumerator) ||
            !Number.isSafeInteger(factor.exponentDenominator) || factor.exponentDenominator <= 0) {
            return { valid: false, reason: "invalid-exponent" };
        }
    }
    for (const change of changes) {
        if (!change || !uniqueId(change.quantityId))
            return { valid: false, reason: "invalid-model" };
        if (changeIds.has(change.quantityId))
            return { valid: false, reason: "duplicate-quantity" };
        if (!factorIds.has(change.quantityId))
            return { valid: false, reason: "unknown-changed-quantity" };
        if (!Number.isFinite(change.factor) || change.factor <= 0) {
            return { valid: false, reason: "invalid-change-factor" };
        }
        changeIds.add(change.quantityId);
        changesById.set(change.quantityId, change.factor);
    }
    const contributions = factors.map(factor => {
        const inputFactor = changesById.get(factor.quantityId) ?? 1;
        const exponent = factor.exponentNumerator / factor.exponentDenominator;
        return Object.freeze({
            quantityId: factor.quantityId,
            inputFactor,
            exponent,
            outputFactor: Math.pow(inputFactor, exponent)
        });
    });
    const outputFactor = contributions.reduce((product, contribution) => product * contribution.outputFactor, 1);
    if (!Number.isFinite(outputFactor) || outputFactor <= 0 ||
        contributions.some(contribution => !Number.isFinite(contribution.outputFactor))) {
        return { valid: false, reason: "non-finite-result" };
    }
    const requestedStrategies = Array.isArray(input.distractorStrategies)
        ? input.distractorStrategies
        : [
            "ignore-exponent", "reverse-exponent", "ignore-first-change",
            "apply-first-change-only", "double-exponent", "halve-exponent",
            "assume-no-change", "ignore-direct-factors", "ignore-inverse-factors"
        ];
    const supportedStrategies = new Set([
        "ignore-exponent", "reverse-exponent", "ignore-first-change", "apply-first-change-only",
        "double-exponent", "halve-exponent", "assume-no-change", "ignore-direct-factors",
        "ignore-inverse-factors"
    ]);
    const distractors = [];
    const seenFactors = [outputFactor];
    for (const strategy of requestedStrategies) {
        if (!supportedStrategies.has(strategy))
            continue;
        const candidate = calculateFactor(factors, changesById, strategy);
        if (!Number.isFinite(candidate) || candidate <= 0 ||
            seenFactors.some(value => approximatelyEqual(value, candidate, tolerance)))
            continue;
        seenFactors.push(candidate);
        const diagnostics = {
            "ignore-exponent": "Treats every input exponent as one.",
            "reverse-exponent": "Reverses direct and inverse dependence.",
            "ignore-first-change": "Drops the first changed independent quantity.",
            "apply-first-change-only": "Drops later changed independent quantities.",
            "double-exponent": "Doubles the law's exponent values.",
            "halve-exponent": "Halves the law's exponent values.",
            "assume-no-change": "Assumes the dependent quantity is unaffected.",
            "ignore-direct-factors": "Omits quantities with direct proportional influence.",
            "ignore-inverse-factors": "Omits quantities with inverse proportional influence."
        };
        const derivations = {
            "ignore-exponent": "Substitute each input factor directly without applying its exponent.",
            "reverse-exponent": "Negate every exponent before applying the input factor.",
            "ignore-first-change": "Set the first changed input factor to one.",
            "apply-first-change-only": "Apply the first changed input and hold all later inputs constant.",
            "double-exponent": "Multiply every law exponent by two.",
            "halve-exponent": "Divide every law exponent by two.",
            "assume-no-change": "Return an output ratio of one regardless of input changes.",
            "ignore-direct-factors": "Remove factors whose exponents are positive.",
            "ignore-inverse-factors": "Remove factors whose exponents are negative."
        };
        distractors.push(Object.freeze({
            id: "distractor:" + strategy,
            strategy,
            outputFactor: candidate,
            diagnostic: diagnostics[strategy],
            derivation: derivations[strategy]
        }));
    }
    return Object.freeze({
        valid: true,
        outputFactor,
        trend: classifyTrend(outputFactor, tolerance),
        contributions: Object.freeze(contributions),
        distractors: Object.freeze(distractors)
    });
}
export function formatProportionalityFactor(factor, tolerance = 1e-12) {
    if (!Number.isFinite(factor) || factor <= 0)
        throw new RangeError("A proportionality output factor must be finite and positive.");
    if (approximatelyEqual(factor, 1, tolerance))
        return "remains unchanged";
    const formatted = Number(factor.toPrecision(8)).toString();
    return (factor > 1 ? "increases to " : "decreases to ") + formatted + "× its original value";
}
export function buildProportionalityChoices(evaluation, tolerance = 1e-12) {
    if (!evaluation || evaluation.valid !== true)
        throw new TypeError("A valid proportionality evaluation is required.");
    const correctChoiceId = "correct:proportionality";
    const choices = [{
            id: correctChoiceId,
            text: formatProportionalityFactor(evaluation.outputFactor, tolerance),
            role: "correct",
            outputFactor: evaluation.outputFactor
        }];
    const seenLabels = new Set([choices[0]?.text ?? ""]);
    for (const distractor of evaluation.distractors) {
        const text = formatProportionalityFactor(distractor.outputFactor, tolerance);
        if (seenLabels.has(text))
            continue;
        seenLabels.add(text);
        choices.push({
            id: distractor.id,
            text,
            role: "distractor",
            outputFactor: distractor.outputFactor,
            misconceptionId: distractor.strategy,
            diagnostic: distractor.diagnostic,
            derivation: distractor.derivation
        });
        if (choices.length === 4)
            break;
    }
    return Object.freeze({
        choices: Object.freeze(choices.map(choice => Object.freeze(choice))),
        correctChoiceId,
        complete: choices.length === 4
    });
}
/** Adapts a complete proportionality template into the shared assessment MCQ contract. */
export function createProportionalityResponseSpec(evaluation, tolerance = 1e-12) {
    const choiceSet = buildProportionalityChoices(evaluation, tolerance);
    if (!choiceSet.complete)
        return null;
    return Object.freeze({
        kind: "single-choice",
        choices: Object.freeze(choiceSet.choices.map(choice => choice.role === "correct"
            ? Object.freeze({ id: choice.id, text: choice.text, role: "correct" })
            : Object.freeze({
                id: choice.id,
                text: choice.text,
                role: "distractor",
                distractor: Object.freeze({
                    id: choice.id,
                    text: choice.text,
                    misconceptionId: choice.misconceptionId ?? "unspecified",
                    diagnostic: choice.diagnostic ?? "Misconception model did not provide a diagnostic.",
                    derivation: choice.derivation ?? "Misconception model did not provide a derivation."
                })
            }))),
        correctChoiceId: choiceSet.correctChoiceId
    });
}
