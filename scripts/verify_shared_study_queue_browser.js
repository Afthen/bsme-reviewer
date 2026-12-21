import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { withBrowserCase } from "./browser_test_harness.js";

const topicId = "shafting_rigidity_deflection";
const bankId = "mcq_pipe_cns_01_psychrometrics";
const storageSeed = {
  "bsme.selectedTopicIds": JSON.stringify([topicId]),
  "bsme.selectedMcqIds": JSON.stringify([bankId]),
  "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 2, testTimerSeconds: 0 })
};

async function waitForApp(page) {
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );
}

async function startSharedQueue(page, activityTypes, seed) {
  await waitForApp(page);
  return page.evaluate(async ({ activityTypes, bankId }) => {
    const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
    dispatchStudyCommand("activity-selection", { activityTypes });
    dispatchStudyCommand("launch-mode", { mode: "study" });
    dispatchStudyCommand("settings", { questionCount: 2, testTimerSeconds: 0 });
    const started = await dispatchStudyCommand("start", { activityTypes, questionQuota: 2 });
    if (!started?.success) throw new Error("Shared Study session did not start: " + JSON.stringify(started));
    return {
      queue: started.state.queue.map(item => ({ activityId: item.activityId, type: item.type })),
      cursor: started.state.cursor,
      quota: started.state.plan.questionQuota,
      launchMode: started.state.plan.launchMode
    };
  }, { activityTypes, bankId });
}

async function readSession(page) {
  return page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
    return {
      status: session?.status,
      cursor: session?.cursor,
      quota: session?.plan?.questionQuota,
      queue: session?.queue?.map(item => item.type),
      presented: session?.presentedActivityId,
      current: session?.queue?.[session?.cursor]?.type,
      outcomes: session?.outcomes?.map(item => ({ type: item.type, status: item.status }))
    };
  });
}

async function finishCurrentMcqStudyActivity(page) {
  await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 60000 });
  await page.locator("#mcq-stage .mcq-option-btn").first().click();
  await page.locator("#mcq-stage .mcq-nav-row button").last().click();
  await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
  assert.equal((await page.locator("#mcq-stage #mcq-summary-title").innerText()).trim(), "Activity Complete");
  assert.equal(await page.getByRole("button", { name: "Continue Study", exact: true }).count(), 1);
  assert.equal(await page.getByRole("button", { name: /Retry Missed/ }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "New Batch", exact: true }).count(), 0);
  assert.equal(await page.getByText("Next Batch Questions", { exact: true }).count(), 0);
}

async function runIntermediateMcqQueue() {
  return withBrowserCase({
    name: "shared-study-intermediate-mcq-queue",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 39301
  }, async ({ page }) => {
    const started = await startSharedQueue(page, ["mcq", "problem"], 39301);
    assert.deepEqual(started.queue.map(item => item.type), ["mcq", "problem"]);
    assert.equal(started.cursor, 0);
    assert.equal(started.quota, 2);
    await finishCurrentMcqStudyActivity(page);
    const summaryState = await readSession(page);
    assert.deepEqual(summaryState, {
      status: "active",
      cursor: 0,
      quota: 2,
      queue: ["mcq", "problem"],
      presented: started.queue[0].activityId,
      current: "mcq",
      outcomes: []
    });
    await mkdir("browser-artifacts/shared-study-queue", { recursive: true });
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/intermediate-mcq-summary.png", fullPage: true });
    await page.getByRole("button", { name: "Continue Study", exact: true }).click();
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.status === "active" && session?.cursor === 1 &&
        session?.queue?.[1]?.type === "problem" &&
        document.querySelector("#view-problem.active .problem-header");
    }, null, { timeout: 60000 });
    const advanced = await readSession(page);
    assert.deepEqual(advanced, {
      status: "active",
      cursor: 1,
      quota: 2,
      queue: ["mcq", "problem"],
      presented: advanced.presented,
      current: "problem",
      outcomes: [{ type: "mcq", status: "completed" }]
    });
    assert.ok(advanced.presented);
    const progress = (await page.locator("#study-session-bar .study-session-progress").innerText()).trim();
    assert.match(progress, /Question 2 \/ 2 · Problem solving/);
    return { started, summaryState, advanced, progress };
  });
}

async function runFinalMcqQueue() {
  return withBrowserCase({
    name: "shared-study-final-mcq-queue",
    viewport: { width: 390, height: 844 },
    mobile: true,
    storageSeed,
    seed: 39302
  }, async ({ page }) => {
    const started = await startSharedQueue(page, ["problem", "mcq"], 39302);
    assert.deepEqual(started.queue.map(item => item.type), ["problem", "mcq"]);
    assert.equal(started.cursor, 0);
    const skipped = await page.evaluate(async activityId => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      return dispatchStudyCommand("skip", { activityId });
    }, started.queue[0].activityId);
    assert.equal(skipped?.success, true);
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 60000 });
    const before = await readSession(page);
    assert.equal(before.cursor, 1);
    assert.equal(before.current, "mcq");
    assert.deepEqual(before.outcomes, [{ type: "problem", status: "skipped" }]);
    await finishCurrentMcqStudyActivity(page);
    const summaryState = await readSession(page);
    assert.equal(summaryState.status, "active");
    assert.equal(summaryState.cursor, 1);
    assert.equal(summaryState.quota, 2);
    assert.deepEqual(summaryState.queue, ["problem", "mcq"]);
    assert.deepEqual(summaryState.outcomes, [{ type: "problem", status: "skipped" }]);
    assert.equal(summaryState.presented, started.queue[1].activityId);
    await mkdir("browser-artifacts/shared-study-queue", { recursive: true });
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/final-mcq-activity-summary.png", fullPage: true });
    await page.getByRole("button", { name: "Continue Study", exact: true }).click();
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const ended = await readSession(page);
    assert.equal(ended.status, "ended");
    assert.equal(ended.cursor, 2);
    assert.equal(ended.quota, 2);
    assert.deepEqual(ended.queue, ["problem", "mcq"]);
    assert.deepEqual(ended.outcomes, [
      { type: "problem", status: "skipped" },
      { type: "mcq", status: "completed" }
    ]);
    assert.equal((await page.locator("#view-study.study-summary h1").innerText()).trim(), "Study session complete");
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/final-study-session-summary.png", fullPage: true });
    return { started, before, summaryState, ended };
  });
}

async function showStandaloneMcq(page, mode) {
  await waitForApp(page);
  const setup = await page.evaluate(async bankId => {
    localStorage.setItem("bsme.studyMcqSettings.v1", JSON.stringify({ questionCount: 1, testTimerSeconds: 0 }));
    document.querySelectorAll(".panel-view").forEach(panel => {
      panel.classList.toggle("active", panel.id === "view-mcq");
    });
    const [{ loadMcqSets }, mcq] = await Promise.all([
      import(new URL("/src/mcq/index.js", location.origin).href),
      import(new URL("/src/ui/mcq_view.js", location.origin).href)
    ]);
    const sets = await loadMcqSets([bankId]);
    if (sets.length !== 1 || !sets[0].questions.length) throw new Error("Standalone MCQ fixture bank is unavailable.");
    // The standalone setup derives its selectable batch size from the loaded bank.
    // Restrict this fixture to one real source question so the acceptance path
    // deterministically reaches the summary after a single answer.
    sets[0].questions = sets[0].questions.slice(0, 1);
    mcq.renderMcqSets(sets);
    return { title: sets[0].title, count: sets[0].questions.length };
  }, bankId);
  if (mode === "exam") await page.getByRole("tab", { name: "Exam Mode" }).click();
  const startName = mode === "study" ? "Start Study Session" : "Start Exam";
  await page.getByRole("button", { name: startName, exact: true }).click();
  await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 60000 });
  return setup;
}

async function wrongDisplayedOption(page) {
  return page.evaluate(async bankId => {
    const { loadMcqSets } = await import(new URL("/src/mcq/index.js", location.origin).href);
    const [set] = await loadMcqSets([bankId]);
    const prompt = document.querySelector("#mcq-stage .mcq-question-text")?.textContent?.trim();
    const question = set.questions.find(item => {
      const source = document.createElement("div");
      source.innerHTML = item.q;
      return source.textContent.trim() === prompt;
    });
    if (!question) throw new Error("Cannot resolve the rendered standalone question fixture.");
    const displayedOptions = [...document.querySelectorAll("#mcq-stage .mcq-option-btn .mcq-option-text")]
      .map(node => node.textContent.trim());
    const correctDisplayedIndex = displayedOptions.indexOf(question.answer.trim());
    if (correctDisplayedIndex < 0) throw new Error("Correct option is missing from the rendered question.");
    return (correctDisplayedIndex + 1) % displayedOptions.length;
  }, bankId);
}

async function completeStandaloneStudyQuestion(page, chooseWrong = false) {
  const index = chooseWrong ? await wrongDisplayedOption(page) : 0;
  await page.locator("#mcq-stage .mcq-option-btn").nth(index).click();
  await page.locator("#mcq-stage .mcq-nav-row button").last().click();
  await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
}

async function completeStandaloneExamQuestion(page, chooseWrong = false) {
  const index = chooseWrong ? await wrongDisplayedOption(page) : 0;
  await page.locator("#mcq-stage .mcq-exam-item").first().locator(".mcq-option-btn").nth(index).click();
  await page.getByRole("button", { name: "Check Answers", exact: true }).click();
  await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
}

async function runStandaloneMcqStudyControls() {
  return withBrowserCase({
    name: "standalone-mcq-study-summary-controls",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 39303
  }, async ({ page }) => {
    const setup = await showStandaloneMcq(page, "study");
    await completeStandaloneStudyQuestion(page, true);
    assert.equal((await page.locator("#mcq-stage #mcq-summary-title").innerText()).trim(), "Study Session Complete");
    assert.equal(await page.getByText("Next Batch Questions", { exact: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: /Retry Missed/ }).count(), 1);
    assert.equal(await page.getByRole("button", { name: "Back to Setup", exact: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: "New Batch", exact: true }).count(), 1);
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/standalone-study-summary.png", fullPage: true });
    await page.getByRole("button", { name: /Retry Missed/ }).click();
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Quit", exact: true }).click();
    await page.getByRole("button", { name: "Start Study Session", exact: true }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Start Study Session", exact: true }).click();
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 30000 });
    await completeStandaloneStudyQuestion(page, false);
    await page.getByRole("button", { name: "Back to Setup", exact: true }).click();
    await page.getByRole("button", { name: "Start Study Session", exact: true }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Start Study Session", exact: true }).click();
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 30000 });
    await completeStandaloneStudyQuestion(page, false);
    await page.getByRole("button", { name: "New Batch", exact: true }).click();
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 30000 });
    return { setup, retryMissed: true, backToSetup: true, newBatch: true };
  });
}

async function runStandaloneMcqExamControls() {
  return withBrowserCase({
    name: "standalone-mcq-exam-summary-controls",
    viewport: { width: 390, height: 844 },
    mobile: true,
    storageSeed,
    seed: 39304
  }, async ({ page }) => {
    const setup = await showStandaloneMcq(page, "exam");
    await completeStandaloneExamQuestion(page, true);
    assert.equal((await page.locator("#mcq-stage #mcq-summary-title").innerText()).trim(), "Exam Complete");
    assert.equal(await page.getByText("Next Batch Questions", { exact: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: /Retry Missed/ }).count(), 1);
    assert.equal(await page.getByRole("button", { name: "Back to Setup", exact: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: "New Batch", exact: true }).count(), 1);
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/standalone-exam-summary.png", fullPage: true });
    await page.getByRole("button", { name: /Retry Missed/ }).click();
    await page.locator("#mcq-stage .mcq-exam-item").first().waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Quit", exact: true }).click();
    await page.getByRole("button", { name: "Start Exam", exact: true }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Start Exam", exact: true }).click();
    await page.locator("#mcq-stage .mcq-exam-item").first().waitFor({ state: "visible", timeout: 30000 });
    await completeStandaloneExamQuestion(page, false);
    await page.getByRole("button", { name: "Back to Setup", exact: true }).click();
    await page.getByRole("button", { name: "Start Exam", exact: true }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Start Exam", exact: true }).click();
    await page.locator("#mcq-stage .mcq-exam-item").first().waitFor({ state: "visible", timeout: 30000 });
    await completeStandaloneExamQuestion(page, false);
    await page.getByRole("button", { name: "New Batch", exact: true }).click();
    await page.locator("#mcq-stage .mcq-exam-item").first().waitFor({ state: "visible", timeout: 30000 });
    return { setup, retryMissed: true, backToSetup: true, newBatch: true };
  });
}

await mkdir("browser-artifacts/shared-study-queue", { recursive: true });
const results = [];
results.push(await runIntermediateMcqQueue());
results.push(await runFinalMcqQueue());
results.push(await runStandaloneMcqStudyControls());
results.push(await runStandaloneMcqExamControls());
console.log(JSON.stringify({ check: "shared-study-queue-browser-acceptance", revision: process.env.GITHUB_SHA || "workflow-checked-out-commit", cases: results.length, results }));
