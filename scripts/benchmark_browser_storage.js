import { writeFile } from "node:fs/promises";
import os from "node:os";
import { withBrowserCase } from "./browser_test_harness.js";

const requestedRepetitions = Number(process.env.BROWSER_STORAGE_REPETITIONS || 10);
if (!Number.isSafeInteger(requestedRepetitions) || requestedRepetitions < 5) {
  throw new Error("BROWSER_STORAGE_REPETITIONS must be an integer of at least five.");
}
const repetitions = requestedRepetitions;
const warmups = 2;

const result = await withBrowserCase({
  name: "browser-storage-performance",
  artifactsDirectory: "browser-storage-artifacts",
  viewport: { width: 1365, height: 900 }
}, async ({ page }) => {
  const browserVersion = page.context().browser()?.version() ?? null;
  const browserResult = await page.evaluate(async ({ repetitions, warmups }) => {
  const [study, masteryStorage, masteryEngine, mcq, topics, customStore] = await Promise.all([
    import("/src/core/study_session.js"),
    import("/src/mastery/storage.js"),
    import("/src/mastery/engine.js"),
    import("/src/mcq/index.js"),
    import("/src/topics/index.js"),
    import("/src/mcq/custom_store.js")
  ]);

  function summarize(values) {
    const sorted = [...values].sort((a, b) => a - b);
    if (!sorted.length) return {
      samples: 0, medianMs: null, p90Ms: null, p95Ms: null,
      meanMs: null, standardDeviationMs: null, medianAbsoluteDeviationMs: null,
      minMs: null, maxMs: null
    };
    const percentile = p => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)];
    const median = percentile(0.5);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length;
    const deviations = values.map(value => Math.abs(value - median)).sort((a, b) => a - b);
    return {
      samples: values.length,
      medianMs: Number(median.toFixed(3)),
      p90Ms: Number(percentile(0.9).toFixed(3)),
      p95Ms: Number(percentile(0.95).toFixed(3)),
      meanMs: Number(mean.toFixed(3)),
      standardDeviationMs: Number(Math.sqrt(variance).toFixed(3)),
      medianAbsoluteDeviationMs: Number(deviations[Math.floor(deviations.length / 2)].toFixed(3)),
      minMs: Number(sorted[0].toFixed(3)),
      maxMs: Number(sorted.at(-1).toFixed(3))
    };
  }

  function measureSync(operation) {
    const samples = [];
    for (let index = 0; index < warmups + repetitions; index++) {
      const started = performance.now();
      operation();
      const elapsed = performance.now() - started;
      if (index >= warmups) samples.push(elapsed);
    }
    if (samples.length !== repetitions) throw new Error(`Expected ${repetitions} synchronous samples, received ${samples.length}.`);
    return { ...summarize(samples), rawSamplesMs: samples.map(value => Number(value.toFixed(3))) };
  }

  async function measureAsync(operation) {
    const samples = [];
    for (let index = 0; index < warmups + repetitions; index++) {
      const started = performance.now();
      await operation();
      const elapsed = performance.now() - started;
      if (index >= warmups) samples.push(elapsed);
    }
    if (samples.length !== repetitions) throw new Error(`Expected ${repetitions} asynchronous samples, received ${samples.length}.`);
    return { ...summarize(samples), rawSamplesMs: samples.map(value => Number(value.toFixed(3))) };
  }

  function localStorageBytes(prefix = "") {
    let bytes = 0;
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key || (prefix && !key.startsWith(prefix))) continue;
      const value = localStorage.getItem(key) ?? "";
      bytes += new TextEncoder().encode(key).length + new TextEncoder().encode(value).length;
    }
    return bytes;
  }

  function makeMcqReplicas(questions, eventsPerQuestion, deviceId) {
    const records = {};
    for (const question of questions) {
      const key = `${question.setId}::${question.questionId}`;
      records[key] = {
        seenBase: 4,
        events: Array.from({ length: eventsPerQuestion }, (_, index) => ({
          id: `${deviceId}:${key}:${index + 1}`,
          deviceId,
          revision: index + 1,
          causal: index > 0 ? { [deviceId]: index } : {},
          success: index % 2 === 0,
          timestamp: index + 1
        }))
      };
    }
    return { [deviceId]: { revision: eventsPerQuestion, questions: records } };
  }

  masteryEngine.configureMasteryModel(mcq.MCQ_MANIFEST);
  masteryEngine.configureMasteryPool(topics.TOPIC_MANIFEST);
  await topics.loadAllTopics();
  const loadedSets = await mcq.loadMcqSets(mcq.MCQ_MANIFEST.map(entry => entry.id));
  const allQuestions = loadedSets.flatMap(set => (set.questions || []).map(question => ({
    setId: set.id,
    questionId: question.id
  })));
  if (allQuestions.length < 500) {
    throw new Error(`Insufficient real MCQ manifest questions for storage workloads: ${allQuestions.length}`);
  }
  const topicId = topics.TOPIC_MANIFEST[0]?.id;
  if (!topicId) throw new Error("No canonical topic available for Study-session workload.");

  const masteryWorkloads = [
    { label: "small", questionCount: 25, eventsPerQuestion: 8 },
    { label: "typical", questionCount: 150, eventsPerQuestion: 16 },
    { label: "large", questionCount: 500, eventsPerQuestion: 24 }
  ];
  const masteryResults = [];
  for (const workload of masteryWorkloads) {
    localStorage.clear();
    const questions = allQuestions.slice(0, workload.questionCount);
    const replicas = makeMcqReplicas(questions, workload.eventsPerQuestion, `bench-${workload.label}-device`);
    const flatProjection = masteryStorage.flattenMcqReplicas(replicas);
    masteryStorage.writeMcqMasteryReplicas(replicas);
    masteryStorage.writeMcqMasteryStore(flatProjection);
    masteryEngine.loadMastery();

    const writeReplicas = measureSync(() => masteryStorage.writeMcqMasteryReplicas(replicas));
    const readReplicas = measureSync(() => {
      const loaded = masteryStorage.readMcqMasteryReplicas();
      if (!Object.keys(loaded).length) throw new Error("Mastery replica read returned an empty validated store.");
    });
    const loadProjection = measureSync(() => masteryEngine.loadMastery());
    const saveProjection = measureSync(() => masteryEngine.saveMastery());
    masteryResults.push({
      label: workload.label,
      questionCount: workload.questionCount,
      eventsPerQuestion: workload.eventsPerQuestion,
      totalSyntheticEvents: workload.questionCount * workload.eventsPerQuestion,
      persistedLocalStorageBytes: localStorageBytes("me_"),
      writeReplicas,
      readAndValidateReplicas: readReplicas,
      loadAndProjectMastery: loadProjection,
      saveMasteryProjection: saveProjection
    });
  }

  const sessionWorkloads = [
    { label: "small", queueLength: 5 },
    { label: "typical", queueLength: 25 },
    { label: "large", queueLength: 50 }
  ];
  const sessionResults = [];
  for (const workload of sessionWorkloads) {
    localStorage.clear();
    const recipe = Array.from({ length: workload.queueLength }, () => ({
      type: "problem",
      topicId
    }));
    const plan = study.createStudyPlan({
      sessionId: `browser-storage-${workload.label}`,
      topicIds: [topicId],
      recipe,
      launchMode: "study",
      seed: `browser-storage-${workload.label}-seed`
    });
    const queue = study.materializeStudyQueue(plan);
    if (queue.length !== workload.queueLength) {
      throw new Error(`Expected ${workload.queueLength} Study activities, received ${queue.length}.`);
    }
    let state = study.createStudySessionState(plan, queue, 1_000);
    const completedCount = Math.floor(queue.length / 2);
    for (let index = 0; index < completedCount; index++) {
      const activity = queue[index];
      const result = study.completeStudyActivity(state, {
        activityId: activity.activityId,
        type: activity.type,
        status: "completed"
      }, 2_000 + index);
      if (!result.success) throw new Error(`Could not build valid Study-session workload: ${result.reason}`);
      state = result.state;
    }
    if (!study.validateStudySessionState(state)) {
      throw new Error(`Study-session workload ${workload.label} failed canonical validation.`);
    }
    const serializedBytes = new TextEncoder().encode(JSON.stringify(state)).length;
    const saveSession = measureSync(() => {
      const saved = study.saveStudySession(state, localStorage);
      if (!saved.success) throw new Error(`Study-session save failed: ${saved.reason}`);
    });
    const loadSession = measureSync(() => {
      const loaded = study.loadStudySession(localStorage);
      if (!loaded.success || loaded.state.outcomes.length !== completedCount) {
        throw new Error("Study-session load did not restore the expected outcome prefix.");
      }
    });
    sessionResults.push({
      label: workload.label,
      queueLength: queue.length,
      completedOutcomeCount: completedCount,
      serializedStateBytes: serializedBytes,
      persistedSessionBytes: localStorageBytes("bsme.studySession.v1"),
      saveStudySession: saveSession,
      loadAndRestoreStudySession: loadSession
    });
  }

  async function openCustomDatabase() {
    await customStore.listCustomManifests();
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("bsme_mcq_custom_v1", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not open custom MCQ database."));
    });
  }

  function putCustomRecord(database, record) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("sets", "readwrite");
      transaction.objectStore("sets").put(record);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB write failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB write aborted."));
    });
  }

  const indexedDbWorkloads = [
    { label: "small", questionCount: 25 },
    { label: "typical", questionCount: 250 },
    { label: "large", questionCount: 1_000 }
  ];
  const indexedDbResults = [];
  for (const workload of indexedDbWorkloads) {
    const id = `browser-storage-${workload.label}`;
    const record = {
      id,
      title: `Synthetic legacy MCQ bank ${workload.label}`,
      questions: Array.from({ length: workload.questionCount }, (_, index) => ({
        id: `synthetic-question-${index}`,
        q: `Synthetic engineering question ${index}: determine the valid result for the stated condition.`,
        options: ["Option A", "Option B", "Option C", "Option D"],
        answer: 0,
        explanation: "Synthetic benchmark explanation used only for local browser storage measurement."
      }))
    };
    const payloadBytes = new TextEncoder().encode(JSON.stringify(record)).length;
    const database = await openCustomDatabase();
    const write = await measureAsync(() => putCustomRecord(database, record));
    database.close();

    const load = await measureAsync(async () => {
      const loaded = await customStore.loadCustomSet(id);
      if (!loaded || loaded.questions.length !== workload.questionCount) {
        throw new Error("IndexedDB custom MCQ read failed validation.");
      }
    });
    const list = await measureAsync(async () => {
      const manifests = await customStore.listCustomManifests();
      if (!manifests.some(manifest => manifest.id === id)) {
        throw new Error("IndexedDB custom MCQ manifest was not listed.");
      }
    });
    await customStore.deleteCustomSet(id);
    indexedDbResults.push({
      label: workload.label,
      questionCount: workload.questionCount,
      payloadBytes,
      syntheticSeedTransaction: write,
      appLoadCustomSetAndValidate: load,
      appListCustomManifests: list
    });
  }

  const quotaEstimate = await navigator.storage?.estimate?.().catch(() => null);
  localStorage.clear();
  return {
    browser: navigator.userAgent,
    viewport: { width: innerWidth, height: innerHeight },
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    quotaEstimate,
    repetitions,
    warmupIterations: warmups,
    masteryLocalStorage: masteryResults,
    studySessionLocalStorage: sessionResults,
    legacyMcqIndexedDb: indexedDbResults,
    limitations: [
      "Synthetic records only; no learner data is read or retained.",
      "Mastery workloads use valid synthetic MCQ replica events and the production read/write/projection functions.",
      "Study workloads use valid materialized Study queues and the production save/load/restore functions.",
      "The legacy custom-MCQ store is read-only in the current product; IndexedDB writes are direct synthetic seed transactions, while application load/list/validation paths are measured.",
      "These are measurements, not accepted budgets or regression thresholds. Compare repeated workflow runs before setting a noise policy."
    ]
  };
}, { repetitions, warmups });
  return { ...browserResult, browserVersion };
});

const report = {
  benchmark: "bsme-browser-storage-v1",
  generatedAt: new Date().toISOString(),
  sourceSha: process.env.GITHUB_SHA || null,
  browserCase: "real application, fresh Playwright Chromium context, loopback static server",
  environment: {
    runnerName: process.env.RUNNER_NAME || null,
    runnerOS: process.env.RUNNER_OS || null,
    runnerArch: process.env.RUNNER_ARCH || null,
    platform: process.platform,
    osRelease: os.release(),
    cpuModel: os.cpus()[0]?.model || null,
    logicalCores: os.cpus().length,
    totalMemoryBytes: os.totalmem(),
    nodeVersion: process.version,
    githubRunId: process.env.GITHUB_RUN_ID || null,
    githubRunAttempt: process.env.GITHUB_RUN_ATTEMPT || null,
    browserVersion: result.browserVersion || null,
    userAgent: result.browser || null,
    hardwareConcurrency: result.hardwareConcurrency || null
  },
  result
};
await writeFile("browser-storage-performance.json", JSON.stringify(report, null, 2));
process.stdout.write(JSON.stringify(report, null, 2) + "\n");



