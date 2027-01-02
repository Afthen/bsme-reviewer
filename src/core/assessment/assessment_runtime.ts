import { createAssessmentEngine } from "./assessment_engine.js";
import { parseMathAST } from "@cas/ast.js";
import { isolateVariable } from "@cas/algebra.js";
import { evaluatePhysicalAST } from "@cas/units/index.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";
import type { AssessmentProblemCandidate, AssessmentProblemProvider } from "./assessment_engine.js";
import { createEngineeringKnowledgeTheory } from "@core/knowledge/engineering_theory.js";
import type { EngineeringKnowledgeTheory, KnowledgeTopicInput } from "@core/knowledge/engineering_theory.js";
import { generateSelectedProblem } from "@core/problem/problem_selection.js";
import {
  buildReplayPlan,
  encodeProblemCode,
  encodeReplaySeed,
  GENERATOR_VERSION
} from "@core/problem/problem_code.js";
import type { CrossSubjectProblem } from "@core/knowledge/topic_connections.js";
import type { GeneratedProblem } from "@core/problem/problem_types.js";
import { createStudySeededRandom } from "@core/study/study_session.js";
import type { AssessmentEngine, AssessmentGenerationRequest } from "./assessment_types.js";

export const QUICK_ANSWER_ATTEMPT_LIMIT = 5;

type SelectionArguments = Parameters<typeof generateSelectedProblem>;

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export interface AssessmentRuntimeSources {
  readonly topics: SelectionArguments[0];
  readonly knowledgeTopics?: readonly KnowledgeTopicInput[];
  readonly getMastery?: SelectionArguments[1];
  readonly getTopicMastery?: SelectionArguments[2];
  readonly topicManifest?: SelectionArguments[3];
  readonly materialManifest?: SelectionArguments[5];
  readonly options?: SelectionArguments[6];
}

export interface AssessmentRuntime {
  readonly knowledge: EngineeringKnowledgeTheory;
  readonly engine: AssessmentEngine;
}

/**
 * Replays the generated solution from givens and registered constants only.
 * Target/intermediate values from the topic's createSystem factory are excluded;
 * each target is recomputed from its isolated equation AST.
 */
export function evaluateGeneratedProblemTrace(problem: GeneratedProblem): Readonly<Record<string, number>> | null {
  if (!problem || problem.givens.length === 0 || problem.solution.length === 0) return null;
  try {
  const oracleState: Record<string, unknown> = {
    ...(problem.system.sys ? { sys: problem.system.sys } : {}),
    _u: { ...(problem.system._u ?? {}) }
  };
  for (const key of Object.keys(CONSTANTS_DB)) {
    const value = problem.system[key];
    if (typeof value === "number" && Number.isFinite(value)) oracleState[key] = value;
  }
  for (const [key, metadata] of Object.entries(problem.varsDb)) {
    if (metadata?.isConstant !== true) continue;
    const value = problem.system[key];
    if (typeof value === "number" && Number.isFinite(value)) oracleState[key] = value;
  }
  for (const given of problem.givens) {
    const value = problem.system[given];
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    oracleState[given] = value;
  }

  const relations = [...problem.equations, ...problem.solverRelations];
  for (const step of problem.solution) {
    let rhsExpression = step.rhsExpr;
    if (!nonEmpty(rhsExpression)) {
      const relationId = step.eqId ?? step.masteryId;
      const equation = relations.find(item => item.id === relationId)?.baseFormula;
      if (!nonEmpty(equation)) return null;
      const isolated = isolateVariable(equation, step.targetVar, problem.varsDb);
      if (!isolated.success || !nonEmpty(isolated.isolatedRhs)) return null;
      rhsExpression = isolated.isolatedRhs;
    }
    const ast = parseMathAST(rhsExpression);
    if (!ast) return null;
    const evaluated = evaluatePhysicalAST(ast, oracleState, step.targetVar, problem.varsDb, step.requiredUnits ?? null);
    if (typeof evaluated.value !== "number" || !Number.isFinite(evaluated.value)) return null;
    if (typeof step.expectedVal === "number" && Number.isFinite(step.expectedVal)) {
      const tolerance = 1e-8 * Math.max(1, Math.abs(evaluated.value));
      if (Math.abs(evaluated.value - step.expectedVal) > tolerance) return null;
    }
    oracleState[step.targetVar] = evaluated.value;
  }

  const trace: Record<string, number> = {};
  for (const step of problem.solution) {
    const value = oracleState[step.targetVar];
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    trace[step.targetVar] = value;
  }
  const goalVar = problem.goalVar ?? problem.targets?.[0] ?? problem.solution.at(-1)?.targetVar;
  if (!goalVar || !Number.isFinite(trace[goalVar])) return null;
  return Object.freeze(trace);
  } catch {
    return null;
  }
}

/** Returns the independently replayed final target value. */
export function evaluateGeneratedProblemOracle(problem: GeneratedProblem): number | null {
  const trace = evaluateGeneratedProblemTrace(problem);
  const goalVar = problem?.goalVar ?? problem?.targets?.[0] ?? problem?.solution?.at(-1)?.targetVar;
  return trace && goalVar && Number.isFinite(trace[goalVar]) ? trace[goalVar] ?? null : null;
}

function withSeededRandom<T>(random: () => number, action: () => T): T {
  const originalRandom = Math.random;
  Math.random = random;
  try {
    return action();
  } finally {
    Math.random = originalRandom;
  }
}

/**
 * Bridges the existing generated-problem pipeline into the unified assessment
 * contract. The seeded synchronous scope makes legacy Math.random-based topic
 * factories reproducible while always restoring the host random source.
 */
function createProblemProvider(sources: AssessmentRuntimeSources): AssessmentProblemProvider {
  return {
    generate(_knowledge, model, request) {
      const seed = `${request.seed}|${model.topicId}`;
      const structuredRequest = request.kinds.includes("structured-multi-step");
      const existingProfile = sources.options?.generationProfile ?? {};
      const baseOptions = {
        ...(sources.options ?? {}),
        ...(structuredRequest ? {
          generationProfile: {
            ...existingProfile,
            minimumSteps: Math.max(2, Number.isSafeInteger(existingProfile.minimumSteps)
              ? Number(existingProfile.minimumSteps)
              : 1),
            disableFading: true
          }
        } : {}),
        statementSeed: seed
      };
      const makeTrackedRandom = () => {
        const base = createStudySeededRandom(seed);
        let draws = 0;
        const random = () => { draws += 1; return base(); };
        return { random, count: () => draws };
      };
      const attemptTracked = makeTrackedRandom();
      let attemptStartDraw = 0;
      const attemptOptions = {
        ...baseOptions,
        crossSubjectChance: request.maxCompositionDepth > 1
          ? sources.options?.crossSubjectChance ?? 0.35
          : 0,
        onAttemptStart: () => { attemptStartDraw = attemptTracked.count(); }
      };
      let selected = withSeededRandom(attemptTracked.random, () => generateSelectedProblem(
        sources.topics,
        sources.getMastery,
        sources.getTopicMastery,
        sources.topicManifest,
        attemptTracked.random,
        sources.materialManifest,
        attemptOptions
      ));
      if (!selected) return null;
      let replaySeed = seed;
      let replayOffset = attemptStartDraw;
      let replayOptions = attemptOptions;

      let crossSubject = selected.generationMode === "cross-subject";
      let composite = crossSubject ? selected.problem as CrossSubjectProblem : null;
      let sourceModelIds = crossSubject
        ? [...new Set(composite?.sourceTopicIds ?? [])].sort()
        : [selected.problem.topicId];
      if (sourceModelIds.length > request.maxCompositionDepth) {
        const fallbackTracked = makeTrackedRandom();
        let fallbackStartDraw = 0;
        const fallbackOptions = {
          ...baseOptions,
          crossSubjectChance: 0,
          onAttemptStart: () => { fallbackStartDraw = fallbackTracked.count(); }
        };
        selected = withSeededRandom(fallbackTracked.random, () => generateSelectedProblem(
          sources.topics,
          sources.getMastery,
          sources.getTopicMastery,
          sources.topicManifest,
          fallbackTracked.random,
          sources.materialManifest,
          fallbackOptions
        ));
        if (!selected) return null;
        replaySeed = seed;
        replayOffset = fallbackStartDraw;
        replayOptions = fallbackOptions;
        crossSubject = false;
        composite = null;
        sourceModelIds = [selected.problem.topicId];
      }
      const compositionId = crossSubject ? composite?.compositionId ?? selected.problem.topicId : null;
      if (sourceModelIds.length === 0) return null;

      const oracleStepValues = evaluateGeneratedProblemTrace(selected.problem);
      const goalVar = selected.problem.goalVar ?? selected.problem.targets?.[0] ?? selected.problem.solution.at(-1)?.targetVar;
      const oracleExpectedValue = goalVar && oracleStepValues ? oracleStepValues[goalVar] : null;
      if (!oracleStepValues || typeof oracleExpectedValue !== "number") return null;
      let problemWithCode = selected.problem;
      if (!crossSubject && selected.problem.topicId === selected.topic.id) {
        const profile = replayOptions.generationProfile as Record<string, unknown> | undefined;
        const generationProfile = profile ? {
          ...(typeof profile.minimumSteps === "number" ? { minimumSteps: profile.minimumSteps } : {}),
          ...(profile.disableFading === true ? { disableFading: true } : {}),
          ...(profile.quickAnswerOnly === true ? { quickAnswerOnly: true } : {})
        } : undefined;
        const problemCode = encodeProblemCode({
          topicId: selected.problem.topicId,
          seed: encodeReplaySeed({
            originalSeed: replaySeed === seed ? seed : replaySeed,
            drawOffset: replayOffset,
            ...(generationProfile ? { generationProfile } : {}),
            plan: buildReplayPlan(selected.problem)
          }),
          unitSystem: selected.problem.system.sys as "SI" | "US" | "MIXED",
          version: GENERATOR_VERSION
        });
        problemWithCode = { ...selected.problem, problemCode };
      }
      const candidate: AssessmentProblemCandidate = {
        problem: problemWithCode,
        topic: selected.topic,
        generationMode: selected.generationMode,
        sourceModelIds,
        compositionId,
        oracleId: `${selected.problem.topicId}:premise-ast-replay:v1`,
        oracleExpectedValue,
        oracleStepValues,
        absoluteTolerance: 1e-8,
        relativeTolerance: 1e-8
      };
      return candidate;
    }
  };
}

export function createQuickAnswerFilteringProvider(
  inner: AssessmentProblemProvider,
  limit: number
): AssessmentProblemProvider {
  return {
    generate(knowledge, model, request) {
      for (let attempt = 0; attempt < limit; attempt += 1) {
        const attemptRequest = attempt === 0
          ? request
          : { ...request, seed: `${request.seed}:quick:${attempt}` };
        const candidate = inner.generate(knowledge, model, attemptRequest);
        if (!candidate) continue;
        if (!candidate.problem?.quickAnswer) continue;
        return candidate;
      }
      return null;
    }
  };
}

export function createAssessmentRuntime(sources: AssessmentRuntimeSources): AssessmentRuntime {
  const knowledge = createEngineeringKnowledgeTheory([...sources.topics, ...(sources.knowledgeTopics ?? [])]);
  const baseProvider = createProblemProvider(sources);
  const quickAnswerOnly = sources.options?.generationProfile?.quickAnswerOnly === true;
  const problemProvider = quickAnswerOnly
    ? createQuickAnswerFilteringProvider(baseProvider, QUICK_ANSWER_ATTEMPT_LIMIT)
    : baseProvider;
  const engine = createAssessmentEngine({ problemProvider });
  return Object.freeze({ knowledge, engine });
}

export function generateAssessmentBatch(
  runtime: AssessmentRuntime,
  request: AssessmentGenerationRequest
) {
  return runtime.engine.generate(runtime.knowledge, request);
}
