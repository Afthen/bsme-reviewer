import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { withBrowserCase } from "./browser_test_harness.js";

const topicId = "shafting_rigidity_deflection";
const bankId = "mcq_pipe_cns_01_psychrometrics";
const storageSeed = {
  "bsme.selectedTopicIds": JSON.stringify([topicId]),
  "bsme.selectedMcqIds": JSON.stringify([bankId]),
  "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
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
    dispatchStudyCommand("settings", { questionCount: 5, testTimerSeconds: 0 });
    const started = await dispatchStudyCommand("start", { activityTypes, questionQuota: 5 });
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
    assert.deepEqual(started.queue.map(item => item.type), ["mcq", "problem", "mcq", "problem", "mcq"]);
    assert.equal(started.cursor, 0);
    assert.equal(started.quota, 5);
    await finishCurrentMcqStudyActivity(page);
    const summaryState = await readSession(page);
    assert.deepEqual(summaryState, {
      status: "active",
      cursor: 0,
      quota: 5,
      queue: ["mcq", "problem", "mcq", "problem", "mcq"],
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
      quota: 5,
      queue: ["mcq", "problem", "mcq", "problem", "mcq"],
      presented: advanced.presented,
      current: "problem",
      outcomes: [{ type: "mcq", status: "completed" }]
    });
    assert.ok(advanced.presented);
    const progress = (await page.locator("#study-session-bar .study-session-progress").innerText()).trim();
    assert.match(progress, /Question 2 \/ 5 · Problem solving/);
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
    assert.deepEqual(started.queue.map(item => item.type), ["problem", "mcq", "problem", "mcq", "problem"]);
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
    assert.equal(summaryState.quota, 5);
    assert.deepEqual(summaryState.queue, ["problem", "mcq", "problem", "mcq", "problem"]);
    assert.deepEqual(summaryState.outcomes, [{ type: "problem", status: "skipped" }]);
    assert.equal(summaryState.presented, started.queue[1].activityId);
    await mkdir("browser-artifacts/shared-study-queue", { recursive: true });
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/final-mcq-activity-summary.png", fullPage: true });
    await page.getByRole("button", { name: "Continue Study", exact: true }).click();
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.cursor === 2 && session?.queue?.[2]?.type === "problem";
    }, null, { timeout: 30000 });
    for (let index = 2; index < started.queue.length; index++) {
      const item = started.queue[index];
      if (item.type === "problem") {
        const result = await page.evaluate(async activityId => {
          const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
          return dispatchStudyCommand("skip", { activityId });
        }, item.activityId);
        assert.equal(result?.success, true);
      } else {
        await finishCurrentMcqStudyActivity(page);
        if (index < started.queue.length - 1) {
          await page.getByRole("button", { name: "Continue Study", exact: true }).click();
        }
      }
      if (index < started.queue.length - 1) {
        await page.waitForFunction(expectedCursor => {
          const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
          return session?.status === "active" && session?.cursor === expectedCursor;
        }, index + 1, { timeout: 30000 });
      }
    }
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const ended = await readSession(page);
    assert.equal(ended.status, "ended");
    assert.equal(ended.cursor, 5);
    assert.equal(ended.quota, 5);
    assert.deepEqual(ended.queue, ["problem", "mcq", "problem", "mcq", "problem"]);
    assert.deepEqual(ended.outcomes, [
      { type: "problem", status: "skipped" },
      { type: "mcq", status: "completed" },
      { type: "problem", status: "skipped" },
      { type: "mcq", status: "completed" },
      { type: "problem", status: "skipped" }
    ]);
    assert.equal((await page.locator("#view-study.study-summary h1").innerText()).trim(), "Study session complete");
    await page.screenshot({ path: "browser-artifacts/shared-study-queue/final-study-session-summary.png", fullPage: true });
    return { started, before, summaryState, ended };
  });
}

await mkdir("browser-artifacts/shared-study-queue", { recursive: true });
// Standalone summary controls are covered by DOM regressions; this browser suite
// focuses on real shared-queue intermediate/final transitions.
const results = [];
results.push(await runIntermediateMcqQueue());
results.push(await runFinalMcqQueue());
console.log(JSON.stringify({ check: "shared-study-queue-browser-acceptance", revision: process.env.GITHUB_SHA || "workflow-checked-out-commit", cases: results.length, results }));
