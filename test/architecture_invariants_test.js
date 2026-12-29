/**
 * Regression tests for architectural ownership and generated metadata.
 * These assert behavior and dependency direction, never module size.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TOPIC_MANIFEST, TOPIC_EQUATION_MANIFEST, loadTopic, loadTopics } from "../src/topics/index.js";
import { buildTopicMasteryTree, summarizeTopicMasteryTree } from "../src/ui/topic/topic_mastery_tree.js";
import { buildEquationMaterialProjection, formulaComplexity } from "../src/mastery/material.js";
import { configureMasteryModel, configureMasteryPool, loadMastery, recordAttempt, getMasteryDetails } from "../src/mastery/index.js";
const read = path => fs.readFileSync(new URL(path, import.meta.url), "utf8");
test("normal app startup uses a generated equation metadata projection, not all topic implementations", () => {
    const app = read("../app.js");
    assert.doesNotMatch(app, /loadAllTopics/);
    assert.match(app, /TOPIC_EQUATION_MANIFEST/);
    assert.match(app, /loadTopics\(selectedTopicIds\)/);
    assert.doesNotMatch(app, /await loadAllTopics\(/);
});
test("equation projection is complete but contains no engineering topic implementation", () => {
    assert.equal(TOPIC_EQUATION_MANIFEST.length, TOPIC_MANIFEST.length);
    const byId = new Map(TOPIC_EQUATION_MANIFEST.map(entry => [entry.id, entry]));
    for (const topic of TOPIC_MANIFEST) {
        const projection = byId.get(topic.id);
        assert.ok(projection, `missing equation metadata for ${topic.id}`);
        assert.ok(Array.isArray(projection.equations));
        for (const equation of projection.equations) {
            assert.equal(typeof equation.id, "string");
            assert.equal(typeof equation.masteryId, "string");
            assert.equal(typeof equation.name, "string");
            assert.equal(typeof equation.canonicalTex, "string");
            assert.equal(typeof equation.mastery, "boolean");
            assert.equal(typeof equation.solverCapable, "boolean");
            assert.equal("varsDb" in equation, false);
            assert.equal("createSystem" in equation, false);
            assert.equal("categoryPath" in equation, false);
        }
    }
});
test("one curriculum projection composes generated topics and MCQ bank leaves without merging registries", () => {
    const topicTree = read("../src/ui/topic/topic_mastery_tree.js");
    const model = read("../src/ui/topic/topic_mastery_tree_model.js");
    const drawer = read("../src/ui/sidebar_view.js");
    assert.equal((model.match(/function buildTopicMasteryTree\(/g) || []).length, 1);
    assert.match(model, /mcqManifests/);
    assert.match(model, /"mcq-set"/);
    assert.match(topicTree, /onSelectionChange\?\.\(\{ topicIds, mcqIds \}\)/);
    assert.doesNotMatch(drawer, /categoryPath|mastery-tree-topic|renderHierarchicalMasteryBars/);
    assert.doesNotMatch(read("../app.js"), /mcq_mastery_sidebar/);
});
test("topic mastery tree accepts arbitrary category depth from data", () => {
    const categoryPath = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
    const manifest = [{
            id: "deep_topic", title: "Deep Topic", subject: "Engineering", categoryPath
        }];
    const formulaProjection = [{
            id: "deep_topic",
            equations: [{ id: "eq_deep", masteryId: "eq_deep", name: "Deep equation", canonicalTex: "x=y", mastery: true }]
        }];
    const tree = buildTopicMasteryTree(manifest, formulaProjection);
    let current = tree[0];
    for (const segment of categoryPath) {
        current = current.children.find(child => child.label === segment);
        assert.ok(current, `missing path segment ${segment}`);
    }
    assert.equal(current.children[0].topicId, "deep_topic");
    assert.equal(current.children[0].children[0].equation.id, "eq_deep");
});
test("formula mastery is evaluated once and ancestors are aggregated in post-order", () => {
    const formulaProjection = [{
            id: "topic",
            equations: [
                { id: "eq_a", masteryId: "eq_a", name: "A", canonicalTex: "a=b", mastery: true },
                { id: "eq_b", masteryId: "eq_b", name: "B", canonicalTex: "b=c", mastery: true }
            ]
        }];
    const tree = buildTopicMasteryTree([{ id: "topic", title: "Topic", subject: "Engineering", categoryPath: [] }], formulaProjection);
    const calls = new Map();
    const summaries = summarizeTopicMasteryTree(tree, relation => {
        calls.set(relation.id, (calls.get(relation.id) || 0) + 1);
        return { score: relation.id === "eq_a" ? 0.25 : 0.75, hasAttempts: true };
    });
    assert.deepEqual([...calls.values()], [1, 1]);
    const root = summaries.get("subject:Engineering");
    assert.equal(root.observed, 2);
    assert.equal(root.score, 0.5);
});
test("loadTopics imports only requested leaves", async () => {
    const selected = TOPIC_MANIFEST.find(entry => entry.id.startsWith("couplings_"));
    assert.ok(selected);
    const loaded = await loadTopics([selected.id]);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, selected.id);
    assert.ok(await loadTopic(selected.id));
});
test("shared formula identities use one posterior while allocated material remains conserved", () => {
    const shared = {
        id: "eq_base_architecture_shared",
        masteryId: "eq_base_architecture_shared",
        name: "Shared equation",
        canonicalTex: "a = b",
        baseFormula: "a = b"
    };
    const projection = buildEquationMaterialProjection([
        { id: "topic_a", equations: [shared] },
        { id: "topic_b", equations: [shared] }
    ]);
    configureMasteryModel(projection.topics);
    configureMasteryPool(projection.topics);
    loadMastery();
    recordAttempt(shared, true, "topic_a");
    const fromA = getMasteryDetails(shared, "topic_a");
    const fromB = getMasteryDetails(shared, "topic_b");
    assert.equal(fromA.score, fromB.score);
    assert.equal(fromA.posteriorAlpha, fromB.posteriorAlpha);
    assert.equal(fromA.attempts, 1);
    assert.equal(fromB.attempts, 1);
    const shareA = projection.topics[0].equations[0].materialWeight;
    const shareB = projection.topics[1].equations[0].materialWeight;
    assert.ok(Math.abs(shareA + shareB - formulaComplexity(shared)) < 1e-9);
    const manifest = [
        { id: "topic_a", title: "Topic A", subject: "Engineering", categoryPath: [] },
        { id: "topic_b", title: "Topic B", subject: "Engineering", categoryPath: [] }
    ];
    const tree = buildTopicMasteryTree(manifest, projection.topics);
    const seen = [];
    const summaries = summarizeTopicMasteryTree(tree, (equation, topic) => {
        seen.push(topic.id);
        return getMasteryDetails(equation, topic);
    });
    assert.deepEqual(seen.sort(), ["topic_a", "topic_b"]);
    assert.equal(summaries.get("topic:topic_a").score, summaries.get("topic:topic_b").score);
    const subject = summaries.get("subject:Engineering");
    assert.equal(subject.total, 1, "shared identities count once at the common ancestor");
    assert.ok(Math.abs(subject.materialWeight - formulaComplexity(shared)) < 1e-12);
    assert.ok(Math.abs(subject.variance - fromA.posteriorVariance) < 1e-12, "shared topic references are perfectly correlated, not independent copies");
});
test("variadic spring topics reuse the same canonical equation entities", async () => {
    const [series, parallel] = await Promise.all([
        loadTopic("springs_series"),
        loadTopic("springs_parallel")
    ]);
    const seriesRate = series.equations.find(equation => equation.id === "eq_base_spring_system_rate");
    const parallelRate = parallel.equations.find(equation => equation.id === "eq_base_spring_system_rate");
    assert.ok(seriesRate && parallelRate);
    assert.strictEqual(seriesRate, parallelRate);
    const seriesElement = series.equations.find(equation => equation.masteryId === "eq_base_spring_element_rate");
    const parallelElement = parallel.equations.find(equation => equation.masteryId === "eq_base_spring_element_rate");
    assert.ok(seriesElement && parallelElement);
    assert.strictEqual(seriesElement, parallelElement);
});
test("shared common relations remain canonical and topic-agnostic", async () => {
    const ids = TOPIC_MANIFEST.filter(entry => entry.id.startsWith("couplings_")).map(entry => entry.id);
    const topics = await Promise.all(ids.map(loadTopic));
    const shared = topics.map(topic => topic.equations.find(rel => rel.id === "eq_base_shaft_omega"));
    assert.ok(shared.every(Boolean));
    assert.ok(shared.every(relation => relation === shared[0]));
    for (const relation of shared) {
        assert.equal("subject" in relation, false);
        assert.equal("category" in relation, false);
        assert.equal("categoryPath" in relation, false);
        assert.equal("topicId" in relation, false);
        assert.equal("topicTitle" in relation, false);
    }
});
test("Activity-type selection is distinct from Study/Test launch mode and launches one continuous session", () => {
    const html = read("../index.html");
    const app = read("../app.js");
    const launcher = read("../src/ui/study/study_launcher_view.js");
    const mcqView = read("../src/ui/mcq/mcq_view.js");
    assert.match(app, /export function dispatchStudyCommand\(command, payload\)/);
    assert.match(mcqView, /export function dispatchMcqCommand\(command, payload\)/);
    assert.match(html, /id="study-activity-selector"/);
    assert.doesNotMatch(html, /id="study-session-setup"|topic-dropdown-container/);
    assert.doesNotMatch(html, /id="app-mode-switch"/);
    assert.doesNotMatch(app, /app-mode-switch|renderStudySetupView|study-session-setup/);
    const sessionLauncher = read("../src/core/study/study_session_launcher.ts");
    const activityCoordinator = read("../src/ui/study/study_activity_coordinator.ts");
    assert.ok(app.includes("launchStudySession({"));
    assert.ok(sessionLauncher.includes("buildStudyActivityRecipe(launchSnapshot.activityTypes, {"));
    assert.ok(sessionLauncher.includes("topicIds: launchSnapshot.topicIds"));
    assert.ok(sessionLauncher.includes("services.getSelectedMcqSets(launchSnapshot.selectedMcqIds)"));
    assert.ok(sessionLauncher.includes("mcqBankIds: eligibleMcqBanks.map(bank => bank.id)"));
    assert.ok(sessionLauncher.includes("questionQuota: launchSnapshot.questionQuota"));
    assert.ok(sessionLauncher.includes("launchMode: launchSnapshot.launchMode"));
    assert.ok(sessionLauncher.includes("selectedActivityTypes: launchSnapshot.selectedActivityTypes"));
    assert.ok(sessionLauncher.includes("eligibleActivityTypes: launchSnapshot.activityTypes"));
    assert.ok(sessionLauncher.includes("mcqBankIds: launchSnapshot.selectedMcqIds"));
    assert.ok(sessionLauncher.includes("eligibleMcqBanks.map(bank => bank.id)"));
    assert.ok(sessionLauncher.includes('state?.status === "active"'));
    assert.ok(sessionLauncher.includes("services.setPending(false);"));
    assert.match(app, /configureStudyCommandDispatcher/);
    assert.match(app, /answer: payload => handleMcqAnswerCommand\(payload\)/);
    assert.match(app, /submit: payload => handleMcqSubmitCommand\(payload\)/);
    assert.match(app, /studyCommands\.dispatch\("start"/);
    assert.match(app, /completeCurrentStudyActivity\(payload\.status, payload\.details \|\| \{\}, payload\.activityId\)/);
    assert.match(app, /current\.activityId !== activityId/);
    assert.match(activityCoordinator, /activityId: activity\.activityId/);
    // The typed session-bar behavior is covered by study_launcher_view_test.js; avoid coupling this architecture test to an inline callback.
    assert.match(app, /recordStudyPreparationFailure\(studyState, activityId\)/);
    assert.match(activityCoordinator, /services\.recordPreparationFailure\(requestedActivityId\)/);
    assert.match(app, /STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT/);
    assert.match(activityCoordinator, /No question slot was consumed; end the session/);
    assert.match(read("../src/ui/mcq/mcq_view.js"), /dispatchMcqCommand\("answer"/);
    assert.match(read("../src/ui/mcq/mcq_view.js"), /dispatchMcqCommand\("submit"/);
    assert.match(read("../src/ui/mcq/mcq_view.js"), /dispatchStudyCommand\(command, payload\)/);
    assert.match(read("../src/core/study/study_commands.js"), /let activeStudyCommandDispatcher/);
    assert.doesNotMatch(read("../src/ui/mcq/mcq_view.js"), /createStudyCommandDispatcher/);
    assert.match(launcher, /Start Study session/);
    assert.match(launcher, /Questions per session/);
    assert.ok(launcher.includes("questionQuota: sessionSettings.questionCount"));
    assert.match(launcher, /Object\.assign\(sessionSettings, patch\)/);
    assert.match(launcher, /buildSessionSummaryText\(available, eligible, mcqQuestionCountMax, sessionSettings\.questionCount\)/);
    assert.match(app, /Object\.assign\(studySessionSettings, saved\.value\)/);
    assert.doesNotMatch(app.match(/function updateStudySessionSettings\(patch\) \{[\s\S]*?\n\}/)?.[0] || "", /renderStudyHome\(\)/);
    assert.doesNotMatch(launcher, /Start " \+ activity\.title/);
});
