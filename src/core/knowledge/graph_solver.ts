/**
 * src/core/knowledge/graph_solver.js
 * Formulas-as-Nodes / Variables-as-Edges Solver Engine.
 * Dynamically resolves SI/US variants and requiredUnits contracts.
 */
import { isolateVariable } from "@cas/algebra.js";
import { getSolverRelations } from "./equation.js";
import { COGNITIVE_FADING_THRESHOLD, ancestorFadeWeight } from "@mastery/constants.js";
import type { VariableDatabase } from "@cas/algebra.js";
import type { EquationEntityLike, EquationVariantLike } from "./equation.js";
import type { DerivationDefinition } from "./relation_builder.js";

export interface SolverState {
  readonly [key: string]: unknown;
  readonly sys?: string;
}
export interface FadedAncestorFeedback {
  readonly id: string;
  readonly depth: number;
  readonly weight: number;
}
export interface SolutionStep {
  stepIdx: number;
  type: "single";
  targetVar: string;
  id: string;
  eqId: string;
  masteryId: string;
  principle: string | null;
  application: string | null;
  derivation: DerivationDefinition | null;
  eqName: string | undefined;
  baseFormula: string;
  canonicalTex: string;
  requiredUnits: Readonly<Record<string, string>> | null;
  constraints: readonly unknown[];
  equationTex: string;
  rhsExpr: string;
  expectedVal: unknown;
  nodes: readonly string[];
  parentIndices: number[];
  ancestorIndices: number[];
  isFaded: boolean;
  fadedAncestorFeedback?: FadedAncestorFeedback[];
  fadedAncestorEqIds?: string[];
}
export type MasteryLookup = (equation: Pick<EquationEntityLike, "id"> & Partial<EquationEntityLike>) => number;

export function solveDAG(
  givensArray: readonly string[],
  S: SolverState,
  relations: readonly EquationEntityLike[] = [],
  varsDb: VariableDatabase = {},
  getMastery: MasteryLookup = () => 0
): SolutionStep[] {
  const known = new Set(givensArray);
  const steps: SolutionStep[] = [];
  const usedEquations = new Set<string>();
  const producedBy: Record<string, number> = {};

  let keepPropagating = true;
  
  // COMPLEXITY-AWARE SORTING: 
  // We prioritize relations that lead to higher-difficulty algebraic structures 
  // to ensure the engine explores the most challenging paths first.
  const sortedRelations = [...getSolverRelations(relations, varsDb)].sort((a, b) => {
    const getDiff = (r: EquationEntityLike): number => {
      const variant: EquationVariantLike | null = (r.variants && S.sys && r.variants[S.sys]) ? r.variants[S.sys] ?? null : null;
      const nodes = variant?.nodes || r.nodes;
      // Heuristic: More nodes + higher mastery requirement = higher priority for unrolling
      return (nodes?.length || 0) + (getMastery(r) * 2);
    };
    return getDiff(b) - getDiff(a);
  });

  while (keepPropagating) {
    keepPropagating = false;
    for (const eq of sortedRelations) {
      if (usedEquations.has(eq.id)) continue;

      const activeVariant: EquationVariantLike | null = (eq.variants && S.sys && eq.variants[S.sys]) ? eq.variants[S.sys] ?? null : null;
      const eqNodes = activeVariant?.nodes || eq.nodes || [];
      const unknowns = eqNodes.filter(n => !known.has(n));

      if (unknowns.length === 1) {
        const targetVar = unknowns[0];
        if (!targetVar) continue;

        const inputVars = eqNodes.filter(n => n !== targetVar);
        const baseFormula = activeVariant?.baseFormula || eq.baseFormula || (eq.canonical ? `${eq.canonical.lhs} = ${eq.canonical.rhs}` : "");
        const canonicalTex = activeVariant?.canonicalTex || eq.canonicalTex || eq.canonical?.tex || eq.baseFormula || baseFormula;
        const requiredUnits = activeVariant?.requiredUnits || activeVariant?.unitContract?.units || eq.requiredUnits || eq.unitContract?.units || null;

        const isolated = isolateVariable(baseFormula, targetVar, varsDb);
        if (!isolated.success) {
          continue; // The AST naturally rejects non-invertible math
        }
        const expectedVal = S[targetVar];
        const constraints: readonly unknown[] = activeVariant?.constraints ??
          (Array.isArray(eq.constraints) ? eq.constraints : []);

        const parentIndices = inputVars.map(v => producedBy[v]).filter((idx): idx is number => idx !== undefined);
        const ancestorSet = new Set<number>();

        function traceAncestors(pIdx: number): void {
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
export function canSolveTarget(
  givensArray: readonly string[],
  targetVar: string,
  relations: readonly EquationEntityLike[] = [],
  S: SolverState = {},
  varsDb: VariableDatabase = {}
): boolean {
  const steps = solveDAG(givensArray, S, relations, varsDb, () => 0);
  return steps.some(s => s.targetVar === targetVar);
}

/**
 * Prunes solution steps to the goal(s) and activates explicit cognitive fading.
 * Supports a single goalVar, an array of goals, or topic terminalGoals.
 * Plain-default rule: intermediate cycle state points fade when equation mastery
 * reaches COGNITIVE_FADING_THRESHOLD (the 0.80 mastery criterion, Bloom 1968).
 */
export function pruneSolutionPath(
  steps: SolutionStep[] = [],
  goalVar: string | readonly string[] | null = null,
  getMastery: MasteryLookup = () => 0,
  terminalGoals: readonly string[] = []
): SolutionStep[] {
  let goalList: string[] = [];
  if (Array.isArray(goalVar)) {
    goalList = goalVar.filter(Boolean);
  } else if (typeof goalVar === "string" && goalVar) {
    goalList = [goalVar];
  }

  let requiredIndices: Set<number>;
  if (goalList.length === 0) {
    requiredIndices = new Set(steps.map(s => s.stepIdx));
  } else {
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
  const terminalSet = new Set<string>(
    Array.isArray(terminalGoals) && terminalGoals.length > 0
      ? terminalGoals
      : (lastSolutionStep ? [lastSolutionStep.targetVar] : [])
  );

  const stepByIndex = new Map<number, SolutionStep>(solution.map(step => [step.stepIdx, step]));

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
    step.isFaded = !isTerminal && getMastery(eqObj) >= COGNITIVE_FADING_THRESHOLD;
  }

  // A prerequisite contributes only to a descendant that actually depends on
  // it in this solution DAG. The nearest graph distance determines the named
  // per-edge fade weight raised to that depth.
  for (const step of solution) {
    const bestDepthByIndex = new Map<number, number>();
    const stack: Array<{ index: number; depth: number }> = (step.parentIndices || []).map(index => ({ index, depth: 1 }));

    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) continue;
      const { index, depth } = current;
      const priorDepth = bestDepthByIndex.get(index);
      if (priorDepth !== undefined && priorDepth <= depth) continue;
      bestDepthByIndex.set(index, depth);

      const ancestor = stepByIndex.get(index);
      if (!ancestor) continue;
      for (const parentIndex of ancestor.parentIndices || []) {
        stack.push({ index: parentIndex, depth: depth + 1 });
      }
    }

    const depthByMasteryId = new Map<string, number>();
    for (const [index, depth] of bestDepthByIndex) {
      const ancestor = stepByIndex.get(index);
      if (!ancestor?.isFaded) continue;
      const id = ancestor.masteryId || ancestor.eqId || ancestor.id;
      if (!id) continue;
      const currentDepth = depthByMasteryId.get(id);
      if (currentDepth === undefined || depth < currentDepth) {
        depthByMasteryId.set(id, depth);
      }
    }

    step.fadedAncestorFeedback = [...depthByMasteryId.entries()]
      .map(([id, depth]) => ({ id, depth, weight: ancestorFadeWeight(depth) }))
      .sort((left, right) =>
        left.depth - right.depth || left.id.localeCompare(right.id)
      );
    step.fadedAncestorEqIds = step.fadedAncestorFeedback.map(entry => entry.id);
  }

  return solution;
}
