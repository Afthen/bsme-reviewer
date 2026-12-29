/**
 * Reproducible baseline for application hot paths not covered by the
 * generation/derivation benchmark.
 *
 * Usage: npm run bench:app
 *
 * Uses synthetic mastery data in Node's in-memory storage fallback. It never
 * touches browser localStorage or a user's saved progress.
 */
import os from "node:os";
import { performance } from "node:perf_hooks";
import { MCQ_MANIFEST, loadMcqSets } from "../../src/mcq/index.js";
import { selectBatch, getSetStats, getSetMastery, getSetsReviewSummary } from "../../src/mcq/engine.js";
import { readMcqMasteryReplicas, writeMcqMasteryStore, writeMcqMasteryReplicas, flattenMcqReplicas, appendMcqMasteryAttempt } from "../../src/mastery/storage.js";
import { TOPIC_MANIFEST, loadAllTopics } from "../../src/topics/index.js";
import { getCategories, isRegisteredUnitChoice, buildConversion } from "../../src/core/physics/unit_catalog.js";
import { getUnitAtomBag, areQuantityKindsCompatible } from "../../src/cas/units/index.js";
import { loadMastery, saveMastery } from "../../src/mastery/engine.js";
import { createStudyPlan, materializeStudyQueue, createStudySessionState, validateStudySessionState, saveStudySession, loadStudySession } from "../../src/core/study/study_session.js";
import { getUnitConversionPairs, generateUnitConversionExercise, gradeUnitConversionAnswer } from "../../src/core/physics/unit_conversion_activity.js";
import { writeUnitConversionReplicas, flattenUnitConversionReplicas, appendUnitConversionMasteryAttempt } from "../../src/mastery/storage.js";
import { loadUnitConversionMastery, getUnitConversionMastery } from "../../src/mastery/unit_conversion.js";
import { buildTopicMasteryTree, summarizeTopicMasteryTree, sortTopicMasteryTree } from "../../src/ui/topic/topic_mastery_tree.js";
const WARMUP = Math.max(0, Number(process.env.BENCH_WARMUP || 1));
const ITERATIONS = Math.max(1, Number(process.env.BENCH_ITERATIONS || 3));
const EVENTS_PER_QUESTION = Math.max(1, Number(process.env.BENCH_EVENTS_PER_QUESTION || 6));
function percentile(values, p) {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] || 0;
}
function summarize(values) {
    return {
        samples: values.length,
        median_ms: Number(percentile(values, 0.5).toFixed(3)),
        p95_ms: Number(percentile(values, 0.95).toFixed(3)),
        min_ms: Number(Math.min(...values).toFixed(3)),
        max_ms: Number(Math.max(...values).toFixed(3))
    };
}
function discoverUnitPairsWithPrecomputedBags() {
    const units = new Set();
    for (const category of getCategories()) {
        for (const entry of category.entries || []) {
            if (entry?.unit && isRegisteredUnitChoice(entry.unit))
                units.add(entry.unit);
        }
    }
    const descriptors = [...units]
        .map(unit => ({ unit, bag: getUnitAtomBag(unit) }))
        .filter(item => !item.bag.isUnknown);
    const pairs = [];
    for (const from of descriptors) {
        for (const to of descriptors) {
            if (from.unit === to.unit)
                continue;
            const a = from.bag, b = to.bag;
            if (a.kind !== b.kind ||
                !areQuantityKindsCompatible(a.quantityKind, b.quantityKind) ||
                Object.keys(a.dimMap).length !== Object.keys(b.dimMap).length ||
                Object.entries(a.dimMap).some(([dimension, power]) => b.dimMap[dimension] !== power) ||
                (Math.abs(a.scale - b.scale) <= 1e-12 && Math.abs(a.offset - b.offset) <= 1e-12)) {
                continue;
            }
            const conversion = buildConversion(from.unit, to.unit, 1);
            if (!conversion.ok || conversion.canonical !== true)
                continue;
            pairs.push({
                fromUnit: from.unit,
                toUnit: to.unit,
                dimension: a.dimMap,
                quantityKind: a.quantityKind,
                conversionKind: conversion.kind
            });
        }
    }
    return { unitCount: descriptors.length, pairs };
}
function timed(fn) {
    const start = performance.now();
    const value = fn();
    return { value, elapsed: performance.now() - start };
}
function makeUnitConversionReplicas(skillCount, eventsPerSkill) {
    const deviceId = "benchmark-unit-device";
    const skills = {};
    let revision = 0;
    for (let skillIndex = 0; skillIndex < skillCount; skillIndex++) {
        const skillId = `dimension-${skillIndex}::linear`;
        const events = [];
        for (let index = 0; index < eventsPerSkill; index++) {
            revision++;
            events.push({
                id: `${deviceId}:${revision}`,
                deviceId,
                revision,
                causal: revision === 1 ? {} : { [deviceId]: revision - 1 },
                externalEventId: `${deviceId}:event:${revision}`,
                success: index % 3 !== 0,
                timestamp: revision
            });
        }
        skills[skillId] = { events };
    }
    return { [deviceId]: { revision, skills } };
}
async function timedAsync(fn) {
    const start = performance.now();
    const value = await fn();
    return { value, elapsed: performance.now() - start };
}
function sample(fn, warmup = WARMUP, iterations = ITERATIONS) {
    const values = [];
    for (let i = 0; i < warmup + iterations; i++) {
        const result = timed(fn);
        if (i >= warmup)
            values.push(result.elapsed);
    }
    return summarize(values);
}
function allQuestions(sets) {
    return sets.flatMap(set => (set.questions || []).map(question => ({
        setId: set.id, questionId: question.id
    })));
}
function makeFlatStore(sets) {
    const store = {};
    for (const set of sets) {
        for (const question of set.questions || []) {
            store[`${set.id}::${question.id}`] = {
                attempts: [true, false, true, false, true, true, false, true],
                seen: 12
            };
        }
    }
    return store;
}
function makeReplicas(questions, eventCount) {
    const deviceId = "benchmark-device";
    const records = {};
    for (const question of questions) {
        const key = `${question.setId}::${question.questionId}`;
        records[key] = {
            seenBase: 4,
            events: Array.from({ length: eventCount }, (_, index) => ({
                id: `${deviceId}:${key}:${index + 1}`,
                deviceId,
                revision: index + 1,
                causal: index > 0 ? { [deviceId]: index } : {},
                success: index % 2 === 0,
                timestamp: index + 1
            }))
        };
    }
    return { [deviceId]: { revision: eventCount, questions: records } };
}
const start = performance.now();
const loadedMcq = await timedAsync(() => loadMcqSets(MCQ_MANIFEST.map(entry => entry.id)));
const sets = loadedMcq.value;
const questions = allQuestions(sets);
writeMcqMasteryStore(makeFlatStore(sets));
const selectBatchTiming = sample(() => selectBatch(sets, 25));
const setStatsAndMasteryTiming = sample(() => {
    let seen = 0;
    let mastery = 0;
    for (const set of sets) {
        seen += getSetStats(set).seen;
        mastery += getSetMastery(set);
    }
    return { seen, mastery };
}, 0, 3);
const setSummarySnapshotTiming = sample(() => getSetsReviewSummary(sets));
const replicas = makeReplicas(questions, EVENTS_PER_QUESTION);
const flattenTiming = sample(() => flattenMcqReplicas(replicas), 0, ITERATIONS);
writeMcqMasteryReplicas(replicas);
writeMcqMasteryStore(flattenMcqReplicas(replicas));
loadMastery();
const formulaMasterySaveTiming = sample(() => saveMastery(), 0, ITERATIONS);
const firstQuestion = questions[0];
const appendAfterLoadSnapshot = timed(() => {
    if (firstQuestion)
        appendMcqMasteryAttempt(firstQuestion.setId, firstQuestion.questionId, true);
});
const appendIncrementalProjection = timed(() => {
    if (firstQuestion)
        appendMcqMasteryAttempt(firstQuestion.setId, firstQuestion.questionId, true);
});
const formulaSaveBetweenAttempts = timed(() => saveMastery());
const appendAfterFormulaSave = timed(() => {
    if (firstQuestion)
        appendMcqMasteryAttempt(firstQuestion.setId, firstQuestion.questionId, true);
});
writeMcqMasteryReplicas(readMcqMasteryReplicas());
const appendAfterExternalReplicaWrite = timed(() => {
    if (firstQuestion)
        appendMcqMasteryAttempt(firstQuestion.setId, firstQuestion.questionId, true);
});
const loadedTopics = await timedAsync(() => loadAllTopics());
const topics = loadedTopics.value;
const equationCount = topics.reduce((sum, topic) => sum + (topic.equations?.length || 0), 0);
const treeTiming = sample(() => {
    const tree = buildTopicMasteryTree(TOPIC_MANIFEST, topics);
    const summaries = summarizeTopicMasteryTree(tree, () => 0.5);
    sortTopicMasteryTree(tree, summaries);
    return tree;
});
const unitPairDiscovery = timed(() => getUnitConversionPairs());
const unitPairs = unitPairDiscovery.value;
const precomputedPairDiscovery = timed(() => discoverUnitPairsWithPrecomputedBags());
const precomputedPairResult = precomputedPairDiscovery.value;
const precomputedPairsEquivalent = JSON.stringify(precomputedPairResult.pairs) === JSON.stringify(unitPairs);
let exerciseSeed = 0;
const unitExerciseGeneration = sample(() => generateUnitConversionExercise({ seed: `benchmark-unit-${exerciseSeed++}` }));
const sampleExercise = generateUnitConversionExercise({ seed: "benchmark-grade" });
const unitAnswerGrading = sample(() => gradeUnitConversionAnswer(sampleExercise, sampleExercise.expectedValue));
const UNIT_SKILLS = Math.max(1, Number(process.env.BENCH_UNIT_SKILLS || 24));
const UNIT_EVENTS_PER_SKILL = Math.max(1, Number(process.env.BENCH_UNIT_EVENTS_PER_SKILL || 12));
const unitReplicas = makeUnitConversionReplicas(UNIT_SKILLS, UNIT_EVENTS_PER_SKILL);
writeUnitConversionReplicas(unitReplicas);
const unitFlattenTiming = sample(() => flattenUnitConversionReplicas(unitReplicas), 0, ITERATIONS);
const unitLoadTiming = sample(() => loadUnitConversionMastery(), 0, ITERATIONS);
const unitMasteryLookupTiming = sample(() => getUnitConversionMastery("dimension-0::linear"), 0, ITERATIONS);
const unitAppendSamples = [];
for (let i = 0; i < ITERATIONS; i++) {
    writeUnitConversionReplicas(unitReplicas);
    const result = timed(() => appendUnitConversionMasteryAttempt("dimension-0::linear", true, `benchmark-append-${i}`));
    unitAppendSamples.push(result.elapsed);
}
const unitAppendTiming = summarize(unitAppendSamples);
const studyRounds = Math.max(1, Number(process.env.BENCH_STUDY_ROUNDS || 50));
const studyPlan = createStudyPlan({
    sessionId: "benchmark-study-session",
    topicIds: TOPIC_MANIFEST.map(topic => topic.id),
    mcqBankIds: MCQ_MANIFEST.map(bank => bank.id),
    recipe: "balanced-mix",
    rounds: studyRounds,
    seed: "benchmark-study-seed"
});
const studyQueueTiming = sample(() => materializeStudyQueue(studyPlan));
const studyQueue = materializeStudyQueue(studyPlan);
const studyState = createStudySessionState(studyPlan, studyQueue, 1);
const studyValidationTiming = sample(() => validateStudySessionState(studyState));
const memoryStorage = {
    value: null,
    setItem(_key, value) { this.value = value; },
    getItem() { return this.value; },
    removeItem() { this.value = null; }
};
const studySaveTiming = sample(() => saveStudySession(studyState, memoryStorage), 0, ITERATIONS);
const studyLoadTiming = sample(() => loadStudySession(memoryStorage), 0, ITERATIONS);
const studyStateBytes = Buffer.byteLength(JSON.stringify(studyState));
const report = {
    benchmark: "bsme-app-hotspots-v1",
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    cpu_count: os.availableParallelism?.() || os.cpus().length,
    warmup_iterations: WARMUP,
    measured_iterations: ITERATIONS,
    mcq: {
        set_count: sets.length,
        question_count: questions.length,
        synthetic_attempts_per_question: 8,
        load_all_sets_ms: Number(loadedMcq.elapsed.toFixed(3)),
        select_batch_25: selectBatchTiming,
        all_set_stats_and_mastery_wrappers: setStatsAndMasteryTiming,
        all_set_summary_snapshot: setSummarySnapshotTiming,
        replica_events_per_question: EVENTS_PER_QUESTION,
        flatten_all_replicas: flattenTiming,
        append_after_load_snapshot: Number(appendAfterLoadSnapshot.elapsed.toFixed(3)),
        append_incremental_question_projection: Number(appendIncrementalProjection.elapsed.toFixed(3)),
        formula_mastery_save_with_mcq_projection: formulaMasterySaveTiming,
        formula_save_between_mcq_attempts: Number(formulaSaveBetweenAttempts.elapsed.toFixed(3)),
        append_after_formula_save: Number(appendAfterFormulaSave.elapsed.toFixed(3)),
        append_after_external_replica_write: Number(appendAfterExternalReplicaWrite.elapsed.toFixed(3))
    },
    unit_conversion: {
        compatible_pair_count: unitPairs.length,
        cold_pair_discovery_ms: Number(unitPairDiscovery.elapsed.toFixed(3)),
        registered_unit_count: precomputedPairResult.unitCount,
        precomputed_bag_discovery_ms: Number(precomputedPairDiscovery.elapsed.toFixed(3)),
        precomputed_pairs_equivalent: precomputedPairsEquivalent,
        pair_list_clone: sample(() => getUnitConversionPairs()),
        exercise_generation: unitExerciseGeneration,
        answer_grading: unitAnswerGrading,
        synthetic_skill_count: UNIT_SKILLS,
        synthetic_events_per_skill: UNIT_EVENTS_PER_SKILL,
        flatten_replicas: unitFlattenTiming,
        load_and_project_mastery: unitLoadTiming,
        get_one_skill_mastery: unitMasteryLookupTiming,
        append_attempt_and_rebuild_projection: unitAppendTiming
    },
    study_session: {
        recipe: "balanced-mix",
        rounds: studyRounds,
        topic_scope_count: studyPlan.scope.topicIds.length,
        mcq_scope_count: studyPlan.scope.mcqBankIds.length,
        queue_length: studyQueue.length,
        serialized_state_bytes: studyStateBytes,
        materialize_queue: studyQueueTiming,
        validate_state: studyValidationTiming,
        save_state: studySaveTiming,
        load_state: studyLoadTiming
    },
    topic_mastery: {
        topic_count: topics.length,
        equation_count: equationCount,
        load_all_topics_ms: Number(loadedTopics.elapsed.toFixed(3)),
        build_summarize_sort_tree: treeTiming
    },
    total_elapsed_ms: Number((performance.now() - start).toFixed(3))
};
process.stdout.write(JSON.stringify(report, null, 2) + "\n");
