/**
 * src/core/problem/problem_gen.js
 * ============================================================================
 * ARCHITECTURAL PILLAR: Formula-as-Node Graph Problem Generator
 * ============================================================================
 */

import { solveDAG, canSolveTarget, pruneSolutionPath } from "@core/knowledge/graph_solver.js";
import { weightedSampleOrder } from "@mastery/statistics.js";
import { getMaterialWeight } from "@mastery/material.js";
import { parseMathAST } from "@cas/ast.js";
import { isolateVariable, resolveCanonicalKey } from "@cas/algebra.js";
import { evaluatePhysicalAST } from "@cas/units/index.js";
import {
  COGNITIVE_FADING_THRESHOLD,
  DISTRACTOR_INCLUSION_CAP,
  GRAPH_CANDIDATE_SET_CAP,
  GRAPH_PATH_TRIALS,
  GRAPH_PATH_TRIALS_HIGH_MASTERY,
  graphDistanceHops
} from "@mastery/index.js";
import { buildProblemStatement } from "./problem_statement.js";
export { buildProblemStatement };
import {
  applyProblemUnitSampling, sampleSystemMode,
  findCoupledGroup, smallerUnitsFor, largerUnitsFor, retainsSufficientSigFigs, snapClean
} from "@core/physics/unit_sampler.js";
import { fmtSigFig, DIMENSIONS, displayFloorOk, MIN_DISPLAY_FLOOR } from "@core/physics/dimensions.js";
import { getUnitKind, toDeltaUnit, toPointUnit, convertUnitValue } from "@cas/units/definitions.js";
import { getSolverRelations, validateEquationDerivations } from "@core/knowledge/equation.js";
import { inspectPhysicalDomain, validatePhysicalState, validateRelationConstraints, validateTopicConstraints } from "@core/physics/physical_constraints.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";

import type { EquationEntityLike } from "@core/knowledge/equation.js";
import type { MasteryLookup, SolutionStep } from "@core/knowledge/graph_solver.js";
import type { VariableDatabase as AlgebraVariableDatabase } from "@cas/algebra.js";
import type { GeneratedProblem, ProblemStep, ProblemSystem, ProblemTopic } from "./problem_types.js";
import type { ReplayPlan } from "./problem_code.js";
import type { PhysicalConstraint, PhysicalDomain, PhysicalTopic, PhysicalRelation } from "@core/physics/physical_constraints.js";


type DynamicRecord = Record<string, unknown>;
type SystemMode = "SI" | "US" | "MIXED";
type VariableMetadata = NonNullable<AlgebraVariableDatabase[string]> & {
  readonly typical?: readonly [number, number];
  readonly isInteger?: boolean;
  readonly isConstant?: boolean;
  readonly snap?: boolean;
  readonly domain?: import("@core/physics/physical_constraints.js").PhysicalDomain;
  readonly goalEligibility?: "never" | "sampled-only";
  readonly nameAliases?: readonly string[];
  readonly symbol?: string;
  readonly symbolAliases?: readonly string[];
};
type VariableDatabase = Readonly<Record<string, VariableMetadata>>;
type RelationRecord = EquationEntityLike & {
  readonly nodes: readonly string[];
  readonly constraints?: readonly PhysicalConstraint[];
};
interface MutableSystem extends Record<string, unknown> {
  _u: Record<string, string>;
  _names?: Record<string, string>;
  _displayNames?: Record<string, string>;
  _displaySymbols?: Record<string, string>;
  _sampledParameters?: Set<string>;
  _sciVars?: Set<string>;
  sys?: SystemMode;
}
type MutableStep = SolutionStep & {
  readonly [key: string]: unknown;
  isAnswered?: boolean;
  isRevealed?: boolean;
  userVal?: number;
};
type MasteryResolver = MasteryLookup;
type TopicRecord = Omit<ProblemTopic, "equations"> & import("@core/physics/physical_constraints.js").PhysicalTopic & {
  readonly id: string;
  readonly title?: string;
  readonly varsDb: VariableDatabase;
  readonly equations?: readonly EquationEntityLike[];
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly constraints?: readonly import("@core/physics/physical_constraints.js").PhysicalConstraint[];
  readonly createSystem: (options: { sys: SystemMode }) => MutableSystem;
  readonly createSpatialView?: (state: MutableSystem, varsDb: VariableDatabase) => {
    projection: unknown;
    layout: unknown;
    title: string;
    description: string;
    caption?: string;
  };
  readonly createSpatialModel?: (...args: unknown[]) => unknown;
  readonly countRange?: readonly [number, number] | (() => number);
  readonly instantiate?: (count: number) => TopicInstantiation;
};
interface TopicInstantiation {
  readonly varsDb: VariableDatabase;
  readonly equations?: readonly EquationEntityLike[];
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly createSystem: (options: { sys: SystemMode }) => MutableSystem;
  readonly createSpatialView?: TopicRecord["createSpatialView"];
  readonly createSpatialModel?: (...args: unknown[]) => unknown;
}

interface GraphPath {
  goalVar: string;
  givens: string[];
  distractors: string[];
  targetEqId: string;
  hopDistance: number;
}

interface GenerationProfile {
  minimumSteps?: number;
  disableFading?: boolean;
  /** Restrict goal-relation selection while retaining the full solver graph. */
  targetRelationIds?: readonly string[];
  [key: string]: unknown;
}

interface ProblemGenerationOptions {
  systemOptions?: DynamicRecord;
  generationProfile?: GenerationProfile;
  mode?: SystemMode | null;
  statementSeed?: string | number;
  replayPlan?: ReplayPlan;
  onAttemptStart?: (attempt: number) => void;
  [key: string]: unknown;
}

interface FailingVariable {
  key: string;
  val: number;
  isGiven: boolean;
  meta: VariableMetadata;
}

interface RecomputedState {
  ok: true;
  S_truth: MutableSystem;
  S_display: MutableSystem;
  allSteps: MutableStep[];
  solution: MutableStep[];
}

interface RecomputeFailure {
  ok: false;
  invalidReason?: string;
}

interface SelectedPathStep {
  stepIndex: number | undefined;
  relationId: string | undefined;
  target: string | undefined;
  nodes: readonly string[];
  visible: boolean;
}


/**
 * Generate nearby points on the shared clean-number grid, ordered by distance.
 * Typical ranges are preferred bounds when declared; physical domains remain
 * authoritative and are checked in canonical units by inspectPhysicalDomain.
 */
function cleanGridCandidates(value: number, meta: VariableMetadata = {}, displayUnit: string | undefined = meta.unit): number[] {
  if (!Number.isFinite(value) || value === 0) return [];
  const magnitude = 10 ** Math.floor(Math.log10(Math.abs(value)));
  const step = magnitude / 20;
  const center = Math.round(value / step);
  const typical = meta.typical;
  const sourceUnit = meta.unit;
  const dimension = meta.dimension;
  const typicalBounds: readonly [number, number] | null = typical && sourceUnit && displayUnit && dimension
    ? [
        convertUnitValue(typical[0], sourceUnit, displayUnit, dimension),
        convertUnitValue(typical[1], sourceUnit, displayUnit, dimension)
      ].sort((a, b) => a - b) as [number, number]
    : null;
  const candidates: number[] = [];
  for (let offset = -8; offset <= 8; offset++) {
    const candidate = Number(((center + offset) * step).toPrecision(3));
    if (!Number.isFinite(candidate) || candidate === 0 ||
        Math.sign(candidate) !== Math.sign(value)) continue;
    const lowerBound = typicalBounds?.[0];
    const upperBound = typicalBounds?.[1];
    if (lowerBound !== undefined && upperBound !== undefined && (candidate < lowerBound || candidate > upperBound)) continue;
    if (meta.domain && inspectPhysicalDomain(candidate, meta as Parameters<typeof inspectPhysicalDomain>[1], displayUnit)) continue;
    candidates.push(candidate);
  }
  return [...new Set(candidates)].sort((a, b) =>
    Math.abs(a - value) - Math.abs(b - value) || Math.abs(a) - Math.abs(b)
  );
}

function constraintAppliesOnlyToGivens(constraint: PhysicalConstraint, givenKeys: ReadonlySet<string>, state: MutableSystem): boolean {
  if ("terms" in constraint) {
    return constraint.terms.every(term => Number.isFinite(state[term.variable]));
  }
  if ("variable" in constraint) return givenKeys.has(constraint.variable);
  if ("left" in constraint) {
    return givenKeys.has(constraint.left) &&
      (!constraint.rightVariable || givenKeys.has(constraint.rightVariable));
  }
  return false;
}

function givensConstraintsHold(state: MutableSystem, varsDb: VariableDatabase, topic: TopicRecord | null, relations: readonly RelationRecord[], givenKeys: ReadonlySet<string>, path: GraphPath | null): boolean {
  try {
    validatePhysicalState(state, varsDb, [...givenKeys]);

    // Candidate givens change the inputs to every dependent equation. Validate
    // cross-variable invariants against a recomputed state, not stale outputs
    // left over from before the candidate was snapped.
    let constraintState = state;
    let steps: SolutionStep[] = [];
    if (path) {
      steps = solveDAG(path.givens, state, relations as EquationEntityLike[], varsDb, () => 0) as unknown as MutableStep[];
      if (steps.length) {
        const recomputed = recomputeSolutionState(state, path, steps, relations, varsDb, () => 0);
        if (!recomputed.ok) return false;
        constraintState = recomputed.S_truth;
      }
    }

    const topicConstraints = topic?.constraints
      ? topic.constraints.filter(constraint => constraintAppliesOnlyToGivens(constraint, givenKeys, constraintState))
      : [];
    if (topic && topicConstraints.length) {
      validateRelationConstraints(constraintState, {
        id: topic.id || "topic",
        name: topic.title || topic.id,
        nodes: [],
        constraints: topicConstraints
      } as unknown as Parameters<typeof validateRelationConstraints>[1], varsDb);
    }
    for (const relation of relations || []) {
      const applicable = (relation.constraints || [])
        .filter(constraint => constraintAppliesOnlyToGivens(constraint, givenKeys, constraintState));
      if (applicable.length) {
        validateRelationConstraints(constraintState, relation as unknown as Parameters<typeof validateRelationConstraints>[1], varsDb);
      }
    }

    // A neat given can still make a derived discrete answer fractional (for
    // example, snapping a gear ratio while the tooth count is solved). Check
    // all recomputed physical domains when the solution path contains one.
    if (path) {
      const discreteKeys = new Set(Object.entries(varsDb)
        .filter(([key, meta]) => !givenKeys.has(key) && (meta.isInteger || meta.domain?.integer))
        .map(([key]) => key));
      if (steps.some(step => discreteKeys.has(step.targetVar))) {
        validatePhysicalState(constraintState, varsDb);
        if (topic) validateTopicConstraints(constraintState, topic, varsDb);
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Snap independent givens to clean values while preserving the complete
 * physical model. Typical ranges narrow candidates when present, but are not
 * a prerequisite: declared physical domains are enforced even without them.
 * Cross-variable constraints are rechecked after every proposed snap. A
 * bounded fixed-point pass revisits values that were initially blocked by
 * another unsnapped given. Dependent answers are recomputed downstream.
 */
export function snapProblemGivens(system: MutableSystem, givens: string[] = [], varsDb: VariableDatabase = {}, topic: TopicRecord | null = null, relations: readonly RelationRecord[] = [], path: GraphPath | null = null): MutableSystem {
  if (!system || typeof system !== "object") return system;
  const snapped = { ...system };
  const givenKeys = new Set(Array.isArray(givens) ? givens : []);
  const pending: Array<{ key: string; candidates: number[] }> = [];
  for (const key of Array.isArray(givens) ? givens : []) {
    const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const meta = (varsDb[key] || constants[key] || {}) as VariableMetadata;
    const value = system[key];
    if (typeof value !== "number" || !Number.isFinite(value) || meta.snap === false || meta.isInteger || meta.domain?.integer || meta.isConstant) continue;
    const displayUnit = system._u?.[key] || meta.unit;
    if (meta.typical && (!meta.unit || !meta.dimension)) continue;
    try {
      const candidates = cleanGridCandidates(value, meta, displayUnit)
        .filter(candidate => candidate !== value);
      if (candidates.length) pending.push({ key, candidates });
    } catch {
      // Unknown or semantically incompatible unit metadata leaves the value intact.
    }
  }

  // Each accepted move preserves all declared constraints. Revisit blocked
  // givens after other values move, stopping at a fixed point.
  for (let pass = 0; pass < pending.length; pass++) {
    let changed = false;
    for (const item of pending) {
      if (snapped[item.key] !== system[item.key]) continue;
      for (const candidate of item.candidates) {
        const trial = { ...snapped, [item.key]: candidate };
        if (!givensConstraintsHold(trial, varsDb, topic, relations, givenKeys, path)) continue;
        snapped[item.key] = candidate;
        changed = true;
        break;
      }
    }

    // If one snap blocks another, try changing the already-snapped given and
    // the blocked given together. This handles coupled inequalities such as
    // wet-bulb temperature < dry-bulb temperature without leaving either raw.
    for (const blocked of pending) {
      if (snapped[blocked.key] !== system[blocked.key]) continue;
      let paired = false;
      for (const accepted of pending) {
        if (accepted === blocked || snapped[accepted.key] === system[accepted.key]) continue;
        for (const acceptedAlternative of accepted.candidates) {
          if (acceptedAlternative === snapped[accepted.key]) continue;
          for (const blockedCandidate of blocked.candidates) {
            const trial = {
              ...snapped,
              [accepted.key]: acceptedAlternative,
              [blocked.key]: blockedCandidate
            };
            if (!givensConstraintsHold(trial, varsDb, topic, relations, givenKeys, path)) continue;
            snapped[accepted.key] = acceptedAlternative;
            snapped[blocked.key] = blockedCandidate;
            changed = true;
            paired = true;
            break;
          }
          if (paired) break;
        }
        if (paired) break;
      }
    }

    if (!changed) break;
  }
  return snapped;
}

export function determineGraphDistance(mastery: number, maxDepth: number = Infinity): number {
  // Baseline floor of 1 hop ensures beginners encounter scaffolded multi-step problems (Option A)
  return Math.min(graphDistanceHops(mastery), maxDepth);
}

/**
 * Exact constants are never deliverables. Material/environmental parameters
 * remain ineligible until the generator explicitly samples them for this
 * problem and marks them in the system's sampled-parameter set.
 */
export function isGoalEligibleParameter(key: string, varsDb: VariableDatabase = {}, system: MutableSystem = {} as MutableSystem): boolean {
  const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const meta = varsDb[key] || constants[key] || {};
  if (meta.goalEligibility === "never") return false;
  if (meta.goalEligibility === "sampled-only") {
    return system._sampledParameters instanceof Set &&
      system._sampledParameters.has(key);
  }
  if (meta.isConstant) return false;
  return true;
}

function isRelSolvableFor(rel: RelationRecord, varKey: string, varsDb: VariableDatabase = {}): boolean {
  const bf = rel.baseFormula || (rel.canonical ? `${rel.canonical.lhs} = ${rel.canonical.rhs}` : "");
  return isolateVariable(bf, varKey, varsDb).success;
}

export function generateAutonomousProblem(
  relations: readonly RelationRecord[],
  S: MutableSystem,
  varsDb: VariableDatabase = {},
  getMastery: MasteryResolver = () => 0,
  topic: TopicRecord | null = null,
  generationProfile: GenerationProfile = {}
): GraphPath | null {
  const sourceRelations = Array.isArray(relations) ? relations : [];
  if (sourceRelations.length === 0) return null;
  const requestedTargets = generationProfile.targetRelationIds;
  let candidateRelations = sourceRelations;
  if (requestedTargets !== undefined) {
    if (!Array.isArray(requestedTargets) ||
        requestedTargets.some(id => typeof id !== "string" || !id.trim())) return null;
    const targetIds = new Set(requestedTargets);
    candidateRelations = sourceRelations.filter(relation => targetIds.has(relation.id));
    if (targetIds.size === 0 || candidateRelations.length !== targetIds.size) return null;
  }

  // Equivalent solver variants share one canonical mastery identity and one
  // conserved material share. Split that share across candidate variants.
  const variantCounts = new Map();
  for (const relation of sourceRelations) {
    const key = relation.masteryId || relation.id;
    if (key) variantCounts.set(key, (variantCounts.get(key) || 0) + 1);
  }

  const scoredNodes = candidateRelations.map((node, index) => {
    const key = node.masteryId || node.id || `anonymous:${index}`;
    const rawMastery = getMastery(node);
    const mastery = Math.max(0, Math.min(1, rawMastery));
    const materialMass = getMaterialWeight(node, topic);
    const variantShare = materialMass / (variantCounts.get(key) || 1);

    return {
      node,
      mastery,
      materialWeight: Math.max(0, Number(variantShare) || 0)
    };
  });

  // Expected remaining weakness is an extensive material quantity. The
  // categorical draw selects from normalized masses, not a temperature-
  // adjusted or winner-take-all ranking.
  const orderedNodes = weightedSampleOrder(
    scoredNodes,
    entry => entry.materialWeight * Math.max(0, 1 - entry.mastery),
    entry => entry.materialWeight
  );

  const totalMaterial = scoredNodes.reduce((sum, entry) => sum + entry.materialWeight, 0);
  const meanMastery = totalMaterial > 0
    ? scoredNodes.reduce(
        (sum, entry) => sum + entry.materialWeight * entry.mastery,
        0
      ) / totalMaterial
    : scoredNodes.reduce((sum, entry) => sum + entry.mastery, 0) / scoredNodes.length;
  const requestedMinimumSteps = typeof generationProfile.minimumSteps === "number" && Number.isSafeInteger(generationProfile.minimumSteps)
    ? Math.max(1, generationProfile.minimumSteps)
    : 1;
  const desiredHops = Math.max(
    determineGraphDistance(meanMastery, candidateRelations.length),
    requestedMinimumSteps - 1
  );
  const bestCandidates: GraphPath[] = [];

  for (const { node: targetNode, mastery } of orderedNodes) {
    const candidateGoals = [...targetNode.nodes].sort(() => Math.random() - 0.5);

    for (const goalVar of candidateGoals) {
      if (!isGoalEligibleParameter(goalVar, varsDb, S)) continue;
      if (!isRelSolvableFor(targetNode, goalVar, varsDb)) continue;

      const problem = buildGraphPath(targetNode, goalVar, sourceRelations, S, mastery, varsDb, requestedMinimumSteps);
      if (problem) {
        if (problem.hopDistance + 1 >= requestedMinimumSteps && problem.hopDistance >= desiredHops) {
          return withDistractors(problem, sourceRelations, S, varsDb);
        }
        bestCandidates.push(problem);
      }
    }
  }

  if (bestCandidates.length > 0) {
    bestCandidates.sort((a, b) => b.hopDistance - a.hopDistance);
    const bestCandidate = bestCandidates[0];
    if (bestCandidate && bestCandidate.hopDistance + 1 >= requestedMinimumSteps) {
      return withDistractors(bestCandidate, sourceRelations, S, varsDb);
    }
  }
  if (requestedMinimumSteps > 1) return null;

  const fallback = orderedNodes[0]?.node;
  if (!fallback) return null;
  const goalVar = fallback.nodes.find((n: string) => isGoalEligibleParameter(n, varsDb, S));
  if (!goalVar) return null;
  const givens = fallback.nodes.filter((n: string) => n !== goalVar);
  return { goalVar, givens, distractors: [], targetEqId: fallback.id, hopDistance: 0 };
}

function buildSingleGraphPath(targetNode: RelationRecord, goalVar: string, relations: readonly RelationRecord[], S: MutableSystem, targetMastery: number, varsDb: VariableDatabase = {}, minimumSteps = 1): GraphPath | null {
  let currentGivens = targetNode.nodes.filter(n => n !== goalVar);
  const desiredHops = Math.max(determineGraphDistance(targetMastery, relations.length), minimumSteps - 1);

  let bestGivens = currentGivens;
  let currentSteps = solveDAG(currentGivens, S, relations, varsDb, () => 0);
  let currentRequired: SolutionStep[] = pruneSolutionPath(currentSteps, goalVar);
  const usedRelIds = new Set([targetNode.id]);

  for (let h = 0; h < desiredHops; h++) {
    const expansions: Array<{ candidateSet: string[]; required: SolutionStep[]; chainLen: number; isLHS: number; relId: string }> = [];
    const currentProduced = new Set(currentRequired.map(s => s.targetVar));

    for (const g of bestGivens) {
      const neighborRels = relations.filter(r =>
        !usedRelIds.has(r.id) &&
        r.nodes.includes(g) &&
        isRelSolvableFor(r, g, varsDb)
      );

      for (const nRel of neighborRels) {
        const rawNewInputs = nRel.nodes.filter(n => n !== g);
        if (rawNewInputs.includes(goalVar)) continue;

        const newInputs = rawNewInputs.filter(inp => !currentProduced.has(inp));
        const candidateSet = Array.from(new Set([...bestGivens.filter(x => x !== g), ...newInputs]));

        if (candidateSet.length <= GRAPH_CANDIDATE_SET_CAP && canSolveTarget(candidateSet, goalVar, relations, S, varsDb)) {
          const testSteps = solveDAG(candidateSet, S, relations as EquationEntityLike[], varsDb, () => 0) as MutableStep[];
          const testRequired = pruneSolutionPath(testSteps, goalVar);

          if (testRequired.length > currentRequired.length) {
            const isLHS = (typeof nRel.baseFormula === "string" && nRel.baseFormula.split("=")[0]?.trim() === g) ? 1 : 0;
            expansions.push({
              candidateSet,
              required: testRequired,
              chainLen: testRequired.length,
              isLHS,
              relId: nRel.id
            });
          }
        }
      }
    }

    if (expansions.length === 0) break;
    expansions.sort((a, b) => (b.chainLen - a.chainLen) || (b.isLHS - a.isLHS) || (Math.random() - 0.5));
    const chosen = expansions[0];
    if (!chosen) break;
    bestGivens = chosen.candidateSet;
    currentRequired = chosen.required;
    if (chosen.relId) usedRelIds.add(chosen.relId);
  }

  const steps = solveDAG(bestGivens, S, relations as EquationEntityLike[], varsDb, () => 0) as MutableStep[];
  const required = pruneSolutionPath(steps, goalVar);
  if (!required.some(s => s.eqId === targetNode.id)) return null;

  const producedVars = new Set(required.map(s => s.targetVar));
  const essentialGivensSet = new Set<string>();
  required.forEach(step => {
    (step.nodes || []).forEach(n => {
      if (n !== step.targetVar && !producedVars.has(n)) essentialGivensSet.add(n);
    });
  });

  const producibleVars = new Set(relations.flatMap(r => r.nodes.filter(n => isRelSolvableFor(r, n, varsDb))));
  let minimalGivens = Array.from(essentialGivensSet).sort((a, b) => {
    const aProducible = producibleVars.has(a) ? 1 : 0;
    const bProducible = producibleVars.has(b) ? 1 : 0;
    return bProducible - aProducible;
  });

  for (let i = 0; i < minimalGivens.length; i++) {
    const candidate = minimalGivens[i];
    const reducedSet = minimalGivens.filter(v => v !== candidate);
    if (canSolveTarget(reducedSet, goalVar, relations, S, varsDb)) {
      minimalGivens = reducedSet;
      i--;
    }
  }

  // Only sampled variables (plus declared constants) may become learner givens.
  // Numeric values retained in the system state are reference/evaluation data,
  // not implicit permission to skip upstream relations in the selected path.
  const sampledParameters = S._sampledParameters;
  if (sampledParameters instanceof Set) {
    const constants = CONSTANTS_DB as unknown as VariableDatabase;
    const permittedGivens = minimalGivens.filter(key =>
      sampledParameters.has(key) ||
      varsDb[key]?.isConstant === true ||
      constants[key]?.isConstant === true
    );
    if (permittedGivens.length !== minimalGivens.length) {
      if (!canSolveTarget(permittedGivens, goalVar, relations, S, varsDb)) return null;
      minimalGivens = permittedGivens;
    }
  }

  const finalSteps = solveDAG(minimalGivens, S, relations as EquationEntityLike[], varsDb, () => 0) as MutableStep[];
  const finalRequired = pruneSolutionPath(finalSteps, goalVar);

  return {
    goalVar,
    givens: minimalGivens,
    distractors: [],
    targetEqId: targetNode.id,
    hopDistance: Math.max(0, finalRequired.length - 1)
  };
}

/**
 * Choose deterministic distractors only for the selected candidate path.
 * Each eligibility probe runs the solver, so computing them for discarded
 * trial paths is prohibitively slow on topics with many sampled variables.
 */
function withDistractors(path: GraphPath, relations: readonly RelationRecord[], S: MutableSystem, varsDb: VariableDatabase): GraphPath {
  const minimalGivens = path.givens;
  const steps = solveDAG(minimalGivens, S, relations as EquationEntityLike[], varsDb, () => 0) as MutableStep[];
  const required = pruneSolutionPath(steps, path.goalVar);
  const finalUsedVars = new Set(required.flatMap(s => s.nodes || [s.targetVar]));
  minimalGivens.forEach(g => finalUsedVars.add(g));

  const distractors: string[] = [];
  for (const candidate of Object.keys(S).sort()) {
    if (distractors.length >= DISTRACTOR_INCLUSION_CAP) break;
    if (candidate.startsWith("_") || finalUsedVars.has(candidate) ||
        typeof S[candidate] !== "number" || isNaN(S[candidate] as number)) continue;
    const isAlternative = minimalGivens.length === 0
      ? canSolveTarget([candidate], path.goalVar, relations, S, varsDb)
      : minimalGivens.some(g => canSolveTarget(minimalGivens.filter(v => v !== g).concat(candidate), path.goalVar, relations, S, varsDb));
    if (!isAlternative) distractors.push(candidate);
  }
  if (distractors.length === 0) return path;
  return {
    ...path,
    givens: Array.from(new Set([...minimalGivens, ...distractors])).sort(),
    distractors
  };
}

function buildGraphPath(targetNode: RelationRecord, goalVar: string, relations: readonly RelationRecord[], S: MutableSystem, targetMastery: number, varsDb: VariableDatabase = {}, minimumSteps = 1): GraphPath | null {
  // Always explore multiple candidate expansion paths rather than settling for dead-end 0-hop relations
  const TRIALS = targetMastery >= COGNITIVE_FADING_THRESHOLD ? GRAPH_PATH_TRIALS_HIGH_MASTERY : GRAPH_PATH_TRIALS;
  let bestOfAll = null;
  for (let t = 0; t < TRIALS; t++) {
    const prob = buildSingleGraphPath(targetNode, goalVar, relations, S, targetMastery, varsDb, minimumSteps);
    if (prob && (!bestOfAll || prob.hopDistance > bestOfAll.hopDistance)) bestOfAll = prob;
  }
  return bestOfAll;
}


const MAX_DRAW_ATTEMPTS = 20;
const MAX_FLOOR_RECURSION = 8;

function valueFailsDisplayTest(val: number, meta: VariableMetadata | undefined = {}): boolean {
  meta = meta || {};
  if (meta.isConstant) return false;
  if (typeof val !== "number" || !Number.isFinite(val)) return true;
  if (!displayFloorOk(val)) return true;
  return Math.abs(val) > 9.99e6;
}

function collectFailingVars(state: RecomputedState, varsDb: VariableDatabase, givens: string[], includeFaded = false): FailingVariable[] {
  const failing: FailingVariable[] = [];
  const seen = new Set<string>();
  for (const g of givens) {
    const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const meta = (varsDb[g] || constants[g] || {}) as VariableMetadata;
    const value = state.S_display[g];
    if (typeof value === "number" && valueFailsDisplayTest(value, meta)) {
      failing.push({ key: g, val: value, isGiven: true, meta });
      seen.add(g);
    }
  }
  for (const s of state.solution) {
    if (!includeFaded && s.isFaded) continue;
    const meta = (varsDb[s.targetVar] || {}) as VariableMetadata;
    if (!seen.has(s.targetVar) && typeof s.expectedVal === "number" && valueFailsDisplayTest(s.expectedVal, meta)) {
      failing.push({ key: s.targetVar, val: s.expectedVal, isGiven: false, meta });
      seen.add(s.targetVar);
    }
  }
  return failing;
}

function cloneSystemState(S: MutableSystem): MutableSystem {
  return {
    ...S,
    _u: { ...(S._u || {}) },
    ...(S._names ? { _names: { ...S._names } } : {}),
    ...(S._displayNames ? { _displayNames: { ...S._displayNames } } : {}),
    ...(S._displaySymbols ? { _displaySymbols: { ...S._displaySymbols } } : {})
  };
}

function cloneSteps(steps: readonly SolutionStep[]): MutableStep[] {
  return steps.map(step => ({
    ...step,
    nodes: [...step.nodes],
    parentIndices: [...step.parentIndices],
    ancestorIndices: [...step.ancestorIndices],
    fadedAncestorEqIds: step.fadedAncestorEqIds ? [...step.fadedAncestorEqIds] : [],
    fadedAncestorFeedback: step.fadedAncestorFeedback
      ? step.fadedAncestorFeedback.map(entry => ({ ...entry }))
      : []
  }));
}

function recomputeSolutionState(S_input: MutableSystem, path: GraphPath, allStepsTemplate: readonly SolutionStep[], relations: readonly RelationRecord[], varsDb: VariableDatabase, getMastery: MasteryResolver): RecomputedState | RecomputeFailure {
  const S_truth = cloneSystemState(S_input);
  const allSteps = cloneSteps(allStepsTemplate);
  const truthUnits = S_truth._u ?? (S_truth._u = {});

  for (const step of allSteps) {
    const ast = parseMathAST(step.rhsExpr);
    const canonicalTarget = resolveCanonicalKey(step.targetVar, varsDb);
    const requiredOutputUnit = step.requiredUnits?.[canonicalTarget] || step.requiredUnits?.[step.targetVar];
    // A strict empirical output unit is part of the answer contract. Pin the
    // expected value and displayed unit to that frame before evaluating.
    if (requiredOutputUnit) {
      truthUnits[step.targetVar] = requiredOutputUnit;
      truthUnits[canonicalTarget] = requiredOutputUnit;
    }
    const evaluated = evaluatePhysicalAST(ast, S_truth, step.targetVar, varsDb, step.requiredUnits);
    let value = evaluated.value;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false };
    }
    const targetMeta = varsDb[step.targetVar] || {};
    if (targetMeta.isInteger || targetMeta.domain?.integer) {
      const nearestInteger = Math.round(value);
      const tolerance = Number.EPSILON * Math.max(1, Math.abs(value)) * 32;
      if (Math.abs(value - nearestInteger) <= tolerance) value = nearestInteger;
    }
    S_truth[step.targetVar] = value;
    try {
      validatePhysicalState(S_truth, varsDb, [step.targetVar]);
      validateRelationConstraints(S_truth, step as unknown as Parameters<typeof validateRelationConstraints>[1], varsDb);
    } catch (error) {
      return { ok: false, invalidReason: error instanceof Error ? error.message : String(error) };
    }
    step.expectedVal = value;
  }

  const solution = pruneSolutionPath(allSteps, path.goalVar, getMastery) as MutableStep[];

  const S_display = cloneSystemState(S_truth);
  const displayUnits = S_display._u ?? (S_display._u = {});
  [...path.givens, ...(path.distractors || [])].forEach(g => {
    const val = S_truth[g];
    if (typeof val !== "number") return;
    const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const meta = varsDb[g] || constants[g] || {};
    if (meta.isConstant) return;
    S_display[g] = meta.isInteger ? Math.round(val) : parseFloat(val.toPrecision(6));
  });

  const unifiedUnits = new Map<ReadonlySet<string>, string>();
  solution.forEach(step => {
    if (!step.isFaded) {
      const canonicalTarget = resolveCanonicalKey(step.targetVar, varsDb);
      const hasStrictOutputUnit = Boolean(step.requiredUnits?.[canonicalTarget] || step.requiredUnits?.[step.targetVar]);
      const grp = hasStrictOutputUnit ? null : findCoupledGroup(step.targetVar);
      if (grp) {
        const currentUnit = truthUnits[step.targetVar];
        if (currentUnit && !unifiedUnits.has(grp)) {
          unifiedUnits.set(grp, currentUnit);
        } else {
          const rawTargetUnit = unifiedUnits.get(grp);
          if (!currentUnit || !rawTargetUnit) return;
          const curKind = getUnitKind(currentUnit);
          const tgtKind = getUnitKind(rawTargetUnit);
          let targetUnit = rawTargetUnit;
          if (curKind === "delta" && tgtKind === "point") targetUnit = toDeltaUnit(rawTargetUnit);
          else if (curKind === "point" && tgtKind === "delta") targetUnit = toPointUnit(rawTargetUnit);

          if (currentUnit !== targetUnit) {
            const meta = (varsDb[step.targetVar] || {}) as VariableMetadata;
            if (typeof step.expectedVal !== "number" || typeof meta.dimension !== "string") return;
            const newVal = convertUnitValue(step.expectedVal, currentUnit, targetUnit, meta.dimension);
            S_truth[step.targetVar] = newVal;
            truthUnits[step.targetVar] = targetUnit;
            S_display[step.targetVar] = newVal;
            displayUnits[step.targetVar] = targetUnit;
            step.expectedVal = newVal;
          }
        }
      }
    }
  });

  solution.forEach(step => {
    if (step.isFaded) {
      step.isAnswered = true;
      step.isRevealed = true;
      if (typeof step.expectedVal === "number") step.userVal = step.expectedVal;
    }
  });

  return { ok: true, S_truth, S_display, allSteps, solution };
}

function trySwitchUnitScale(state: RecomputedState, item: FailingVariable, path: GraphPath, relations: readonly RelationRecord[], varsDb: VariableDatabase, getMastery: MasteryResolver, targetMode: SystemMode): RecomputedState | null {
  const { key, val, isGiven, meta } = item;
  const canonicalKey = resolveCanonicalKey(key, varsDb);
  const isStrictEquationOutput = state.solution.some(step =>
    step.targetVar === key && Boolean(step.requiredUnits?.[canonicalKey] || step.requiredUnits?.[key])
  );
  if (isStrictEquationOutput) return null;
  const currU = state.S_truth._u?.[key] || meta.unit || "";
  if (!currU || currU === "dimless" || currU === "ratio" || !meta.dimension) return null;

  const isTooLarge = Math.abs(val) > 9.99e6;
  const unitCands = isTooLarge
    ? largerUnitsFor(currU, meta.dimension, targetMode)
    : smallerUnitsFor(currU, meta.dimension, targetMode);
  if (unitCands.length === 0) return null;

  const scored = unitCands
    .map(u => ({ u, v: convertUnitValue(val, currU, u, meta.dimension) }))
    .filter(c => !valueFailsDisplayTest(c.v, meta));
  if (scored.length === 0) return null;

  // Prefer units that also satisfy retainsSufficientSigFigs, keeping closest scale order.
  scored.sort((a, b) => (retainsSufficientSigFigs(b.v) ? 1 : 0) - (retainsSufficientSigFigs(a.v) ? 1 : 0));

  const coupledGrp = !isGiven ? findCoupledGroup(key) : null;
  const beforeFails = collectFailingVars(state, varsDb, path.givens, false).length;

  for (const { u: candU } of scored) {
    const S_next = cloneSystemState(state.S_truth);
    const nextUnits = S_next._u ?? (S_next._u = {});
    const rawValue = state.S_truth[key];
    if (typeof rawValue !== "number") continue;
    nextUnits[key] = candU;
    S_next[key] = convertUnitValue(rawValue, currU, candU, meta.dimension);

    if (coupledGrp) {
      for (const s of state.solution) {
        if (!s.isFaded && coupledGrp.has(s.targetVar) && s.targetVar !== key) {
          const sCurrU = S_next._u?.[s.targetVar] || varsDb[s.targetVar]?.unit;
          const sDim = varsDb[s.targetVar]?.dimension;
          const currentValue = S_next[s.targetVar];
          if (sCurrU && sCurrU !== candU && typeof sDim === "string" && typeof currentValue === "number") {
            S_next[s.targetVar] = convertUnitValue(currentValue, sCurrU, candU, sDim);
            nextUnits[s.targetVar] = candU;
          }
        }
      }
    }

    const nextState = recomputeSolutionState(S_next, path, state.allSteps, relations, varsDb, getMastery);
    if (!nextState.ok) continue;
    const stillFailsSelf = collectFailingVars(nextState, varsDb, path.givens, false).some(f => f.key === key);
    const afterFails = collectFailingVars(nextState, varsDb, path.givens, false).length;
    if (!stillFailsSelf && afterFails <= beforeFails) {
      return nextState;
    }
  }
  return null;
}

function liftTargetAboveFloor(currVal: number, meta: VariableMetadata = {}): number | null {
  const sign = currVal < 0 ? -1 : 1;
  let mag = Math.abs(currVal);
  if (mag === 0) return null;
  const targetFloor = MIN_DISPLAY_FLOOR * 2;
  while (mag < targetFloor) mag *= 10;
  let lifted = sign * snapClean(mag);
  if (Math.abs(lifted) < MIN_DISPLAY_FLOOR) lifted = sign * targetFloor;
  if (Array.isArray(meta.typical) && meta.typical.length >= 2) {
    const [lo, hi] = meta.typical;
    if (hi >= MIN_DISPLAY_FLOOR) {
      lifted = Math.min(hi, Math.max(Math.max(MIN_DISPLAY_FLOOR, lo), lifted));
    }
  }
  return lifted;
}

function backsolveVariableToGiven(S_work: MutableSystem, targetKey: string, targetVal: number, path: GraphPath, allSteps: readonly SolutionStep[], varsDb: VariableDatabase, activeChain: Set<string>): MutableSystem | null {
  const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const meta = varsDb[targetKey] || constants[targetKey] || {};
  // Backsolving must not turn a discrete count into a fractional value.
  if (meta.isConstant || meta.isInteger || meta.domain?.integer) return null;
  if (!Number.isFinite(targetVal)) return null;
  const oldVal = S_work[targetKey];
  if (typeof oldVal === "number" && oldVal !== 0 && (oldVal > 0) !== (targetVal > 0)) return null;

  if (path.givens.includes(targetKey)) {
    const finalVal = meta.isInteger ? Math.round(targetVal) : targetVal;
    if (finalVal === 0 && oldVal !== 0) return null;
    const S_out = cloneSystemState(S_work);
    S_out[targetKey] = finalVal;
    return S_out;
  }

  const step = allSteps.find(s => s.targetVar === targetKey);
  if (!step) return null;

  const candidates = (step.nodes || []).filter(n => n !== targetKey && !activeChain.has(n));
  // Prefer direct root givens first so perturbation stays minimal.
  candidates.sort((a, b) => (path.givens.includes(b) ? 1 : 0) - (path.givens.includes(a) ? 1 : 0));

  for (const inp of candidates) {
    const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const inpMeta = varsDb[inp] || constants[inp] || {};
    if (inpMeta.isConstant || inpMeta.isInteger || inpMeta.domain?.integer) continue;
    const iso = isolateVariable(step.baseFormula, inp, varsDb);
    if (!iso.success) continue;

    const S_eval = cloneSystemState(S_work);
    S_eval[targetKey] = targetVal;
    const { value: solvedInp } = evaluatePhysicalAST(
      parseMathAST(iso.isolatedRhs), S_eval, inp, varsDb, step.requiredUnits
    );
    if (typeof solvedInp !== "number" || !Number.isFinite(solvedInp)) continue;

    const oldInp = S_work[inp];
    if (typeof oldInp === "number" && oldInp !== 0 && (oldInp > 0) !== (solvedInp > 0)) continue;

    const nextChain = new Set(activeChain);
    nextChain.add(targetKey);
    const resultS = backsolveVariableToGiven(S_eval, inp, solvedInp, path, allSteps, varsDb, nextChain);
    if (resultS) return resultS;
  }
  return null;
}

function tryBacksolve(state: RecomputedState, item: FailingVariable, path: GraphPath, relations: readonly RelationRecord[], varsDb: VariableDatabase, getMastery: MasteryResolver): RecomputedState | null {
  const { key, val, isGiven, meta } = item;
  if (isGiven || meta.isConstant || meta.isInteger || meta.domain?.integer ||
      val === 0 || !Number.isFinite(val)) return null;

  const targetVal = Math.abs(val) > 9.99e6
    ? (val < 0 ? -1 : 1) * snapClean(Math.min(Math.abs(val), 1e5))
    : liftTargetAboveFloor(val, meta);
  if (targetVal === null || valueFailsDisplayTest(targetVal, meta)) return null;

  const S_back = backsolveVariableToGiven(
    state.S_truth, key, targetVal, path, state.allSteps, varsDb, new Set()
  );
  if (!S_back) return null;

  const nextState = recomputeSolutionState(S_back, path, state.allSteps, relations, varsDb, getMastery);
  if (!nextState.ok) return null;

  const newTargetVal = nextState.S_truth[key];
  if (typeof newTargetVal !== "number" || valueFailsDisplayTest(newTargetVal, meta)) return null;
  return nextState;
}

function resolveDisplayFloor(state: RecomputedState, path: GraphPath, relations: readonly RelationRecord[], varsDb: VariableDatabase, getMastery: MasteryResolver, targetMode: SystemMode, depth = 0, backsolvedVars = new Set<string>()): RecomputedState {
  const failing = collectFailingVars(state, varsDb, path.givens, false);
  if (failing.length === 0 || depth >= MAX_FLOOR_RECURSION) {
    return state;
  }

  // Tier 1: switch any failing variable to a smaller (or larger) unit scale first.
  for (const item of failing) {
    const switched = trySwitchUnitScale(state, item, path, relations, varsDb, getMastery, targetMode);
    if (switched) {
      return resolveDisplayFloor(switched, path, relations, varsDb, getMastery, targetMode, depth + 1, backsolvedVars);
    }
  }

  // Tier 2: backsolve from the failing variable, then recursively try Tier 1 again across all variables.
  let bestState = state;
  let bestFailCount = failing.length;

  for (const item of failing) {
    if (item.isGiven || backsolvedVars.has(item.key)) continue;
    const backsolved = tryBacksolve(state, item, path, relations, varsDb, getMastery);
    if (!backsolved) continue;

    const nextBacksolved = new Set(backsolvedVars);
    nextBacksolved.add(item.key);
    const resolved = resolveDisplayFloor(backsolved, path, relations, varsDb, getMastery, targetMode, depth + 1, nextBacksolved);
    const resolvedFailCount = collectFailingVars(resolved, varsDb, path.givens, false).length;
    if (resolvedFailCount === 0) return resolved;
    if (resolvedFailCount < bestFailCount) {
      bestState = resolved;
      bestFailCount = resolvedFailCount;
    }
  }

  return bestState;
}

export class ProblemGenerationDepthError extends Error {
  readonly code: string;
  readonly topicId: string;
  readonly minimumSteps: number;
  readonly attempts: number;

  constructor(topicId: string, minimumSteps: number, attempts = MAX_DRAW_ATTEMPTS) {
    super(`Topic [${topicId}] could not produce a problem with at least ${minimumSteps} solution steps after ${attempts} draws.`);
    this.name = "ProblemGenerationDepthError";
    this.code = "MINIMUM_SOLUTION_DEPTH_UNAVAILABLE";
    this.topicId = topicId;
    this.minimumSteps = minimumSteps;
    this.attempts = attempts;
  }
}

export function generateProblem(topic: TopicRecord, getMastery: MasteryResolver = () => 0, options: ProblemGenerationOptions = {}): GeneratedProblem {
  if (typeof topic?.createSpatialModel === "function") {
    throw new TypeError(`Topic [${topic.id}] must use the recursive createSpatialView adapter; legacy createSpatialModel registration is no longer supported.`);
  }
  const systemOptions = options?.systemOptions ?? {};
  if (!systemOptions || typeof systemOptions !== "object" || Array.isArray(systemOptions)) {
    throw new TypeError("Problem generation systemOptions must be an object when supplied.");
  }
  let lastError = null;
  let depthMisses = 0;
  const profile = options?.generationProfile || {};
  const minimumSteps = typeof profile.minimumSteps === "number" && Number.isSafeInteger(profile.minimumSteps)
    ? Math.max(1, profile.minimumSteps)
    : 1;
  for (let i = 0; i < MAX_DRAW_ATTEMPTS; i++) {
    try {
      options.onAttemptStart?.(i);
      const problem = buildProblemOnce(topic, getMastery, options);
      if (problem && problem.solution.length >= minimumSteps) return problem;
      // A null draw means no path met the requested hard depth (or no eligible path exists).
      if (minimumSteps > 1) depthMisses++;
    } catch (err) {
      lastError = err;
    }
  }
  if (minimumSteps > 1 && depthMisses > 0) {
    throw new ProblemGenerationDepthError(topic?.id || "unknown", minimumSteps);
  }
  throw lastError || new Error(`Failed to generate valid problem after ${MAX_DRAW_ATTEMPTS} draws (${topic.id})`);
}

export function projectSolutionPathForStatement(solution: readonly SolutionStep[] = []): readonly SelectedPathStep[] {
  if (!Array.isArray(solution)) {
    throw new TypeError("A statement selected-path projection requires a solution-step array.");
  }
  return Object.freeze(solution.map((step: ProblemStep, index) => Object.freeze({
    stepIndex: typeof step?.stepIdx === "number" && Number.isSafeInteger(step.stepIdx) ? step.stepIdx : index,
    relationId: step?.eqId || step?.id,
    target: step?.targetVar,
    nodes: Object.freeze(Array.isArray(step?.nodes) ? [...step.nodes] : []),
    visible: step?.isFaded !== true
  })));
}

function buildProblemOnce(topic: TopicRecord, getMastery: MasteryResolver = () => 0, options: ProblemGenerationOptions = {}): GeneratedProblem | null {
  const systemOptions = options?.systemOptions ?? {};
  let { title, varsDb, createSystem, createSpatialView } = topic;
  let equations = topic.equations || [];
  let relations = getSolverRelations(topic.solverRelations || equations, varsDb) as unknown as RelationRecord[];
  if (typeof topic.instantiate === "function" &&
      (Array.isArray(topic.countRange) || typeof topic.countRange === "function")) {
    let n;
    if (typeof topic.countRange === "function") {
      n = topic.countRange();
    } else {
      const [minN, maxN] = topic.countRange;
      n = minN + Math.floor(Math.random() * (maxN - minN + 1));
    }
    if (!Number.isSafeInteger(n) || n < 1) {
      throw new RangeError("Topic [" + topic.id + "] sampled an invalid instantiation count [" + n + "].");
    }
    const inst = topic.instantiate(n);
    if (!inst?.varsDb || typeof inst.createSystem !== "function") {
      throw new Error("Topic [" + topic.id + "] returned an incomplete instantiation for count [" + n + "].");
    }
    if (typeof inst.createSpatialModel === "function") {
      throw new TypeError(`Topic [${topic.id}] instantiation must use the recursive createSpatialView adapter; legacy createSpatialModel registration is no longer supported.`);
    }
    varsDb = inst.varsDb;
    equations = inst.equations || equations;
    validateEquationDerivations(equations as Parameters<typeof validateEquationDerivations>[0]);
    relations = getSolverRelations(inst.solverRelations || equations, varsDb) as unknown as RelationRecord[];
    createSystem = inst.createSystem;
    createSpatialView = inst.createSpatialView || createSpatialView;
  }

  const targetMode = sampleSystemMode(options?.mode ?? null);
  // Build the physical scenario first. Display units are sampled only after
  // every source value and dependent quantity has been calculated.
  let S_truth = createSystem({ ...systemOptions, sys: targetMode === "MIXED" ? "SI" : targetMode });
  const disabledSolverRelations = S_truth._disabledSolverRelationIds;
  if (disabledSolverRelations instanceof Set) {
    relations = relations.filter(relation => !disabledSolverRelations.has(relation.id));
  }
  const sampledState = applyProblemUnitSampling(S_truth, varsDb, targetMode);
  if (!sampledState) return null;
  S_truth = sampledState as MutableSystem;
  // Reject physically impossible source states before they can become givens.
  validatePhysicalState(S_truth, varsDb);
  validateTopicConstraints(S_truth, topic, varsDb);

  const generationProfile = options?.generationProfile || {};
  const minimumSteps = typeof generationProfile.minimumSteps === "number" && Number.isSafeInteger(generationProfile.minimumSteps)
    ? Math.max(1, generationProfile.minimumSteps)
    : 1;
  const targetRelationIds = generationProfile.targetRelationIds;
  if (targetRelationIds !== undefined &&
      (!Array.isArray(targetRelationIds) ||
       targetRelationIds.some(id => typeof id !== "string" || !id.trim()))) {
    throw new TypeError("generationProfile.targetRelationIds must be an array of non-empty relation IDs.");
  }
  const replayPlan = options?.replayPlan;
  const path = replayPlan
    ? {
        goalVar: replayPlan.goalVar,
        givens: [...replayPlan.givens],
        distractors: [...replayPlan.distractors],
        targetEqId: replayPlan.targetEqId,
        hopDistance: replayPlan.hopDistance
      }
    : generateAutonomousProblem(relations, S_truth, varsDb, getMastery, topic, {
        minimumSteps,
        ...(targetRelationIds !== undefined ? { targetRelationIds } : {})
      });
  if (!path || path.hopDistance + 1 < minimumSteps) return null;
  // Snap only the independent solution givens first. Distractors stay on the
  // statement givens list but do not drive snapping or the solution state, so
  // a derived distractor is recomputed from the snapped solution givens and
  // stays physically consistent.
  const distractorSet = new Set(path.distractors);
  const solutionGivens = path.givens.filter(key => !distractorSet.has(key));
  const solutionPath: GraphPath = { ...path, givens: solutionGivens };
  S_truth = snapProblemGivens(S_truth, solutionGivens, varsDb, topic, relations, solutionPath);
  validatePhysicalState(S_truth, varsDb, solutionGivens);
  const targetRel = relations.find(r => r.id === path.targetEqId) || relations[relations.length - 1];
  const problemTitle = targetRel?.name || `${title || topic.id} Problem`;

  const initialSteps = solveDAG(solutionGivens, S_truth, relations, varsDb, () => 0);
  const fadingMastery = generationProfile.disableFading === true ? () => 0 : getMastery;
  const initialState = recomputeSolutionState(S_truth, solutionPath, initialSteps, relations, varsDb, fadingMastery);
  if (!initialState.ok) throw new Error(initialState.invalidReason || `Non-finite evaluation in ${topic.id}`);
  S_truth = initialState.S_truth;
  validatePhysicalState(S_truth, varsDb);
  validateTopicConstraints(S_truth, topic, varsDb);

  // Hierarchical & recursive display floor resolution (Tier 1 -> Tier 2 -> recursive Tier 1 -> Tier 3).
  const resolved = resolveDisplayFloor(initialState, path, relations, varsDb, fadingMastery, targetMode);
  validatePhysicalState(resolved.S_truth, varsDb);
  validateTopicConstraints(resolved.S_truth, topic, varsDb);

  // Tier 3: collect all remaining failing numbers (across givens and steps) and switch to scientific notation.
  const sciVars = new Set(
    collectFailingVars(resolved, varsDb, path.givens, true).map(f => f.key)
  );
  if (sciVars.size > 0) {
    resolved.S_truth._sciVars = sciVars;
    resolved.S_display._sciVars = sciVars;
  }

  const constants = CONSTANTS_DB as unknown as VariableDatabase;
  const omittedStatementConstants = path.givens.filter(g => {
    const meta = varsDb[g] || constants[g] || {};
    return meta.isConstant === true && fadingMastery({ id: `const_${g}` }) >= COGNITIVE_FADING_THRESHOLD;
  });
  const statementGivens = path.givens.filter(g => !omittedStatementConstants.includes(g));

  const visibleGoals = resolved.solution.filter(s => !s.isFaded).map(s => s.targetVar);
  const selectedPath = projectSolutionPathForStatement(resolved.solution || []);
  const statementContext = Object.freeze({
    selectedPath,
    ...(options.statementSeed !== undefined ? { seed: options.statementSeed } : {})
  });
  // Keep authored metadata units aligned with the sampled display units so the
  // statement ask and the input field can never disagree on a unit (e.g. K vs degC).
  // Use a copy so the shared topic varsDb is not mutated across problems.
  const statementVarsDb = { ...varsDb };
  for (const [unitKey, sampledUnit] of Object.entries(resolved.S_display?._u || {})) {
    if (statementVarsDb[unitKey]) {
      statementVarsDb[unitKey] = { ...statementVarsDb[unitKey], unit: sampledUnit };
    }
  }
  const statement = buildProblemStatement(
    statementGivens, visibleGoals, resolved.S_display, statementVarsDb, topic as unknown as import("./statement_types.js").StatementTopicConfig, statementContext
  );

  // Keep the high-precision system's display units aligned with the statement's
  // sampled units so the ask and the input field agree.
  (resolved.S_truth as { _u?: Record<string, string> })._u = {
    ...(resolved.S_truth as { _u?: Record<string, string> })._u,
    ...(resolved.S_display?._u || {})
  };
  const spatialView = typeof createSpatialView === "function"
    ? (() => {
        const view = createSpatialView(resolved.S_truth, varsDb);
        if (!view?.projection || !view?.layout || typeof view.title !== "string" || typeof view.description !== "string") {
          throw new TypeError(`Topic [${topic.id}] returned an incomplete projection/layout spatial view.`);
        }
        return {
          kind: "projection-layout",
          projection: view.projection,
          layout: view.layout,
          title: view.title,
          description: view.description,
          caption: typeof view.caption === "string" ? view.caption : ""
        };
      })()
    : null;

  return {
    title: problemTitle,
    statement,
    spatialView,
    solution: resolved.solution,
    solutionSteps: resolved.solution,
    allSteps: resolved.allSteps,
    givens: path.givens,
    distractors: path.distractors,
    system: resolved.S_truth, // Return high-precision truth to solve "Alien Scale" issue
    varsDb: statementVarsDb,
    equations,
    solverRelations: relations,
    sciVars,
    topicId: topic.id,
    hopDistance: path.hopDistance,
    goalVar: path.goalVar,
    targets: [path.goalVar],
    systemMode: targetMode,
    quickAnswer: (path.hopDistance ?? 0) <= 1,
    ...(omittedStatementConstants.length > 0 ? { omittedStatementConstants } : {})
  };
}
