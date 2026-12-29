import { createAssessmentEngine } from "@core/assessment/assessment_engine.js";
import { parseMathAST } from "@cas/ast.js";
import { isolateVariable } from "@cas/algebra.js";
import { evaluatePhysicalAST } from "@cas/units/index.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";
import { createEngineeringKnowledgeTheory } from "@core/knowledge/engineering_theory.js";
import { generateSelectedProblem } from "@core/problem/problem_selection.js";
import { createStudySeededRandom } from "@core/study/study_session.js";
function nonEmpty(value) {
    return typeof value === "string" && value.trim().length > 0;
}
/**
 * Replays the generated solution from givens and registered constants only.
 * Target/intermediate values from the topic's createSystem factory are excluded;
 * each target is recomputed from its isolated equation AST.
 */
export function evaluateGeneratedProblemTrace(problem) {
    if (!problem || problem.givens.length === 0 || problem.solution.length === 0)
        return null;
    try {
        const oracleState = {
            ...(problem.system.sys ? { sys: problem.system.sys } : {}),
            _u: { ...(problem.system._u ?? {}) }
        };
        for (const key of Object.keys(CONSTANTS_DB)) {
            const value = problem.system[key];
            if (typeof value === "number" && Number.isFinite(value))
                oracleState[key] = value;
        }
        for (const [key, metadata] of Object.entries(problem.varsDb)) {
            if (metadata?.isConstant !== true)
                continue;
            const value = problem.system[key];
            if (typeof value === "number" && Number.isFinite(value))
                oracleState[key] = value;
        }
        for (const given of problem.givens) {
            const value = problem.system[given];
            if (typeof value !== "number" || !Number.isFinite(value))
                return null;
            oracleState[given] = value;
        }
        const relations = [...problem.equations, ...problem.solverRelations];
        for (const step of problem.solution) {
            let rhsExpression = step.rhsExpr;
            if (!nonEmpty(rhsExpression)) {
                const relationId = step.eqId ?? step.masteryId;
                const equation = relations.find(item => item.id === relationId)?.baseFormula;
                if (!nonEmpty(equation))
                    return null;
                const isolated = isolateVariable(equation, step.targetVar, problem.varsDb);
                if (!isolated.success || !nonEmpty(isolated.isolatedRhs))
                    return null;
                rhsExpression = isolated.isolatedRhs;
            }
            const ast = parseMathAST(rhsExpression);
            if (!ast)
                return null;
            const evaluated = evaluatePhysicalAST(ast, oracleState, step.targetVar, problem.varsDb, step.requiredUnits ?? null);
            if (typeof evaluated.value !== "number" || !Number.isFinite(evaluated.value))
                return null;
            if (typeof step.expectedVal === "number" && Number.isFinite(step.expectedVal)) {
                const tolerance = 1e-8 * Math.max(1, Math.abs(evaluated.value));
                if (Math.abs(evaluated.value - step.expectedVal) > tolerance)
                    return null;
            }
            oracleState[step.targetVar] = evaluated.value;
        }
        const trace = {};
        for (const step of problem.solution) {
            const value = oracleState[step.targetVar];
            if (typeof value !== "number" || !Number.isFinite(value))
                return null;
            trace[step.targetVar] = value;
        }
        const goalVar = problem.goalVar ?? problem.targets?.[0] ?? problem.solution.at(-1)?.targetVar;
        if (!goalVar || !Number.isFinite(trace[goalVar]))
            return null;
        return Object.freeze(trace);
    }
    catch {
        return null;
    }
}
/** Returns the independently replayed final target value. */
export function evaluateGeneratedProblemOracle(problem) {
    const trace = evaluateGeneratedProblemTrace(problem);
    const goalVar = problem?.goalVar ?? problem?.targets?.[0] ?? problem?.solution?.at(-1)?.targetVar;
    return trace && goalVar && Number.isFinite(trace[goalVar]) ? trace[goalVar] ?? null : null;
}
function withSeededRandom(random, action) {
    const originalRandom = Math.random;
    Math.random = random;
    try {
        return action();
    }
    finally {
        Math.random = originalRandom;
    }
}
/**
 * Bridges the existing generated-problem pipeline into the unified assessment
 * contract. The seeded synchronous scope makes legacy Math.random-based topic
 * factories reproducible while always restoring the host random source.
 */
function createProblemProvider(sources) {
    return {
        generate(_knowledge, model, request) {
            const seed = `${request.seed}|${model.topicId}`;
            const random = createStudySeededRandom(seed);
            const structuredRequest = request.kinds.includes("structured-multi-step");
            const existingProfile = sources.options?.generationProfile ?? {};
            const options = {
                ...(sources.options ?? {}),
                crossSubjectChance: request.maxCompositionDepth > 1
                    ? sources.options?.crossSubjectChance ?? 0.35
                    : 0,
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
            let selected = withSeededRandom(random, () => generateSelectedProblem(sources.topics, sources.getMastery, sources.getTopicMastery, sources.topicManifest, random, sources.materialManifest, options));
            if (!selected)
                return null;
            let crossSubject = selected.generationMode === "cross-subject";
            let composite = crossSubject ? selected.problem : null;
            let sourceModelIds = crossSubject
                ? [...new Set(composite?.sourceTopicIds ?? [])].sort()
                : [selected.problem.topicId];
            if (sourceModelIds.length > request.maxCompositionDepth) {
                selected = withSeededRandom(random, () => generateSelectedProblem(sources.topics, sources.getMastery, sources.getTopicMastery, sources.topicManifest, random, sources.materialManifest, { ...options, crossSubjectChance: 0 }));
                if (!selected)
                    return null;
                crossSubject = false;
                composite = null;
                sourceModelIds = [selected.problem.topicId];
            }
            const compositionId = crossSubject ? composite?.compositionId ?? selected.problem.topicId : null;
            if (sourceModelIds.length === 0)
                return null;
            const oracleStepValues = evaluateGeneratedProblemTrace(selected.problem);
            const goalVar = selected.problem.goalVar ?? selected.problem.targets?.[0] ?? selected.problem.solution.at(-1)?.targetVar;
            const oracleExpectedValue = goalVar && oracleStepValues ? oracleStepValues[goalVar] : null;
            if (!oracleStepValues || typeof oracleExpectedValue !== "number")
                return null;
            const candidate = {
                problem: selected.problem,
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
export function createAssessmentRuntime(sources) {
    const knowledge = createEngineeringKnowledgeTheory([...sources.topics, ...(sources.knowledgeTopics ?? [])]);
    const engine = createAssessmentEngine({ problemProvider: createProblemProvider(sources) });
    return Object.freeze({ knowledge, engine });
}
export function generateAssessmentBatch(runtime, request) {
    return runtime.engine.generate(runtime.knowledge, request);
}
