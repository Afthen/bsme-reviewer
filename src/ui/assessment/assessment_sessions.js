import { createAssessmentRuntime } from "../../core/assessment/assessment_runtime.js";
import { evaluateAssessmentResponse } from "../../core/assessment/assessment_validation.js";
import { toGeneratedMcqSets } from "../../mcq/assessment_adapter.js";
const GENERATED_MCQ_SETS_KEY = "bsme.generatedMcqSets.v1";
const GENERATED_MCQ_SNAPSHOT_KEY = "bsme.generatedMcqSnapshot.v1";
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isMcqSetArray(value) {
    return Array.isArray(value) && value.length > 0 && value.every((set) => {
        if (!isRecord(set) || typeof set.id !== "string" || typeof set.title !== "string" ||
            !Array.isArray(set.questions) || set.questions.length === 0) {
            return false;
        }
        return set.questions.every((question) => isRecord(question) &&
            typeof question.id === "string" &&
            typeof question.q === "string" &&
            Array.isArray(question.options) &&
            question.options.every((option) => typeof option === "string"));
    });
}
function readStoredValue(key) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : null;
    }
    catch {
        return null;
    }
}
function createRuntimeSources(dependencies, topics, crossSubjectChance, knowledgeTopics = []) {
    const materialManifest = dependencies.getMaterialManifest?.();
    return {
        topics,
        ...(knowledgeTopics.length > 0 ? { knowledgeTopics } : {}),
        ...(dependencies.getMastery ? { getMastery: dependencies.getMastery } : {}),
        ...(dependencies.getTopicMastery ? { getTopicMastery: dependencies.getTopicMastery } : {}),
        ...(dependencies.topicManifest ? { topicManifest: dependencies.topicManifest } : {}),
        ...(materialManifest !== undefined ? { materialManifest } : {}),
        ...(dependencies.options ? { options: { ...dependencies.options, crossSubjectChance } } : {
            options: { crossSubjectChance }
        })
    };
}
export function createAssessmentSessionController(dependencies) {
    let active = false;
    const clearSession = () => {
        active = false;
        localStorage.removeItem(GENERATED_MCQ_SETS_KEY);
        localStorage.removeItem(GENERATED_MCQ_SNAPSHOT_KEY);
    };
    const showNotice = (message) => {
        const view = document.getElementById("view-mcq");
        if (!view)
            return;
        view.querySelector(".mcq-generated-notice")?.remove();
        const notice = document.createElement("p");
        notice.className = "mcq-generated-notice";
        notice.textContent = message;
        view.prepend(notice);
    };
    const mountMcqLauncher = (staticSets) => {
        const view = document.getElementById("view-mcq");
        if (!view || active)
            return;
        view.querySelector("#btn-generate-assessment-mcqs")?.closest(".mcq-generated-launcher")?.remove();
        const wrapper = document.createElement("div");
        wrapper.className = "mcq-generated-launcher";
        const button = document.createElement("button");
        button.id = "btn-generate-assessment-mcqs";
        button.type = "button";
        button.className = "btn btn-primary";
        button.textContent = "Generate MCQs";
        button.addEventListener("click", () => {
            void generateMcqReview(staticSets, button);
        });
        wrapper.appendChild(button);
        view.prepend(wrapper);
    };
    const restoreMcqSession = (staticSets) => {
        const generatedSets = readStoredValue(GENERATED_MCQ_SETS_KEY);
        const snapshot = readStoredValue(GENERATED_MCQ_SNAPSHOT_KEY);
        if (!isMcqSetArray(generatedSets) || snapshot === null) {
            clearSession();
            return false;
        }
        try {
            active = true;
            const restored = dependencies.mcq.restoreMcqStudyActivity(generatedSets, snapshot, () => {
                clearSession();
                dependencies.mcq.renderMcqSets(staticSets);
                mountMcqLauncher(staticSets);
            });
            if (!restored) {
                clearSession();
                return false;
            }
            return true;
        }
        catch (error) {
            console.error("Generated MCQ review could not be restored:", error);
            clearSession();
            showNotice("The saved generated MCQ review could not be restored because its source or response state changed. Generate a new review to continue.");
            return false;
        }
    };
    const generateMcqReview = async (staticSets, button = null, knowledgeOnly = false, mode = "study") => {
        if (button)
            button.disabled = true;
        try {
            const topics = await dependencies.getTopics();
            const knowledgeTopics = knowledgeOnly
                ? (dependencies.getKnowledgeTopics ? await dependencies.getKnowledgeTopics() : [])
                : [];
            if (topics.length === 0 && knowledgeTopics.length === 0) {
                showNotice("Select engineering topics in the curriculum hierarchy first.");
                return;
            }
            const runtime = createAssessmentRuntime(createRuntimeSources(dependencies, topics, 0.35, knowledgeTopics));
            const seed = `mcq-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
            const selectedModelIds = knowledgeOnly
                ? runtime.knowledge.models
                    .filter(model => knowledgeTopics.some(topic => topic.id === model.topicId))
                    .map(model => model.id)
                : undefined;
            const supportedRelations = knowledgeOnly
                ? runtime.knowledge.relations.filter(relation => (!selectedModelIds || selectedModelIds.includes(relation.modelId)) &&
                    (relation.kind === "vector-dot-product" ||
                        relation.kind === "vector-cross-product" ||
                        relation.sourceRelationId === "inclined-member-vertical-projection" ||
                        relation.sourceRelationId === "inclined-member-horizontal-projection"))
                : [];
            const supportedRelationCount = knowledgeOnly ? supportedRelations.length : 12;
            const vectorMethodCandidateCount = knowledgeOnly
                ? new Set(supportedRelations
                    .filter(relation => relation.kind === "vector-dot-product" || relation.kind === "vector-cross-product")
                    .map(relation => relation.modelId)).size
                : 0;
            const request = {
                count: knowledgeOnly ? supportedRelationCount + vectorMethodCandidateCount : 12,
                kinds: knowledgeOnly ? ["conceptual-mcq", "numerical-mcq"] : ["conceptual-mcq", "scenario-mcq", "numerical-mcq", "multi-step-mcq"],
                difficulty: ["intermediate"],
                seed,
                ...(selectedModelIds ? { modelIds: selectedModelIds } : {}),
                maxCompositionDepth: knowledgeOnly ? 0 : 2,
                maxCandidateEvaluations: Math.max(1, Math.min(500, runtime.knowledge.relations.length))
            };
            const result = runtime.engine.generate(runtime.knowledge, request);
            const generatedSets = [...toGeneratedMcqSets(result, runtime.knowledge)];
            const count = generatedSets.reduce((total, set) => total + set.questions.length, 0);
            if (count === 0) {
                showNotice("No validated equation-based MCQs could be generated from the selected topics yet.");
                return;
            }
            localStorage.setItem(GENERATED_MCQ_SETS_KEY, JSON.stringify(generatedSets));
            active = true;
            const onComplete = () => {
                clearSession();
                dependencies.mcq.renderMcqSets(staticSets);
                mountMcqLauncher(staticSets);
            };
            const started = mode === "test" && dependencies.mcq.startMcqExamActivity
                ? dependencies.mcq.startMcqExamActivity(generatedSets, count, 0, onComplete)
                : dependencies.mcq.startMcqStudyActivity(generatedSets, count, onComplete);
            if (!started) {
                clearSession();
                return;
            }
            const snapshot = dependencies.mcq.getMcqStudySnapshot();
            if (snapshot !== null)
                localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
        }
        catch (error) {
            console.error("Generated MCQ review could not start:", error);
            showNotice("Generated MCQ review could not start. Check the selected topic data and try again.");
        }
        finally {
            if (button)
                button.disabled = false;
        }
    };
    document.addEventListener(dependencies.mcq.eventName, () => {
        if (!active)
            return;
        const snapshot = dependencies.mcq.getMcqStudySnapshot();
        if (snapshot !== null)
            localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
    });
    const generateStructuredProblem = (topics, seed, maxCompositionDepth) => {
        const runtime = createAssessmentRuntime(createRuntimeSources(dependencies, topics, maxCompositionDepth > 1 ? 0.35 : 0));
        const request = {
            count: 1,
            kinds: ["structured-multi-step"],
            difficulty: ["intermediate"],
            seed,
            maxCompositionDepth,
            maxCandidateEvaluations: Math.max(50, topics.length * 4)
        };
        const result = runtime.engine.generate(runtime.knowledge, request);
        if (result.artifacts.length === 0) {
            console.warn("Structured assessment generation produced no validated artifact.", {
                status: result.status,
                diagnostics: result.diagnostics
            });
        }
        return result.artifacts[0] ?? null;
    };
    const generateProblem = (topics, seed, maxCompositionDepth) => {
        const runtime = createAssessmentRuntime(createRuntimeSources(dependencies, topics, maxCompositionDepth > 1 ? 0.35 : 0));
        const request = {
            count: 1,
            kinds: ["word-problem"],
            difficulty: ["intermediate"],
            seed,
            maxCompositionDepth,
            maxCandidateEvaluations: Math.max(1, topics.length)
        };
        const result = runtime.engine.generate(runtime.knowledge, request);
        if (result.artifacts.length === 0) {
            console.error("Word-problem assessment generation produced no validated artifact: " +
                JSON.stringify({ seed, status: result.status, diagnostics: result.diagnostics }));
        }
        return result.artifacts[0] ?? null;
    };
    return Object.freeze({
        isActive: () => active,
        hasSavedMcqSession: () => {
            const generatedSets = readStoredValue(GENERATED_MCQ_SETS_KEY);
            const snapshot = readStoredValue(GENERATED_MCQ_SNAPSHOT_KEY);
            return isMcqSetArray(generatedSets) && snapshot !== null;
        },
        mountMcqLauncher,
        restoreMcqSession,
        generateMcqReview,
        generateKnowledgeMcqReview: (staticSets, mode) => generateMcqReview(staticSets, null, true, mode),
        generateProblem,
        generateStructuredProblem,
        evaluateResponse: evaluateAssessmentResponse
    });
}
