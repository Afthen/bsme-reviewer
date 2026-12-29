import type { EquationEntityLike } from "../knowledge/equation.js";
import type { VariableDatabase } from "../../cas/algebra.js";
import type {
    LearnerAvailableDerivationInput, LearnerDerivation, ProblemStep, ProblemSystem
} from "../problem/problem_types.js";
import type { DerivationDefinition } from "../knowledge/relation_builder.js";

/**
  * Learner-visible knowledge projection for multi-step derivations.
  *
  * Ground truth is not learner knowledge. Only givens and explicitly answered
  * steps may be numerically substituted into an instructional derivation.
  */
import { isolateVariable } from "../../cas/algebra.js";
import { buildAlignedDerivationWithAnalysis } from "../knowledge/derivation.js";
import { getUnitAtomBag } from "../../cas/units/index.js";

function activeRelation(relation: EquationEntityLike | null | undefined, system: ProblemSystem): EquationEntityLike | null {
    if (!relation) return null;
    const systemMode = system?.sys;
    const variant = systemMode ? relation.variants?.[systemMode] : undefined;
    return variant ? { ...relation, ...variant } : relation;
}

function relationNodes(relation: EquationEntityLike | null | undefined, system: ProblemSystem): readonly string[] {
    return activeRelation(relation, system)?.nodes || [];
}

function hasKnownUnitFrames(candidate: LearnerDerivation, system: ProblemSystem, varsDb: VariableDatabase): boolean {
    const nodes = [...new Set(candidate.nodes || [candidate.targetVar])];
    for (const key of nodes) {
        const meta = varsDb[key] || {};
        const sourceUnit = system?._u?.[key] || meta.unit || "";
        const requiredUnit = candidate.requiredUnits?.[key] || "";
        if (!sourceUnit) return false;
        if (getUnitAtomBag(sourceUnit, meta.dimension).isUnknown) return false;
        if (requiredUnit && getUnitAtomBag(requiredUnit, meta.dimension).isUnknown) return false;
    }
    return true;
}

/**
  * Find an equation that derives targetVar exclusively from demonstrated
  * knowledge. Prefer the step's own equation, then use a deterministic
  * alternative relation when it avoids an unanswered prerequisite.
  */
export function findLearnerAvailableDerivation({
    step,
    knownVariables = [],
    relations = [],
    varsDb = {},
    system = {},
    excludedConversionFactors = [],
    excludedEquationIds = []
} : LearnerAvailableDerivationInput = {}): LearnerDerivation | null {
    if (!step?.targetVar) return null;
    const known = new Set(knownVariables);
    known.delete(step.targetVar);
    const candidates = relations
        .filter(relation => relation && relationNodes(relation, system).includes(step.targetVar))
        .map((relation): LearnerDerivation | null => {
            if (excludedEquationIds.includes(relation.id)) return null;
            const variant = activeRelation(relation, system);
            if (!variant) return null;
            const nodes = variant.nodes || [];
            const unknown = nodes.filter(node => !known.has(node));
            if (unknown.length !== 1 || unknown[0] !== step.targetVar) return null;
            const baseFormula = variant.baseFormula || relation.baseFormula || "";
            const isolated = isolateVariable(baseFormula, step.targetVar, varsDb);
            if (!isolated.success) return null;

            const derivation = variant.derivation || relation.derivation || undefined;
            const candidate = {
                id: relation.id,
                eqId: relation.id,
                masteryId: relation.masteryId || relation.id,
                targetVar: step.targetVar,
                ...(typeof step.expectedVal === "number" ? { expectedVal: step.expectedVal } : {}),
                baseFormula,
                canonicalTex: variant.canonicalTex || relation.canonicalTex || baseFormula,
                rhsExpr: isolated.isolatedRhs,
                equationTex: `${step.targetVar} = ${isolated.isolatedRhs}`,
                ...((variant.requiredUnits || relation.requiredUnits)
          ? { requiredUnits: variant.requiredUnits || relation.requiredUnits }
          : {}),
                nodes,
                ...(derivation ? { derivation } : {}),
                _usesOriginalEquation: relation.id === (step.eqId || step.id),
                conversionScalars: []
            };
            let conversionScalars: number[] = [];
            if (excludedConversionFactors.length > 0) {
                // An empty conversion-scalar list proves avoidance only when every
                // operand and the target have a recognized unit frame. Missing or
                // unknown units make the renderer unable to establish that invariant.
                if (!hasKnownUnitFrames(candidate, system, varsDb)) return null;
                try {
                    conversionScalars = buildAlignedDerivationWithAnalysis(
                        candidate,
                        system,
                        [],
                        varsDb,
                        relations
                    ).conversionScalars || [];
                } catch {
                    // An alternative is only acceptable when the same renderer used by
                    // the visible derivation can prove it avoids each explicitly flagged factor.
                    return null;
                }
                const usesExcludedFactor = conversionScalars.some(value =>
                    excludedConversionFactors.some(excluded =>
                        Number.isFinite(excluded) &&
                        Math.abs(value - excluded) <= Math.max(1e-9, Math.abs(excluded) * 1e-6)
                    )
                );
                if (usesExcludedFactor) return null;
            }
            return { ...candidate, conversionScalars };

        })
        .filter((candidate): candidate is LearnerDerivation => candidate !== null)
        .sort((a, b) =>
            Number(b._usesOriginalEquation) - Number(a._usesOriginalEquation) ||
            a.nodes.length - b.nodes.length ||
            a.id.localeCompare(b.id)
        );
    return candidates[0] ?? null;
}


/**
  * Select only the equation-derivation graph that belongs to the learner-safe
  * relation. Never leave the generated/original graph visible when an
  * independent relation has replaced it for this learner state.
  */
export function getLearnerVisibleEquationDerivation(step: ProblemStep | null | undefined, learnerDerivation: LearnerDerivation | null | undefined): DerivationDefinition | null {
    if (!step) return null;
    const originalId = step.eqId || step.id;
    if (learnerDerivation && learnerDerivation.id !== originalId) {
        return learnerDerivation.derivation || null;
    }
    return step.derivation || null;
}

/** Return transitive unsatisfied prerequisites from the generated solution DAG. */
export function getUnansweredPrerequisiteSteps(step: ProblemStep | null | undefined, allSteps: readonly ProblemStep[] = [], knownVariables: Iterable<string> = []): ProblemStep[] {
    if (!step) return [];
    const known = new Set(knownVariables);
    const byIndex = new Map<number, ProblemStep>();
    for (const item of allSteps) if (typeof item.stepIdx === "number") byIndex.set(item.stepIdx, item);
    const visited = new Set();
    const pending = [...(step.parentIndices || [])];
    const ancestors: ProblemStep[] = [];
    while (pending.length) {
        const index = pending.pop();
        if (index === undefined || visited.has(index)) continue;
        visited.add(index);
        const ancestor = byIndex.get(index);
        if (!ancestor) continue;
        pending.push(...(ancestor.parentIndices || []));
        if (!known.has(ancestor.targetVar)) ancestors.push(ancestor);
    }
    return ancestors.sort((a, b) => (a.stepIdx ?? 0) - (b.stepIdx ?? 0));
}

/**
  * Build the only numeric state allowed in a learner-facing derivation.
  * Unknown solved values are deliberately removed; display metadata remains.
  */
export function projectLearnerKnowledge({
    system = {},
    varsDb = {},
    knownVariables = []
} : { readonly system?: ProblemSystem; readonly varsDb?: VariableDatabase; readonly knownVariables?: Iterable<string> } = {}): ProblemSystem {
    const known = new Set(knownVariables);
    const projected = { ...system };
    for (const key of Object.keys(varsDb)) {
        if (!known.has(key)) delete projected[key];
    }
    return projected;
}

/**
  * A correct downstream result can infer one omitted direct prerequisite only
  * when exactly one direct parent remains unproven. Multiple unknown parents
  * are deliberately not auto-credited because the result cannot distinguish
  * which intermediate values the learner actually established.
  */

/**
  * Infer only the unique unanswered prerequisite chain implied by a correct
  * downstream answer. Stop as soon as an ancestor has an independent route or
  * the next dependency branches/has ambiguous missing data.
  */
export function getInferablePrerequisiteChain({
    step,
    allSteps = [],
    knownVariables = [],
    relations = [],
    varsDb = {},
    system = {}
}: { readonly step?: ProblemStep | null; readonly allSteps?: readonly ProblemStep[]; readonly knownVariables?: Iterable<string>; readonly relations?: readonly EquationEntityLike[]; readonly varsDb?: VariableDatabase; readonly system?: ProblemSystem } = {}): ProblemStep[] {
    const known = new Set(knownVariables);
    const inferred: ProblemStep[] = [];
    const visited = new Set();
    if (step && Number.isSafeInteger(step.stepIdx)) visited.add(step.stepIdx);
    let current: ProblemStep | null | undefined = step;
    while (current) {
        const independent = findLearnerAvailableDerivation({
            step: current,
            knownVariables: known,
            relations,
            varsDb,
            system
        });
        if (independent) break;
        const parent = getSingleUnansweredParentStep(current, allSteps, known);
        if (!parent) break;
        if (visited.has(parent.stepIdx)) return [];
        visited.add(parent.stepIdx);
        inferred.push(parent);
        known.add(parent.targetVar);
        current = parent;
    }
    return inferred;
}

export function getSingleUnansweredParentStep(step: ProblemStep | null | undefined, allSteps: readonly ProblemStep[] = [], knownVariables: Iterable<string> = []): ProblemStep | null {
    if (!step || !Array.isArray(step.parentIndices)) return null;
    const known = new Set(knownVariables);
    const byIndex = new Map<number, ProblemStep>();
    for (const item of allSteps) if (typeof item.stepIdx === "number") byIndex.set(item.stepIdx, item);
    const unresolved = [...new Set(step.parentIndices)]
        .map(index => byIndex.get(index))
        .filter((parent): parent is ProblemStep => Boolean(parent && !known.has(parent.targetVar)));
    return unresolved.length === 1 ? (unresolved[0] ?? null) : null;
}
