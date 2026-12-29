/**
 * src/core/knowledge/graph_solver.js
 * Formulas-as-Nodes / Variables-as-Edges Solver Engine.
 * Dynamically resolves SI/US variants and requiredUnits contracts.
 */
import { isolateVariable } from "@cas/algebra.js";
import { getSolverRelations } from "@core/knowledge/equation.js";
import { FADING_THRESHOLD, phi } from "@mastery/constants.js";
export function solveDAG(givensArray, S, relations = [], varsDb = {}, getMastery = () => 0) {
    const known = new Set(givensArray);
    const steps = [];
    const usedEquations = new Set();
    const producedBy = {};
    let keepPropagating = true;
    // COMPLEXITY-AWARE SORTING: 
    // We prioritize relations that lead to higher-difficulty algebraic structures 
    // to ensure the engine explores the most challenging paths first.
    const sortedRelations = [...getSolverRelations(relations, varsDb)].sort((a, b) => {
        const getDiff = (r) => {
            const variant = (r.variants && S.sys && r.variants[S.sys]) ? r.variants[S.sys] ?? null : null;
            const nodes = variant?.nodes || r.nodes;
            // Heuristic: More nodes + higher mastery requirement = higher priority for unrolling
            return (nodes?.length || 0) + (getMastery(r) * 2);
        };
        return getDiff(b) - getDiff(a);
    });
    while (keepPropagating) {
        keepPropagating = false;
        for (const eq of sortedRelations) {
            if (usedEquations.has(eq.id))
                continue;
            const activeVariant = (eq.variants && S.sys && eq.variants[S.sys]) ? eq.variants[S.sys] ?? null : null;
            const eqNodes = activeVariant?.nodes || eq.nodes || [];
            const unknowns = eqNodes.filter(n => !known.has(n));
            if (unknowns.length === 1) {
                const targetVar = unknowns[0];
                if (!targetVar)
                    continue;
                const inputVars = eqNodes.filter(n => n !== targetVar);
                const baseFormula = activeVariant?.baseFormula || eq.baseFormula || (eq.canonical ? `${eq.canonical.lhs} = ${eq.canonical.rhs}` : "");
                const canonicalTex = activeVariant?.canonicalTex || eq.canonicalTex || eq.canonical?.tex || eq.baseFormula || baseFormula;
                const requiredUnits = activeVariant?.requiredUnits || activeVariant?.unitContract?.units || eq.requiredUnits || eq.unitContract?.units || null;
                const isolated = isolateVariable(baseFormula, targetVar, varsDb);
                if (!isolated.success) {
                    continue; // The AST naturally rejects non-invertible math
                }
                const expectedVal = S[targetVar];
                const constraints = activeVariant?.constraints ??
                    (Array.isArray(eq.constraints) ? eq.constraints : []);
                const parentIndices = inputVars.map(v => producedBy[v]).filter((idx) => idx !== undefined);
                const ancestorSet = new Set();
                function traceAncestors(pIdx) {
                    ancestorSet.add(pIdx);
                    const pStep = steps[pIdx];
                    if (pStep && pStep.parentIndices) {
                        pStep.parentIndices.forEach(gpIdx => traceAncestors(gpIdx));
                    }
                }
                parentIndices.forEach(pIdx => traceAncestors(pIdx));
                const stepIdx = steps.length;
                steps.push({
                    stepIdx,
                    type: "single",
                    targetVar,
                    id: eq.id,
                    eqId: eq.id,
                    masteryId: eq.masteryId || eq.id,
                    principle: eq.principle || null,
                    application: eq.application || null,
                    derivation: activeVariant?.derivation ?? eq.derivation ?? null,
                    eqName: eq.name,
                    baseFormula,
                    canonicalTex,
                    requiredUnits,
                    constraints,
                    equationTex: `${targetVar} = ${isolated.isolatedRhs}`,
                    rhsExpr: isolated.isolatedRhs,
                    expectedVal,
                    nodes: eqNodes,
                    parentIndices,
                    ancestorIndices: Array.from(ancestorSet),
                    isFaded: false
                });
                producedBy[targetVar] = stepIdx;
                known.add(targetVar);
                usedEquations.add(eq.id);
                keepPropagating = true;
                break;
            }
        }
    }
    return steps;
}
/**
 * Variant-aware reachability check passing system context S.
 */
export function canSolveTarget(givensArray, targetVar, relations = [], S = {}, varsDb = {}) {
    const steps = solveDAG(givensArray, S, relations, varsDb, () => 0);
    return steps.some(s => s.targetVar === targetVar);
}
/**
 * Prunes solution steps to the goal(s) and activates Golden Ratio cognitive fading.
 * Supports a single goalVar, an array of goals, or topic terminalGoals.
 * Intermediate cycle state points fade when equation mastery >= FADING_THRESHOLD.
 */
export function pruneSolutionPath(steps = [], goalVar = null, getMastery = () => 0, terminalGoals = []) {
    let goalList = [];
    if (Array.isArray(goalVar)) {
        goalList = goalVar.filter(Boolean);
    }
    else if (typeof goalVar === "string" && goalVar) {
        goalList = [goalVar];
    }
    let requiredIndices;
    if (goalList.length === 0) {
        requiredIndices = new Set(steps.map(s => s.stepIdx));
    }
    else {
        requiredIndices = new Set();
        goalList.forEach(g => {
            const idx = steps.findIndex(s => s.targetVar === g);
            const targetStep = idx >= 0 ? steps[idx] : undefined;
            if (targetStep) {
                requiredIndices.add(idx);
                (targetStep.ancestorIndices || []).forEach(aIdx => requiredIndices.add(aIdx));
            }
        });
        if (requiredIndices.size === 0) {
            requiredIndices = new Set(steps.map(s => s.stepIdx));
        }
    }
    const solution = steps.filter(s => requiredIndices.has(s.stepIdx));
    // Terminal goals: never faded. If terminalGoals is provided, use it;
    // otherwise, the final step in the solution represents the terminal goal.
    const lastSolutionStep = solution.at(-1);
    const terminalSet = new Set(Array.isArray(terminalGoals) && terminalGoals.length > 0
        ? terminalGoals
        : (lastSolutionStep ? [lastSolutionStep.targetVar] : []));
    const stepByIndex = new Map(solution.map(step => [step.stepIdx, step]));
    // Determine fading for every required step before tracing any ancestry.
    for (const step of solution) {
        const isTerminal = terminalSet.has(step.targetVar);
        const mId = step.masteryId || step.eqId || step.id;
        const eqObj = {
            id: mId,
            masteryId: mId,
            baseFormula: step.baseFormula,
            principle: step.principle,
            application: step.application
        };
        step.isFaded = !isTerminal && getMastery(eqObj) >= FADING_THRESHOLD;
    }
    // A prerequisite contributes only to a descendant that actually depends on
    // it in this solution DAG. The nearest graph distance determines phi^-d.
    for (const step of solution) {
        const bestDepthByIndex = new Map();
        const stack = (step.parentIndices || []).map(index => ({ index, depth: 1 }));
        while (stack.length > 0) {
            const current = stack.pop();
            if (!current)
                continue;
            const { index, depth } = current;
            const priorDepth = bestDepthByIndex.get(index);
            if (priorDepth !== undefined && priorDepth <= depth)
                continue;
            bestDepthByIndex.set(index, depth);
            const ancestor = stepByIndex.get(index);
            if (!ancestor)
                continue;
            for (const parentIndex of ancestor.parentIndices || []) {
                stack.push({ index: parentIndex, depth: depth + 1 });
            }
        }
        const depthByMasteryId = new Map();
        for (const [index, depth] of bestDepthByIndex) {
            const ancestor = stepByIndex.get(index);
            if (!ancestor?.isFaded)
                continue;
            const id = ancestor.masteryId || ancestor.eqId || ancestor.id;
            if (!id)
                continue;
            const currentDepth = depthByMasteryId.get(id);
            if (currentDepth === undefined || depth < currentDepth) {
                depthByMasteryId.set(id, depth);
            }
        }
        step.fadedAncestorFeedback = [...depthByMasteryId.entries()]
            .map(([id, depth]) => ({ id, depth, weight: phi(-depth) }))
            .sort((left, right) => left.depth - right.depth || left.id.localeCompare(right.id));
        step.fadedAncestorEqIds = step.fadedAncestorFeedback.map(entry => entry.id);
    }
    return solution;
}
