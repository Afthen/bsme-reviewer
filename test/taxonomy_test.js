/**
 * test/taxonomy_test.js
 * Regression tests for complexity-derived, recursively aggregated mastery.
 */
import test from "node:test";
import assert from "node:assert/strict";
if (typeof globalThis.localStorage === "undefined") {
    const store = {};
    globalThis.localStorage = {
        getItem: key => store[key] ?? null,
        setItem: (key, value) => { store[key] = String(value); },
        removeItem: key => { delete store[key]; },
        clear: () => { Object.keys(store).forEach(key => delete store[key]); }
    };
}
import { getTopicAncestors, configureMasteryModel, configureMasteryPool, recordAttempt, recordEquationSelectionAttempt, getDecayedMastery, getMasteryDetails, loadMastery, saveMastery, getMasteryWorkClock, penalizeAncestors, reinforceAncestors, exportMasteryJSON, importMasteryJSON, recordUnitConversionAttempt, getUnitConversionMastery } from "../src/mastery/index.js";
import { buildEquationMaterialProjection, formulaComplexity } from "../src/mastery/material.js";
import { phi } from "../src/mastery/constants.js";
import { generateAutonomousProblem } from "../src/core/problem/problem_gen.js";
import { recordQuestionAttempt, getQuestionRecord } from "../src/mcq/engine.js";
import { STORAGE_KEY_MASTERY, STORAGE_KEY_MASTERY_WORK, STORAGE_KEY_MASTERY_VECTOR, STORAGE_KEY_LEGACY_MASTERY, validateMasteryReplicas, readMasteryStore, readMasteryWorkClock } from "../src/mastery/storage.js";
import { saveProblemSession, loadProblemSession, restoreProblemSession, clearProblemSession, PROBLEM_SESSION_STORAGE_KEY } from "../src/core/problem/problem_session.js";
const easy = { id: "eq_easy", baseFormula: "x = a" };
const hard = { id: "eq_hard", baseFormula: "y = (a + b) * (c + d)" };
function reset(topics = [{ id: "test_topic", equations: [easy, hard] }]) {
    localStorage.clear();
    configureMasteryModel(topics);
    configureMasteryPool(topics);
    loadMastery();
}
test("topic ancestry preserves arbitrary recursive category paths", () => {
    assert.deepEqual(getTopicAncestors({
        id: "couplings_flexible_universal_joint",
        subject: "Machine Design",
        category: "Couplings",
        categoryPath: ["Couplings", "Flexible", "Kinematic Joints"]
    }), [
        "couplings_flexible_universal_joint",
        "Kinematic Joints",
        "Flexible",
        "Couplings",
        "Machine Design"
    ]);
    assert.deepEqual(getTopicAncestors("standalone_topic"), ["standalone_topic"]);
    assert.deepEqual(getTopicAncestors(null), []);
});
test("complexity is a structural AST measure, not a raw token or parenthesis count", () => {
    const simple = formulaComplexity({ baseFormula: "x = a" });
    const grouped = formulaComplexity({ baseFormula: "x = (((a)))" });
    const composed = formulaComplexity({ baseFormula: "x = a * b + c" });
    assert.equal(simple, grouped);
    const canonicalEquation = {
        id: "eq_generated_complexity",
        canonicalTex: "x = (a + b) * (c + d)",
        baseFormula: "x = (a + b) * (c + d)"
    };
    const generated = buildEquationMaterialProjection([
        { id: "generated_topic", equations: [canonicalEquation] }
    ]).topics[0].equations[0];
    assert.equal(generated.complexity, formulaComplexity(canonicalEquation), "generated lightweight metadata must preserve the canonical AST-derived complexity");
    assert.equal(formulaComplexity(generated), formulaComplexity(canonicalEquation));
    assert.ok(composed > simple);
    assert.equal(formulaComplexity({ canonicalTex: "\\sigma = \\frac{F}{A}" }) > 0, true);
});
test("shared formula mass is divided by owning topic count and conserved globally", () => {
    const shared = { id: "eq_shared_material", masteryId: "shared_material", baseFormula: "p = F / A" };
    const unique = { id: "eq_unique_material", baseFormula: "q = W / t" };
    const projection = buildEquationMaterialProjection([
        { id: "topic_a", equations: [shared, unique] },
        { id: "topic_b", equations: [shared] }
    ]);
    const aShared = projection.topics[0].equations.find(eq => eq.masteryId === "shared_material");
    const bShared = projection.topics[1].equations.find(eq => eq.masteryId === "shared_material");
    const aUnique = projection.topics[0].equations.find(eq => eq.id === "eq_unique_material");
    assert.ok(Math.abs(aShared.materialWeight - bShared.materialWeight) < 1e-12);
    assert.ok(Math.abs(aShared.materialWeight + bShared.materialWeight + aUnique.materialWeight -
        projection.materialMass) < 1e-12);
    assert.equal(projection.materialCount, 2);
});
test("same-topic variants contribute one conserved material leaf", () => {
    const variantA = {
        id: "eq_variant_a",
        masteryId: "shared_variant",
        baseFormula: "x = a"
    };
    const variantB = {
        id: "eq_variant_b",
        masteryId: "shared_variant",
        baseFormula: "x = b"
    };
    const otherTopicCopy = {
        id: "eq_variant_c",
        masteryId: "shared_variant",
        baseFormula: "x = c"
    };
    const projection = buildEquationMaterialProjection([
        { id: "variant_topic", equations: [variantA, variantB] },
        { id: "variant_other_topic", equations: [otherTopicCopy] }
    ]);
    const a = projection.topics[0].equations[0];
    const b = projection.topics[0].equations[1];
    const c = projection.topics[1].equations[0];
    assert.ok(a.materialWeight > 0);
    assert.equal(b.materialWeight, 0, "a second variant in the same topic is a reference, not new material");
    assert.ok(c.materialWeight > 0);
    assert.ok(Math.abs(a.materialWeight + c.materialWeight -
        formulaComplexity(variantA)) < 1e-12);
});
test("nonassessable equations remain displayable but never enter the evidence measure", () => {
    const hidden = {
        id: "eq_nonassessable",
        baseFormula: "x = a + b",
        mastery: false
    };
    const topic = { id: "nonassessable_topic", equations: [hidden] };
    reset([topic]);
    assert.equal(recordAttempt(hidden, true, topic.id), false);
    assert.equal(getMasteryWorkClock(), 0);
    assert.equal(getMasteryDetails(hidden, topic).hasAttempts, false);
});
test("lazy topic loading extends identity resolution without invalidating existing formula state", () => {
    const shared = {
        id: "eq_lazy_identity",
        masteryId: "family_lazy_identity",
        baseFormula: "x = a"
    };
    const first = { id: "lazy_topic_a", equations: [shared] };
    const second = { id: "lazy_topic_b", equations: [shared] };
    reset([first]);
    recordAttempt("eq_lazy_identity", true, first.id);
    const before = getMasteryDetails(shared, first);
    configureMasteryModel([second]);
    configureMasteryPool([second]);
    const after = getMasteryDetails("eq_lazy_identity", second);
    assert.equal(after.key, "family_lazy_identity");
    assert.equal(after.score, before.score);
    assert.equal(after.attempts, before.attempts);
});
test("legacy browser mastery histories migrate into v4 once without erasing v4 evidence", () => {
    const legacyFormula = { id: "eq_legacy_storage_migration", baseFormula: "x = a" };
    const topic = { id: "legacy_storage_migration_topic", equations: [legacyFormula] };
    localStorage.clear();
    configureMasteryModel([topic]);
    configureMasteryPool([topic]);
    const priorV4Work = 0.25;
    localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify({
        [legacyFormula.id]: {
            successes: 1,
            failures: 0,
            attempts: 1,
            lastWork: 0
        }
    }));
    localStorage.setItem(STORAGE_KEY_MASTERY_WORK, String(priorV4Work));
    localStorage.setItem(STORAGE_KEY_LEGACY_MASTERY, JSON.stringify({
        [legacyFormula.id]: {
            attempts: [true, false, true],
            lastTick: 17
        }
    }));
    loadMastery();
    const migrated = getMasteryDetails(legacyFormula, topic);
    const retention = Math.exp(-formulaComplexity(legacyFormula) * priorV4Work);
    assert.equal(migrated.hasEvidence, true);
    assert.equal(migrated.attempts, 4);
    assert.ok(Math.abs(migrated.successes - 3 * retention) < 1e-12, "legacy successes and existing v4 successes are expressed at the current work coordinate");
    assert.ok(Math.abs(migrated.failures - retention) < 1e-12);
    assert.equal(readMasteryStore()[legacyFormula.id].lastWork, priorV4Work);
    assert.ok(localStorage.getItem(STORAGE_KEY_LEGACY_MASTERY), "the previous browser store remains intact as an archive");
    loadMastery();
    assert.equal(getMasteryDetails(legacyFormula, topic).attempts, 4, "a subsequent load must not import the same legacy history a second time");
});
test("unseen material starts at zero selection mastery and repeated failures retain maximum weakness", () => {
    const topic = { id: "neutral_prior_topic", equations: [easy] };
    reset([topic]);
    const unseen = getMasteryDetails(easy, topic);
    assert.equal(unseen.hasAttempts, false);
    assert.equal(unseen.hasEvidence, false);
    assert.equal(unseen.evidenceState, "unassessed");
    assert.equal(unseen.score, 0.5, "Bayesian posterior remains the neutral prior");
    assert.equal(unseen.selectionMastery, 0, "unseen material has zero selection mastery");
    assert.equal(unseen.selectionWeakness, 1, "unseen material retains maximum selection weakness");
    assert.equal(getDecayedMastery(easy, topic), 0);
    assert.equal(unseen.posteriorAlpha, unseen.posteriorBeta);
    recordAttempt(easy, false, topic.id);
    recordAttempt(easy, false, topic.id);
    recordAttempt(easy, false, topic.id);
    const failed = getMasteryDetails(easy, topic);
    assert.equal(failed.hasAttempts, true);
    assert.equal(failed.attempts, 3, "repeated failures remain distinct historical attempts");
    assert.ok(failed.score < 0.5);
    assert.ok(failed.posteriorBeta > failed.posteriorAlpha);
    assert.equal(failed.evidenceState, "retained");
    assert.equal(failed.selectionMastery, 0, "all-failure retained evidence remains maximum weakness");
    assert.equal(getDecayedMastery(easy, topic), failed.selectionMastery);
});
test("the same correct observation moves an easy formula more than a hard formula", () => {
    const topic = { id: "difficulty_topic", equations: [easy, hard] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    recordAttempt(hard, true, topic.id);
    const easyMastery = getMasteryDetails(easy, topic);
    const hardMastery = getMasteryDetails(hard, topic);
    assert.ok(formulaComplexity(hard) > formulaComplexity(easy));
    assert.ok(easyMastery.score > hardMastery.score);
    assert.ok(hardMastery.score > 0.5);
});
test("hard formulas lose retained evidence faster under identical curriculum work", () => {
    const topic = { id: "forgetting_topic", equations: [easy, hard] };
    localStorage.clear();
    configureMasteryModel([topic]);
    const scale = configureMasteryPool([topic]);
    localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify({
        eq_easy: { successes: 10, failures: 0, attempts: 10, lastWork: 0 },
        eq_hard: { successes: 10, failures: 0, attempts: 10, lastWork: 0 }
    }));
    localStorage.setItem(STORAGE_KEY_MASTERY_WORK, String(scale.materialCount / scale.materialMass));
    loadMastery();
    const easyDetails = getMasteryDetails(easy, topic);
    const hardDetails = getMasteryDetails(hard, topic);
    assert.ok(hardDetails.decayMultiplier < easyDetails.decayMultiplier);
    assert.ok(hardDetails.successes < easyDetails.successes);
});
test("an attempt ages other formulas but never ages its own newly recorded evidence", () => {
    const other = { id: "eq_other_work", baseFormula: "z = p + q" };
    const topic = { id: "self_exclusion_topic", equations: [easy, other] };
    const scale = configureMasteryModel([topic]);
    configureMasteryPool([topic]);
    localStorage.clear();
    loadMastery();
    recordAttempt(easy, true, topic.id);
    const afterFirst = getMasteryDetails(easy, topic);
    assert.equal(afterFirst.successes, 1);
    assert.equal(afterFirst.decayMultiplier, 1);
    recordAttempt(easy, true, topic.id);
    const afterSecond = getMasteryDetails(easy, topic);
    assert.equal(afterSecond.successes, 2);
    assert.equal(afterSecond.failures, 0);
    assert.ok(afterSecond.score > afterFirst.score, "repeated practice on the same formula must accumulate learning");
    const beforeOther = getMasteryDetails(easy, topic);
    recordAttempt(other, true, topic.id);
    const afterOther = getMasteryDetails(easy, topic);
    assert.ok(afterOther.successes < beforeOther.successes, "work on another formula must age the first formula's retained evidence");
    assert.ok(afterOther.decayMultiplier < 1);
    assert.ok(scale.materialMass > 0);
});
test("fully forgotten evidence converges to the same neutral estimate as unseen material", () => {
    const topic = { id: "forget_to_prior_topic", equations: [easy] };
    configureMasteryModel([topic]);
    const scale = configureMasteryPool([topic]);
    localStorage.clear();
    localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify({
        eq_easy: { successes: 10, failures: 0, attempts: 10, lastWork: 0 }
    }));
    localStorage.setItem(STORAGE_KEY_MASTERY_WORK, String(1000 / scale.meanComplexity));
    loadMastery();
    const forgotten = getMasteryDetails(easy, topic);
    assert.equal(forgotten.score, 0.5);
    assert.equal(forgotten.hasEvidence, false);
    assert.equal(forgotten.hasAttempts, true);
    assert.equal(forgotten.evidenceState, "decayed");
    assert.equal(forgotten.selectionMastery, 0);
    assert.equal(forgotten.selectionWeakness, 1);
    assert.equal(forgotten.attempts, 10);
});
test("fully correct material reaches the exact selection endpoint and then decays with work exposure", () => {
    const topic = { id: "selection_endpoint_topic", equations: [easy, hard] };
    reset([topic]);
    const initial = getMasteryDetails(easy, topic);
    assert.equal(initial.selectionMastery, 0);
    while (getMasteryDetails(easy, topic).attempts < initial.complexity) {
        recordAttempt(easy, true, topic.id);
    }
    const mastered = getMasteryDetails(easy, topic);
    assert.equal(mastered.observedMastery, 1);
    assert.equal(mastered.selectionEvidenceCoverage, 1);
    assert.equal(mastered.decayMultiplier, 1);
    assert.equal(mastered.selectionMastery, 1, "all-correct evidence at the complexity-scaled attempt threshold reaches exact 100%");
    assert.equal(mastered.selectionWeakness, 0);
    assert.equal(getDecayedMastery(easy, topic), 1);
    recordAttempt(hard, true, topic.id);
    const decayed = getMasteryDetails(easy, topic);
    assert.equal(decayed.hasAttempts, true);
    assert.equal(decayed.hasEvidence, true);
    assert.ok(decayed.decayMultiplier < 1);
    assert.ok(decayed.selectionMastery < 1, "work on another formula reduces selection mastery through the existing decay clock");
    assert.ok(decayed.selectionMastery > 0);
    assert.equal(getDecayedMastery(easy, topic), decayed.selectionMastery);
});
test("changing the active review pool changes only future exposure increments", () => {
    const first = { id: "pool_first", equations: [easy] };
    const secondEquation = { id: "eq_pool_second", baseFormula: "z = p + q + r" };
    const second = { id: "pool_second", equations: [secondEquation] };
    configureMasteryModel([first, second]);
    configureMasteryPool([first]);
    localStorage.clear();
    loadMastery();
    recordAttempt(easy, true, first.id);
    const beforePoolChange = getMasteryWorkClock();
    const beforeDetails = getMasteryDetails(easy, first);
    assert.equal(beforeDetails.decayMultiplier, 1);
    configureMasteryPool([second]);
    assert.equal(getMasteryWorkClock(), beforePoolChange);
    assert.equal(getMasteryDetails(easy, first).decayMultiplier, 1, "changing the pool must not rescale previously accumulated exposure");
    recordAttempt(secondEquation, true, second.id);
    const afterDetails = getMasteryDetails(easy, first);
    assert.ok(afterDetails.decayMultiplier < 1, "subsequent work in the new pool must age earlier formulas");
});
test("one formula attempt advances the scalar exposure coordinate by its pool-normalized material cost", () => {
    const topic = { id: "work_clock_topic", equations: [easy, hard] };
    configureMasteryModel([topic]);
    const scale = configureMasteryPool([topic]);
    localStorage.clear();
    loadMastery();
    assert.equal(getMasteryWorkClock(), 0);
    recordAttempt(easy, true, topic.id);
    const expectedExposure = formulaComplexity(easy) /
        (scale.materialMass * scale.meanComplexity);
    assert.equal(getMasteryWorkClock(), expectedExposure);
    const record = readMasteryStore().eq_easy;
    assert.deepEqual(Object.keys(record).sort(), [
        "attempts", "failures", "lastWork", "partialAttempts", "successes"
    ]);
    assert.equal(readMasteryWorkClock(), getMasteryWorkClock());
    assert.equal("timestamp" in record, false);
});
test("shared mastery identities share one evidence posterior across topic contexts", () => {
    const shared = {
        id: "eq_topic_shared",
        masteryId: "shared_concept",
        baseFormula: "z = A / B"
    };
    const projection = buildEquationMaterialProjection([
        { id: "shared_topic_a", equations: [shared] },
        { id: "shared_topic_b", equations: [shared] }
    ]);
    configureMasteryModel(projection.topics);
    configureMasteryPool(projection.topics);
    loadMastery();
    recordAttempt(shared, true, "shared_topic_a");
    const fromA = getMasteryDetails(shared, "shared_topic_a");
    const fromB = getMasteryDetails(shared, "shared_topic_b");
    assert.equal(fromA.key, "shared_concept");
    assert.equal(fromA.score, fromB.score);
    assert.equal(fromA.posteriorAlpha, fromB.posteriorAlpha);
    assert.equal(readMasteryStore().shared_concept.attempts, 1);
});
test("explicit prerequisite penalties and reinforcement affect only named evidence", () => {
    const prerequisite = { id: "eq_prerequisite", baseFormula: "a = b / c" };
    const unrelated = { id: "eq_unrelated", baseFormula: "x = y + z" };
    const topic = { id: "dag_topic", equations: [prerequisite, unrelated] };
    reset([topic]);
    recordAttempt(prerequisite, true, topic.id);
    recordAttempt(prerequisite, true, topic.id);
    const beforePenalty = getMasteryDetails(prerequisite, topic).score;
    const workBeforePenalty = getMasteryWorkClock();
    penalizeAncestors([{ id: prerequisite.id, depth: 2, weight: phi(-2) }], topic);
    const afterPenalty = getMasteryDetails(prerequisite, topic);
    assert.ok(afterPenalty.score < beforePenalty);
    assert.ok(Math.abs(afterPenalty.failures - phi(-2)) < 1e-12, "a two-edge prerequisite receives phi^-2 failure evidence");
    assert.equal(getMasteryWorkClock(), workBeforePenalty, "prerequisite transfer must not count as another practice-work event");
    assert.equal(getMasteryDetails(unrelated, topic).hasAttempts, false);
    const beforeReinforcement = afterPenalty.score;
    const workBeforeReinforcement = getMasteryWorkClock();
    reinforceAncestors([
        { id: prerequisite.id, depth: 1, weight: phi(-1) },
        { id: unrelated.id, depth: 1, weight: phi(-1) }
    ], topic);
    assert.ok(getMasteryDetails(prerequisite, topic).score > beforeReinforcement);
    assert.equal(getMasteryWorkClock(), workBeforeReinforcement);
    assert.equal(getMasteryDetails(unrelated, topic).hasAttempts, false);
});
test("problem save, restore, refresh, and skip do not advance mastery work", () => {
    const topic = { id: "session_topic", equations: [easy] };
    reset([topic]);
    const problem = {
        topicId: topic.id,
        statement: "A test system has specifications.",
        equations: [],
        solverRelations: [],
        solution: [
            { targetVar: "x", isAnswered: true, userVal: 12.5 },
            { targetVar: "y", isAnswered: false, draftValue: "4.25" }
        ],
        system: { _sciVars: new Set(["y"]), _u: {} },
        sciVars: new Set(["y"]),
        _masteryFeedbackIds: new Set(["eq_prerequisite"])
    };
    problem.solutionSteps = problem.solution;
    const before = getMasteryWorkClock();
    assert.equal(saveProblemSession(topic.id, problem), true);
    const loaded = loadProblemSession();
    assert.ok(loaded);
    assert.equal(loaded.problem.solution[0].userVal, 12.5);
    assert.deepEqual(loaded.problem.sciVars, new Set(["y"]));
    const restored = restoreProblemSession([topic], [topic.id]);
    assert.equal(restored.topic, topic);
    assert.equal(getMasteryWorkClock(), before);
    saveMastery();
    assert.equal(getMasteryWorkClock(), before);
    clearProblemSession();
    assert.equal(loadProblemSession(), null);
    assert.equal(getMasteryWorkClock(), before);
    assert.ok(PROBLEM_SESSION_STORAGE_KEY);
});
test("versioned export/import preserves sufficient statistics and rejects tick-history payloads", () => {
    const topic = { id: "export_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    recordAttempt(easy, false, topic.id);
    const expected = getMasteryDetails(easy, topic);
    const payload = exportMasteryJSON();
    assert.equal(JSON.parse(payload).version, 7);
    localStorage.clear();
    loadMastery();
    assert.equal(getMasteryDetails(easy, topic).hasAttempts, false);
    assert.equal(importMasteryJSON(payload).success, true);
    const restored = getMasteryDetails(easy, topic);
    assert.equal(restored.score, expected.score);
    assert.equal(restored.attempts, expected.attempts);
    assert.equal(restored.successes, expected.successes);
    assert.equal(restored.failures, expected.failures);
    assert.equal(importMasteryJSON(JSON.stringify({ version: 3, masteryState: {} })).success, false);
});
function recordQuestionAttemptAtFixedTime(setId, questionId, success) {
    const originalNow = Date.now;
    Date.now = () => 1_700_000_000_000;
    try {
        recordQuestionAttempt(setId, questionId, success);
    }
    finally {
        Date.now = originalNow;
    }
}
test("portable mastery imports merge idempotently across devices, including MCQ", () => {
    const topic = { id: "portable_merge_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    recordQuestionAttemptAtFixedTime("portable-set", "q1", true);
    const firstDeviceExport = exportMasteryJSON();
    // Device B imports A, adds independent work, and exports the combined profile.
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(firstDeviceExport).success, true);
    assert.equal(importMasteryJSON(firstDeviceExport).success, true);
    assert.equal(getMasteryDetails(easy, topic).attempts, 1, "re-importing the same source snapshot must not double-count formula evidence");
    recordAttempt(easy, false, topic.id);
    recordQuestionAttemptAtFixedTime("portable-set", "q1", false);
    const secondDeviceExport = exportMasteryJSON();
    // Device C receives B's merged snapshot more than once.
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(secondDeviceExport).success, true);
    assert.equal(importMasteryJSON(secondDeviceExport).success, true);
    assert.equal(getMasteryDetails(easy, topic).attempts, 2);
    const expectedRetention = Math.exp(-formulaComplexity(easy) * getMasteryWorkClock() / 2);
    assert.ok(Math.abs(getMasteryDetails(easy, topic).successes - expectedRetention) < 1e-12, "A's evidence is decayed by B's independent practice work");
    assert.equal(getMasteryDetails(easy, topic).failures, 1);
    assert.deepEqual(getQuestionRecord("portable-set", "q1").attempts, [true, false]);
    assert.equal(getQuestionRecord("portable-set", "q1").seen, 2);
});
test("newer device snapshots supersede stale imports without losing newer progress", () => {
    const topic = { id: "portable_order_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    const older = exportMasteryJSON();
    recordAttempt(easy, false, topic.id);
    const newer = exportMasteryJSON();
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(newer).success, true);
    assert.equal(importMasteryJSON(older).success, true);
    assert.equal(getMasteryDetails(easy, topic).attempts, 2);
});
test("pre-equation-selection version-5 snapshots import without optional source metadata", () => {
    const topic = { id: "legacy_v5_equation_selection_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    const expected = getMasteryDetails(easy, topic);
    const legacyV5 = JSON.parse(exportMasteryJSON());
    legacyV5.version = 5;
    delete legacyV5.unitConversionReplicas;
    delete legacyV5.unitConversionMastery;
    // Reproduce a v5 snapshot written before equation-selection metadata existed.
    for (const shard of Object.values(legacyV5.masteryReplicas)) {
        for (const record of Object.values(shard.records)) {
            delete record.equationSelectionAttempts;
            delete record.equationSelectionSuccesses;
            delete record.equationSelectionFailures;
            delete record.processedEventIds;
        }
    }
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(JSON.stringify(legacyV5)).success, true);
    const restored = getMasteryDetails(easy, topic);
    assert.equal(restored.attempts, expected.attempts);
    assert.equal(restored.score, expected.score);
    assert.equal(restored.equationSelectionAttempts, 0);
    assert.equal(recordEquationSelectionAttempt(easy, true, {
        eventId: "study:legacy-v5-compat:activity-1:attempt-1:eq_easy"
    }), true);
    const afterNewEvidence = getMasteryDetails(easy, topic);
    assert.equal(afterNewEvidence.attempts, expected.attempts + 1);
    assert.equal(afterNewEvidence.equationSelectionAttempts, 1);
    assert.equal(afterNewEvidence.equationSelectionSuccesses, 1);
});
test("malformed version-5 imports are rejected without mutating local mastery", () => {
    const topic = { id: "portable_atomic_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    const before = getMasteryDetails(easy, topic);
    const malformed = JSON.parse(exportMasteryJSON());
    delete malformed.masteryWorkVector;
    assert.equal(importMasteryJSON(JSON.stringify(malformed)).success, false);
    const after = getMasteryDetails(easy, topic);
    assert.equal(after.attempts, before.attempts);
    assert.equal(after.successes, before.successes);
});
test("equivalent-unit mistakes count as attempts with half failure evidence and normal exposure decay", () => {
    const topic = { id: "partial_work_clock_topic", equations: [easy, hard] };
    configureMasteryModel([topic]);
    const scale = configureMasteryPool([topic]);
    localStorage.clear();
    loadMastery();
    recordAttempt(easy, false, topic.id, { partial: true });
    const record = readMasteryStore().eq_easy;
    const expectedExposure = formulaComplexity(easy) /
        (scale.materialMass * scale.meanComplexity);
    assert.equal(record.attempts, 1);
    assert.equal(record.partialAttempts, 1);
    assert.equal(record.failures, 0.5);
    assert.equal(record.successes, 0);
    assert.equal(getMasteryWorkClock(), expectedExposure, "partial credit still advances the full practice-work exposure clock");
});
test("partial-attempt classification survives mastery export and import", () => {
    const topic = { id: "partial_export_topic", equations: [easy, hard] };
    configureMasteryModel([topic]);
    configureMasteryPool([topic]);
    localStorage.clear();
    loadMastery();
    recordAttempt(easy, false, topic.id, { partial: true });
    const exported = exportMasteryJSON();
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(exported).success, true);
    const restored = readMasteryStore().eq_easy;
    assert.equal(restored.attempts, 1);
    assert.equal(restored.partialAttempts, 1);
    assert.equal(restored.failures, 0.5);
});
test("equation-selection evidence and material-work exposure both use phi(-2)", () => {
    const topic = { id: "equation_selection_weight_topic", equations: [easy, hard] };
    configureMasteryModel([topic]);
    const scale = configureMasteryPool([topic]);
    localStorage.clear();
    loadMastery();
    const expectedFullExposure = formulaComplexity(easy) /
        (scale.materialMass * scale.meanComplexity);
    const before = getMasteryWorkClock();
    assert.equal(recordEquationSelectionAttempt(easy, true, { eventId: "study:s1:a1:attempt1:eq_easy" }), true);
    const details = getMasteryDetails(easy, topic);
    assert.equal(details.attempts, 1);
    assert.equal(details.successes, phi(-2));
    assert.equal(details.failures, 0);
    assert.equal(details.equationSelectionAttempts, 1);
    assert.equal(details.equationSelectionSuccesses, 1);
    assert.equal(details.equationSelectionFailures, 0);
    assert.ok(Math.abs(getMasteryWorkClock() - before - expectedFullExposure * phi(-2)) < 1e-12);
    const afterFirst = getMasteryWorkClock();
    assert.equal(recordEquationSelectionAttempt(easy, true, { eventId: "study:s1:a1:attempt1:eq_easy" }), false);
    assert.equal(getMasteryWorkClock(), afterFirst, "replayed evidence must not advance work a second time");
    assert.equal(getMasteryDetails(easy, topic).attempts, 1);
    penalizeAncestors([{ id: easy.id, weight: phi(-2) }], topic);
    const afterRelatedEvidence = getMasteryDetails(easy, topic);
    assert.equal(afterRelatedEvidence.equationSelectionAttempts, 1, "unrelated prerequisite evidence must preserve equation-selection source counters");
    assert.equal(recordEquationSelectionAttempt(easy, true, { eventId: "study:s1:a1:attempt1:eq_easy" }), false, "other evidence writes must preserve the processed-event ledger");
});
test("equation-selection failures add phi(-2) failure mass and source attribution", () => {
    const topic = { id: "equation_selection_failure_topic", equations: [easy, hard] };
    reset([topic]);
    assert.equal(recordEquationSelectionAttempt(easy, false, { eventId: "study:s2:a1:attempt1:eq_easy" }), true);
    const details = getMasteryDetails(easy, topic);
    assert.equal(details.attempts, 1);
    assert.equal(details.successes, 0);
    assert.equal(details.failures, phi(-2));
    assert.equal(details.equationSelectionAttempts, 1);
    assert.equal(details.equationSelectionSuccesses, 0);
    assert.equal(details.equationSelectionFailures, 1);
});
test("equation-selection event IDs survive version-5 export/import and remain idempotent", () => {
    const topic = { id: "equation_selection_export_topic", equations: [easy] };
    reset([topic]);
    const eventId = "study:s3:a2:attempt1:eq_easy";
    assert.equal(recordEquationSelectionAttempt(easy, true, { eventId }), true);
    const exported = exportMasteryJSON();
    assert.equal(importMasteryJSON(exported).success, true);
    assert.equal(recordEquationSelectionAttempt(easy, true, { eventId }), false);
    assert.equal(getMasteryDetails(easy, topic).attempts, 1);
});
test("unit conversion mastery is independent, idempotent, and portable", () => {
    const topic = { id: "unit_ledger_independence_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    const formulaBefore = getMasteryDetails(easy, topic);
    const skillId = "unit-conversion:L1:linear";
    assert.equal(recordUnitConversionAttempt(skillId, true, { eventId: "unit-ledger:event-1" }).success, true);
    assert.equal(recordUnitConversionAttempt(skillId, false, { eventId: "unit-ledger:event-2" }).success, true);
    const unitMastery = getUnitConversionMastery(skillId);
    assert.equal(unitMastery.attempts, 2);
    assert.equal(unitMastery.successes, 1);
    assert.equal(unitMastery.failures, 1);
    assert.equal(unitMastery.mastery, 0.5);
    assert.equal(getMasteryDetails(easy, topic).score, formulaBefore.score, "unit conversion attempts must not age or update formula mastery");
    const exported = JSON.parse(exportMasteryJSON());
    assert.equal(exported.version, 7);
    assert.ok(exported.unitConversionReplicas);
    assert.equal(exported.unitConversionMastery[skillId].attempts, 2);
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(JSON.stringify(exported)).success, true);
    assert.equal(getUnitConversionMastery(skillId).attempts, 2);
    assert.equal(recordUnitConversionAttempt(skillId, true, { eventId: "unit-ledger:event-1" }).duplicate, true);
    assert.equal(getUnitConversionMastery(skillId).attempts, 2);
});
test("unit conversion mastery replica snapshots merge idempotently across devices", () => {
    const skillId = "unit-conversion:M1:linear";
    reset([]);
    recordUnitConversionAttempt(skillId, true, { eventId: "unit-sync:event-a" });
    const first = exportMasteryJSON();
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(first).success, true);
    recordUnitConversionAttempt(skillId, false, { eventId: "unit-sync:event-b" });
    const second = exportMasteryJSON();
    localStorage.clear();
    loadMastery();
    assert.equal(importMasteryJSON(second).success, true);
    assert.equal(importMasteryJSON(first).success, true);
    assert.equal(getUnitConversionMastery(skillId).attempts, 2);
    assert.equal(getUnitConversionMastery(skillId).successes, 1);
    assert.equal(getUnitConversionMastery(skillId).failures, 1);
});
test("malformed version-6 unit mastery is rejected atomically", () => {
    const topic = { id: "unit_v6_atomic_import_topic", equations: [easy] };
    reset([topic]);
    recordAttempt(easy, true, topic.id);
    const before = getMasteryDetails(easy, topic);
    const malformed = JSON.parse(exportMasteryJSON());
    malformed.unitConversionReplicas = {
        "device-invalid-unit-ledger": {
            revision: 1,
            skills: {
                "unit-conversion:L1:linear": {
                    events: [{
                            id: "event-invalid",
                            deviceId: "device-invalid-unit-ledger",
                            revision: 1,
                            causal: {},
                            externalEventId: "duplicate-event",
                            success: true,
                            timestamp: 1
                        }, {
                            id: "event-invalid-2",
                            deviceId: "device-invalid-unit-ledger",
                            revision: 1,
                            causal: {},
                            externalEventId: "duplicate-event",
                            success: false,
                            timestamp: 2
                        }]
                }
            }
        }
    };
    assert.equal(importMasteryJSON(JSON.stringify(malformed)).success, false);
    assert.equal(getMasteryDetails(easy, topic).attempts, before.attempts);
    assert.equal(getMasteryDetails(easy, topic).score, before.score);
});
test("formula measurement attribution separates direct, revealed, inferred, and equation-selection evidence", () => {
    const topic = { id: "measurement_topic", equations: [easy] };
    reset([topic]);
    const direct = {
        eventId: "measurement:direct:correct",
        measurement: { source: "direct-numerical" }
    };
    assert.equal(recordAttempt(easy, true, topic.id, direct), true);
    const workAfterFirst = getMasteryWorkClock();
    assert.equal(recordAttempt(easy, true, topic.id, direct), false, "replaying one event identity must not add mastery or measurement evidence");
    assert.equal(getMasteryWorkClock(), workAfterFirst);
    recordAttempt(easy, false, topic.id, {
        eventId: "measurement:direct:wrong",
        measurement: { source: "direct-numerical", diagnostic: { code: "unknown" } }
    });
    recordAttempt(easy, false, topic.id, {
        eventId: "measurement:direct:partial",
        partial: true,
        measurement: {
            source: "direct-numerical",
            diagnostic: [{ code: "wrong-variable", role: "given" }, { code: "equivalent-unit" }]
        }
    });
    recordAttempt(easy, false, topic.id, {
        eventId: "measurement:reveal",
        measurement: { source: "answer-reveal" }
    });
    recordAttempt(easy, true, topic.id, {
        eventId: "measurement:inferred",
        measurement: { source: "inferred-prerequisite" }
    });
    recordEquationSelectionAttempt(easy, false, {
        eventId: "measurement:equation-selection",
        diagnostic: { code: "not_isolatable" }
    });
    const measurement = getMasteryDetails(easy, topic).measurement;
    assert.deepEqual(measurement.sources["direct-numerical"], {
        attempts: 3, correct: 1, incorrect: 1, partial: 1
    });
    assert.deepEqual(measurement.sources["answer-reveal"], {
        attempts: 1, revealed: 1
    });
    assert.deepEqual(measurement.sources["inferred-prerequisite"], {
        attempts: 1, correct: 1, incorrect: 0
    });
    assert.deepEqual(measurement.sources["equation-selection"], {
        attempts: 1, correct: 0, incorrect: 1
    });
    assert.deepEqual(measurement.diagnostics, {
        unknown: 1,
        "wrong-variable:given": 1,
        "equivalent-unit": 1,
        "equation-selection:not_isolatable": 1
    });
    const payload = exportMasteryJSON();
    reset([topic]);
    assert.equal(importMasteryJSON(payload).success, true);
    assert.deepEqual(getMasteryDetails(easy, topic).measurement, measurement, "measurement attribution must survive portable mastery export/import");
});
test("formula replica validation rejects malformed measurement counters", () => {
    const record = {
        successes: 1,
        failures: 0,
        attempts: 1,
        partialAttempts: 0,
        lastWorkVector: { device: 1 },
        measurement: {
            sources: {
                "direct-numerical": { attempts: 1, correct: 1, incorrect: 0, partial: 0 },
                "answer-reveal": { attempts: 0, revealed: 0 },
                "inferred-prerequisite": { attempts: 0, correct: 0, incorrect: 0 },
                "equation-selection": { attempts: 0, correct: 0, incorrect: 0 }
            },
            diagnostics: {}
        }
    };
    const valid = { device: { revision: 1, records: { eq: record } } };
    assert.equal(validateMasteryReplicas(valid), true);
    const invalid = structuredClone(valid);
    invalid.device.records.eq.measurement.sources["direct-numerical"].correct = 2;
    assert.equal(validateMasteryReplicas(invalid), false);
});
test("loading reconciles a replica committed before an interrupted work-vector write", () => {
    const topic = { id: "measurement_recovery_topic", equations: [easy] };
    reset([topic]);
    const originalSetItem = localStorage.setItem;
    let interrupted = false;
    localStorage.setItem = function (key, value) {
        if (key === STORAGE_KEY_MASTERY_VECTOR && !interrupted) {
            interrupted = true;
            throw new Error("simulated interrupted work-vector write");
        }
        return originalSetItem.call(this, key, value);
    };
    assert.throws(() => recordAttempt(easy, true, topic.id, {
        eventId: "measurement:crash-window",
        measurement: { source: "direct-numerical" }
    }), /simulated interrupted work-vector write/);
    localStorage.setItem = originalSetItem;
    const persistedVectorBeforeRecovery = JSON.parse(localStorage.getItem(STORAGE_KEY_MASTERY_VECTOR) || "{}");
    assert.equal(Object.values(persistedVectorBeforeRecovery).reduce((sum, value) => sum + value, 0), 0);
    loadMastery();
    assert.ok(getMasteryWorkClock() > 0, "the authoritative replica lastWorkVector must repair the stale work-vector projection");
    assert.equal(getMasteryDetails(easy, topic).attempts, 1, "recovery must not duplicate the already committed evidence event");
});
test("portable mastery imports preserve endpoint-normalized selection evidence", () => {
    const topic = { id: "selection_import_topic", equations: [easy, hard] };
    reset([topic]);
    const initial = getMasteryDetails(easy, topic);
    while (getMasteryDetails(easy, topic).attempts < initial.complexity) {
        recordAttempt(easy, true, topic.id);
    }
    const before = getMasteryDetails(easy, topic);
    assert.equal(before.selectionMastery, 1);
    assert.equal(before.evidenceState, "retained");
    const payload = exportMasteryJSON();
    reset([topic]);
    assert.equal(importMasteryJSON(payload).success, true);
    const after = getMasteryDetails(easy, topic);
    assert.equal(after.hasAttempts, true);
    assert.equal(after.hasEvidence, true);
    assert.equal(after.evidenceState, "retained");
    assert.equal(after.selectionEvidenceCoverage, before.selectionEvidenceCoverage);
    assert.equal(after.selectionMastery, before.selectionMastery);
    assert.equal(after.score, before.score, "portable import must preserve the Bayesian posterior independently of selection mastery");
});
test("partial attempts are half-weight failures, not fractional correctness", () => {
    const topic = { id: "partial_selection_topic", equations: [easy, hard] };
    reset([topic]);
    recordAttempt(easy, false, topic.id, { partial: true });
    const details = getMasteryDetails(easy, topic);
    assert.equal(details.hasAttempts, true);
    assert.equal(details.hasEvidence, true);
    assert.equal(details.evidenceState, "retained");
    assert.equal(details.partialAttempts, 1);
    assert.equal(details.retainedEvidenceMass, 0.5);
    assert.equal(details.observedMastery, 0);
    assert.equal(details.selectionMastery, 0);
    assert.equal(details.selectionWeakness, 1);
});
test("the real mastery engine's endpoint score drives autonomous relation selection", () => {
    const easyRelation = { id: "eq_selector_easy", baseFormula: "x = a + b", nodes: ["x", "a", "b"] };
    const unseenRelation = { id: "eq_selector_unseen", baseFormula: "y = c + d", nodes: ["y", "c", "d"] };
    const topic = { id: "selector_mastery_integration", equations: [easyRelation, unseenRelation] };
    reset([topic]);
    const initial = getMasteryDetails(easyRelation, topic);
    while (getMasteryDetails(easyRelation, topic).attempts < initial.complexity) {
        recordAttempt(easyRelation, true, topic.id);
    }
    assert.equal(getMasteryDetails(easyRelation, topic).selectionMastery, 1);
    assert.equal(getMasteryDetails(unseenRelation, topic).selectionMastery, 0);
    const result = generateAutonomousProblem([easyRelation, unseenRelation], { x: 3, a: 1, b: 2, y: 7, c: 3, d: 4 }, {}, relation => getDecayedMastery(relation, topic), topic);
    assert.ok(result, "the unseen relation must remain generatable");
    assert.equal(result.targetEqId, unseenRelation.id, "a fully mastered relation has zero selection weakness and must not be selected while unseen material remains");
    const unseenInitial = getMasteryDetails(unseenRelation, topic);
    while (getMasteryDetails(unseenRelation, topic).attempts < unseenInitial.complexity) {
        recordAttempt(unseenRelation, true, topic.id);
    }
    assert.equal(getMasteryDetails(unseenRelation, topic).selectionMastery, 1);
    const allMasteredFallback = generateAutonomousProblem([easyRelation, unseenRelation], { x: 3, a: 1, b: 2, y: 7, c: 3, d: 4 }, {}, relation => getDecayedMastery(relation, topic), topic);
    assert.ok(allMasteredFallback, "the material-weight fallback must keep generation reachable when every selection weakness is zero");
    assert.ok([easyRelation.id, unseenRelation.id].includes(allMasteredFallback.targetEqId));
});
