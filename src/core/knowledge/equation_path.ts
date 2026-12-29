import type { EquationEntityLike, EquationVariantLike } from "@core/knowledge/equation.js";
import type { VariableDatabase } from "@cas/algebra.js";
import type {
    DerivationProducer, DerivationTrace, EquationPathInput, EquationPathResult,
    EquationPathStep, EquationSelectionAssessment, EquationSelectionExercise,
    EquationSelectionFrontier, GeneratedProblem
} from "@core/problem/problem_types.js";

interface ActiveEquationRelation {
    readonly variant: EquationVariantLike | null;
    readonly nodes: string[];
    readonly baseFormula: string;
}

interface EquationChoiceInput extends EquationPathInput {
    readonly equationId?: string;
    readonly targetVar?: string;
}

/**
  * Pure equation-path validation for Study's equation-selection activity.
  *
  * This module validates symbolic dependency paths only. It never evaluates
  * numerical values, reads UI state, or writes mastery evidence.
  */
import { isolateVariable } from "@cas/algebra.js";

function canIsolate(formula: string, variable: string, varsDb: VariableDatabase): boolean {
    try { return isolateVariable(formula, variable, varsDb).success; }
    catch { return false; }
}

function activeRelation(relation: EquationEntityLike | null | undefined, systemMode: string | null | undefined): ActiveEquationRelation {
    const variant = (relation?.variants && systemMode
        ? relation.variants[systemMode]
        : null) ?? null;
    const nodes = Array.isArray(variant?.nodes)
        ? variant.nodes
        : (Array.isArray(relation?.nodes) ? relation.nodes : []);
    const baseFormula = variant?.baseFormula ||
        relation?.baseFormula ||
        (relation?.canonical
            ? `${relation.canonical.lhs} = ${relation.canonical.rhs}`
            : "");
    return { variant, nodes: [...new Set(nodes)], baseFormula };
}

export function getEquationSelectionCandidates(relations: readonly EquationEntityLike[] = [], systemMode: string | null = null, varsDb: VariableDatabase = {}): EquationEntityLike[] {
    return (Array.isArray(relations) ? relations : []).filter(relation => {
        const active = activeRelation(relation, systemMode);
        if (!relation?.id || relation.solverCapable === false || relation.mastery === false ||
                active.nodes.length < 2 || !active.baseFormula) return false;
        return active.nodes.some(target => canIsolate(active.baseFormula, target, varsDb));
    });
}

/**
  * Validate an ordered sequence of relation IDs from explicit givens to goals.
  *
  * A valid path may differ from the generator's reference path. Each selected
  * relation must derive exactly one previously unknown variable. Completion
  * additionally requires every selected relation to belong to the reverse
  * dependency closure of the requested target(s).
  */
/**
  * Build the learner-facing equation-selection payload from a generated problem.
  * Numeric system values, reference solution steps, and answer values are
  * deliberately omitted; only explicit givens, terminal goals, and eligible
  * symbolic relations are returned.
  */
export function buildEquationSelectionExercise(problem: GeneratedProblem): EquationSelectionExercise {
    if (!problem || typeof problem.topicId !== "string" ||
            !Array.isArray(problem.givens) || !problem.varsDb ||
            !Array.isArray(problem.solverRelations)) {
        throw new TypeError("A complete generated problem is required for equation selection.");
    }
    const targets = Array.isArray(problem.targets)
        ? [...problem.targets]
        : (typeof problem.goalVar === "string" ? [problem.goalVar] : []);
    if (targets.length === 0 || targets.some(target => problem.givens.includes(target))) {
        throw new TypeError("The generated problem must expose an explicit terminal goal outside its givens.");
    }
    const systemMode = problem.system?.sys || null;
    const exercise = {
        topicId: problem.topicId,
        systemMode,
        givens: [...problem.givens],
        targets,
        relations: getEquationSelectionCandidates(problem.solverRelations, systemMode, problem.varsDb),
        varsDb: problem.varsDb
    };
    const frontier = getEquationSelectionFrontier(exercise);
    if (!frontier.validPrefix || !frontier.targetReachable) {
        throw new TypeError("The generated problem target has no valid isolatable derivation path from its givens.");
    }
    return exercise;
}

/**
  * Return the currently selectable frontier of a dependency DAG.
  *
  * Reverse dependency closure starts at the requested targets and walks
  * backward through isolatable relations. The live frontier then contains
  * only relations that (a) derive exactly one currently unknown variable and
  * (b) derive a variable in that target closure. This keeps unrelated but
  * locally applicable equations from becoming dead-end choices.
  */
function buildReachableDerivationIndex({ givens = [], relations = [], systemMode = null, varsDb = {} }: EquationPathInput = {}): { depths: Map<string, number>; producers: Map<string, DerivationProducer[]> } {
    const depths = new Map<string, number>([...new Set(givens)].map(variable => [variable, 0]));
    const relationList = relations ?? [];

    // Compute reachability/minimum depth independently from producer retention.
    // Depth is a reachability aid, not a policy for hiding longer valid routes.
    let changed = true;
    while (changed) {
        changed = false;
        for (const relation of relationList) {
            const active = activeRelation(relation, systemMode);
            if (!relation?.id || relation.solverCapable === false || relation.mastery === false ||
                    active.nodes.length < 2 || !active.baseFormula) continue;

            for (const outputVariable of active.nodes) {
                if (!canIsolate(active.baseFormula, outputVariable, varsDb)) continue;
                const inputVariables = active.nodes.filter(variable => variable !== outputVariable);
                if (!inputVariables.every(variable => depths.has(variable))) continue;

                const inputDepths = inputVariables.map(variable => depths.get(variable)).filter((depth): depth is number => typeof depth === "number");
                if (inputDepths.length !== inputVariables.length) continue;
                const candidateDepth = 1 + Math.max(...inputDepths);
                const existingDepth = depths.get(outputVariable);
                if (existingDepth === undefined || candidateDepth < existingDepth) {
                    depths.set(outputVariable, candidateDepth);
                    changed = true;
                }
            }
        }
    }

    // Retain every producer whose prerequisites are reachable, not only those
    // tied for minimum depth. A longer acyclic derivation is still a valid
    // learner route and must not be rejected just because a shorter route exists.
    const producers = new Map<string, DerivationProducer[]>();
    for (const relation of relationList) {
        const active = activeRelation(relation, systemMode);
        if (!relation?.id || relation.solverCapable === false || relation.mastery === false ||
                active.nodes.length < 2 || !active.baseFormula) continue;

        for (const outputVariable of active.nodes) {
            if (!canIsolate(active.baseFormula, outputVariable, varsDb)) continue;
            const inputVariables = active.nodes.filter(variable => variable !== outputVariable);
            if (!inputVariables.every(variable => depths.has(variable))) continue;

            const producer = {
                equationId: relation.id,
                outputVariable,
                inputVariables,
                depth: 1 + Math.max(...inputVariables.map(variable => depths.get(variable) ?? 0))
            };
            const alternatives = producers.get(outputVariable) ?? [];
            if (!alternatives.some(item => item.equationId === producer.equationId)) {
                alternatives.push(producer);
                producers.set(outputVariable, alternatives);
            }
        }
    }

    return { depths, producers };
}

/**
  * Return the target-rooted, currently applicable frontier of a derivation DAG.
  *
  * Reachability depth only establishes that a variable can be derived. The
  * reverse trace retains every acyclic producer route, including longer
  * alternatives, while rejecting circular dependencies that become reachable
  * only because another route happens to make their outputs available.
  */
export function getEquationSelectionFrontier({
    givens = [],
    targets = [],
    selectedEquationIds = [],
    relations = [],
    systemMode = null,
    varsDb = {}
} : EquationPathInput = {}): EquationSelectionFrontier {
    const targetList = Array.isArray(targets) ? [...targets] : (typeof targets === "string" && targets ? [targets] : []);
    const path = validateEquationPath({
        givens, targets, selectedEquationIds, relations, systemMode, varsDb
    });
    if (path.status !== "incomplete" && path.status !== "complete") {
        return {
            validPrefix: false,
            targetReachable: false,
            knownVariables: [...(Array.isArray(givens) ? givens : [])],
            requiredVariables: [],
            availableEquationIds: [],
            lockedReasons: {}
        };
    }
    if (path.complete) {
        return {
            validPrefix: true,
            targetReachable: true,
            knownVariables: [...path.knownVariables],
            requiredVariables: [...new Set(targetList)],
            availableEquationIds: [],
            lockedReasons: {}
        };
    }

    const known = new Set<string>(path.knownVariables);
    const derivations = buildReachableDerivationIndex({
        givens: [...known], relations, systemMode, varsDb
    });
    const targetReachable = targetList.every(target => derivations.depths.has(target));
    const requiredVariables = new Set<string>();
    const relevantProducerKeys = new Set<string>();
    const traceMemo = new Map<string, DerivationTrace>();

    // Return only producers with a complete acyclic prerequisite trace back to
    // the current known set. Memoization is path-sensitive so one branch cannot
    // accidentally hide a valid alternative in another branch. Failed/circular
    // branches contribute neither variables nor equations to the target closure.
    const traceRequired = (variable: string, ancestors: ReadonlySet<string> = new Set()): DerivationTrace => {
        if (known.has(variable)) {
            return { reachable: true, producerKeys: new Set(), requiredVariables: new Set([variable]) };
        }
        if (ancestors.has(variable)) {
            return { reachable: false, producerKeys: new Set(), requiredVariables: new Set() };
        }

        const ancestorKey = [...ancestors].sort().join("\u0001");
        const memoKey = variable + "\u0000" + ancestorKey;
        const cachedTrace = traceMemo.get(memoKey);
        if (cachedTrace) return cachedTrace;

        const nextAncestors = new Set(ancestors);
        nextAncestors.add(variable);
        const validOptions: Array<{ producerKeys: Set<string>; requiredVariables: Set<string> }> = [];

        for (const producer of derivations.producers.get(variable) || []) {
            if (producer.inputVariables.some(input => nextAncestors.has(input))) continue;
            const inputTraces = producer.inputVariables.map(input => traceRequired(input, nextAncestors));
            if (!inputTraces.every(trace => trace.reachable)) continue;

            const producerKeys = new Set([
                producer.equationId + "\u0000" + producer.outputVariable
            ]);
            const pathVariables = new Set([variable]);
            for (const trace of inputTraces) {
                trace.producerKeys.forEach(key => producerKeys.add(key));
                trace.requiredVariables.forEach(key => pathVariables.add(key));
            }
            validOptions.push({ producerKeys, requiredVariables: pathVariables });
        }

        const producerKeys = new Set<string>();
        const pathVariables = new Set<string>();
        validOptions.forEach(option => {
            option.producerKeys.forEach(key => producerKeys.add(key));
            option.requiredVariables.forEach(key => pathVariables.add(key));
        });
        const result = {
            reachable: validOptions.length > 0,
            producerKeys,
            requiredVariables: pathVariables
        };
        traceMemo.set(memoKey, result);
        return result;
    };

    const targetTraces: DerivationTrace[] = targetList.map(target => traceRequired(target));
    const targetHasAcyclicPath = targetTraces.every(trace => trace.reachable);
    targetTraces.forEach(trace => {
        if (!trace.reachable) return;
        trace.producerKeys.forEach(key => relevantProducerKeys.add(key));
        trace.requiredVariables.forEach(key => requiredVariables.add(key));
    });

    const allProducers = [...derivations.producers.values()].flat();
    const selected = new Set<string>(selectedEquationIds);
    const availableEquationIds: string[] = [];
    const lockedReasons: Record<string, string> = {};
    for (const relation of Array.isArray(relations) ? relations : []) {
        if (!relation?.id || selected.has(relation.id)) continue;
        const relevantProducers = allProducers.filter(producer =>
            producer.equationId === relation.id &&
            relevantProducerKeys.has(producer.equationId + "\u0000" + producer.outputVariable)
        );
        const applicable = relevantProducers.some(producer =>
            !known.has(producer.outputVariable) &&
            producer.inputVariables.every(variable => known.has(variable))
        );

        if (applicable) {
            availableEquationIds.push(relation.id);
        } else if (relevantProducers.length > 0) {
            const unresolvedOutputs = relevantProducers.filter(producer => !known.has(producer.outputVariable));
            lockedReasons[relation.id] = unresolvedOutputs.length === 0
                ? "no_new_variable"
                : "prerequisite_not_determined";
        } else {
            const active = activeRelation(relation, systemMode);
            const unknown = active.nodes.filter(variable => !known.has(variable));
            lockedReasons[relation.id] = unknown.length === 0
                ? "no_new_variable"
                : "not_on_target_path";
        }
    }

    return {
        validPrefix: true,
        targetReachable: targetReachable && targetHasAcyclicPath,
        knownVariables: [...known],
        requiredVariables: [...requiredVariables],
        availableEquationIds,
        lockedReasons
    };
}
export function assessEquationChoice({
    givens = [],
    targets = [],
    selectedEquationIds = [],
    equationId,
    targetVar,
    relations = [],
    systemMode = null,
    varsDb = {}
} : EquationChoiceInput = {}): EquationSelectionAssessment {
    const relationList = relations ?? [];
    if (typeof equationId !== "string" || !equationId) {
        return { valid: false, reason: "unknown_equation" };
    }
    if (typeof targetVar !== "string" || !targetVar) {
        return { valid: false, reason: "invalid_output_variable", equationId };
    }
    const relation = relationList.find(item => item?.id === equationId);
    if (!relation) {
        return { valid: false, reason: "unknown_equation", equationId };
    }

    const frontier = getEquationSelectionFrontier({
        givens, targets, selectedEquationIds, relations: relationList, systemMode, varsDb
    });
    if (!frontier.validPrefix) {
        return { valid: false, reason: "invalid_prefix", equationId };
    }
    if (selectedEquationIds.includes(equationId)) {
        return { valid: false, reason: "equation_already_used", equationId };
    }

    const active = activeRelation(relation, systemMode);
    if (relation.solverCapable === false || relation.mastery === false ||
            active.nodes.length < 2 || !active.baseFormula) {
        return { valid: false, reason: "ineligible_relation", equationId };
    }
    if (!active.nodes.includes(targetVar)) {
        return { valid: false, reason: "invalid_output_variable", equationId, targetVar };
    }

    const known = new Set(frontier.knownVariables);
    // A learner may propose any variable in the equation, but the assessment
    // boundary must remain categorical: never return the unresolved set or a
    // correct-output alias, because either would disclose answer data.
    if (known.has(targetVar)) {
        return {
            valid: false, reason: "output_already_known", equationId, targetVar,
            knownVariables: [...known]
        };
    }
    const unknownVariables = active.nodes.filter(variable => !known.has(variable));
    if (unknownVariables.length > 1) {
        // Keep the diagnosis categorical; the unresolved variable set contains
        // the correct output and must never cross the assessment boundary.
        return { valid: false, reason: "prerequisites_not_known", equationId, targetVar };
    }
    // targetVar was validated as a member of active.nodes and is not known, so
    // exactly one unknown must be targetVar. Keep a non-revealing guard anyway.
    if (unknownVariables.length !== 1 || unknownVariables[0] !== targetVar) {
        return { valid: false, reason: "invalid_output_variable", equationId, targetVar };
    }
    if (!canIsolate(active.baseFormula, targetVar, varsDb)) {
        return { valid: false, reason: "not_isolatable", equationId, targetVar };
    }
    if (!frontier.requiredVariables.includes(targetVar)) {
        return { valid: false, reason: "not_target_relevant", equationId, targetVar };
    }

    const path = validateEquationPath({
        givens,
        targets,
        selectedEquationIds: [...selectedEquationIds, equationId],
        relations: relationList,
        systemMode,
        varsDb
    });
    if (path.status !== "incomplete" && path.status !== "complete") {
        // The path validator may contain unresolved-variable identities. Expose
        // only its categorical reason across the learner assessment boundary.
        return { valid: false, reason: path.reason || "invalid_path", equationId, targetVar };
    }
    return {
        valid: true,
        reason: null,
        equationId,
        targetVar,
        inputVariables: active.nodes.filter(variable => variable !== targetVar),
        knownVariables: [...known],
        path
    };
}

export function validateEquationPath({
    givens = [],
    targets = [],
    selectedEquationIds = [],
    relations = [],
    systemMode = null,
    varsDb = {}
} : EquationPathInput = {}): EquationPathResult {
    const givenList = Array.isArray(givens) ? [...new Set(givens)] : [];
    const targetList = Array.isArray(targets)
        ? [...new Set(targets)]
        : (typeof targets === "string" && targets ? [targets] : []);
    const selected = Array.isArray(selectedEquationIds) ? selectedEquationIds : [];
    const relationList = relations ?? [];

    if (givenList.length !== givens.length ||
            targetList.length === 0 ||
            selected.some(id => typeof id !== "string" || !id)) {
        return { status: "invalid-input", valid: false, complete: false, reason: "invalid_input" };
    }
    if (targetList.some(target => givenList.includes(target))) {
        return { status: "invalid-input", valid: false, complete: false, reason: "target_is_given" };
    }

    const relationById = new Map<string, EquationEntityLike>();
    for (const relation of relationList) {
        if (!relation?.id || relationById.has(relation.id)) {
            return { status: "invalid-relations", valid: false, complete: false, reason: "duplicate_or_missing_relation_id" };
        }
        relationById.set(relation.id, relation);
    }

    const known = new Set(givenList);
    const producedBy = new Map<string, EquationPathStep>();
    const acceptedSteps: EquationPathStep[] = [];
    const seen = new Set<string>();

    for (let index = 0; index < selected.length; index++) {
        const equationId = selected[index];
        if (seen.has(equationId)) {
            return { status: "invalid", valid: false, complete: false, reason: "duplicate_equation", equationId, index };
        }
        seen.add(equationId);
        const relation = relationById.get(equationId);
        if (!relation) {
            return { status: "invalid", valid: false, complete: false, reason: "unknown_equation", equationId, index };
        }

        const active = activeRelation(relation, systemMode);
        if (relation.solverCapable === false || relation.mastery === false ||
                active.nodes.length < 2 || !active.baseFormula) {
            return { status: "invalid", valid: false, complete: false, reason: "ineligible_relation", equationId, index };
        }
        const unknowns = active.nodes.filter(node => !known.has(node));
        if (unknowns.length !== 1) {
            return {
                status: "invalid",
                valid: false,
                complete: false,
                reason: unknowns.length === 0 ? "redundant_equation" : "not_yet_applicable",
                equationId,
                index,
                unknownVariables: unknowns
            };
        }

        const targetVar = unknowns[0];
        if (!targetVar) return { status: "invalid", valid: false, complete: false, reason: "not_yet_applicable", equationId, index, unknownVariables: unknowns };
        if (!canIsolate(active.baseFormula, targetVar, varsDb)) {
            return { status: "invalid", valid: false, complete: false, reason: "not_isolatable", equationId, index, targetVar };
        }

        const inputVars = active.nodes.filter(node => node !== targetVar);
        const step = {
            equationId,
            masteryId: relation.masteryId || relation.id,
            targetVar,
            inputVars
        };
        acceptedSteps.push(step);
        producedBy.set(targetVar, step);
        known.add(targetVar);
    }

    const missingTargets = targetList.filter(target => !known.has(target));
    if (missingTargets.length > 0) {
        return {
            status: "incomplete",
            valid: false,
            complete: false,
            reason: "target_unreachable",
            missingTargets,
            knownVariables: [...known],
            steps: acceptedSteps
        };
    }

    const requiredEquationIds = new Set();
    const tracedVariables = new Set();
    const traceVariable = (variable: string): void => {
        if (tracedVariables.has(variable)) return;
        tracedVariables.add(variable);
        const producer = producedBy.get(variable);
        if (!producer) return;
        requiredEquationIds.add(producer.equationId);
        producer.inputVars.forEach(traceVariable);
    };
    targetList.forEach(traceVariable);

    const irrelevantEquationIds = acceptedSteps
        .filter(step => !requiredEquationIds.has(step.equationId))
        .map(step => step.equationId);
    if (irrelevantEquationIds.length > 0) {
        return {
            status: "invalid",
            valid: false,
            complete: false,
            reason: "irrelevant_equation",
            irrelevantEquationIds,
            knownVariables: [...known],
            steps: acceptedSteps
        };
    }

    return {
        status: "complete",
        valid: true,
        complete: true,
        reason: null,
        knownVariables: [...known],
        steps: acceptedSteps,
        contributingEquationIds: acceptedSteps.map(step => step.equationId),
        contributingMasteryIds: acceptedSteps.map(step => step.masteryId)
    };
}
