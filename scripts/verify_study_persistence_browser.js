import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { loadTopic } from "../src/topics/index.js";
import { buildProblemStatement } from "../src/core/problem_statement.js";

const port = 4175;
const url = `http://127.0.0.1:${port}/`;
const topicId = "shafting_rigidity_deflection";
const mcqBankId = "mcq_pipe_cns_01_psychrometrics";
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Study persistence browser fixture server did not start.");
}

async function waitForApp(page) {
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );
}

async function createStudyPage({ mobile = false, selectedTopicId = topicId } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1365, height: 900 },
    ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || error.message));
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  // Seed once after the first boot. An init script would run on every reload
  // and overwrite the very preference/session state this suite is verifying.
  await page.evaluate(({ topicId: topic, bankId: bank }) => {
    localStorage.clear();
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.studyTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
    localStorage.setItem("bsme.appMode", "study");
  }, { topicId: selectedTopicId, bankId: mcqBankId });
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  return { context, page, errors };
}

async function startRecipe(page, recipe, rounds = 1) {
  await page.locator(`#view-study .study-preset-card[data-recipe="${recipe}"]`).click();
  await page.locator("#view-study .study-rounds-select").selectOption(String(rounds));
  await page.locator("#view-study .study-start").click();
}

async function resumeAfterRefresh(page) {
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  const resume = page.locator("#view-study .study-resume-button");
  await resume.waitFor({ state: "visible", timeout: 30000 });
  await resume.click();
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });

  // Top-level app mode selection must survive refresh in every supported mode.
  {
    const { context, page, errors } = await createStudyPage();
    const expectedPanels = { study: "view-study", problems: "view-problem", mcq: "view-mcq" };
    for (const mode of ["problems", "mcq", "study"]) {
      await page.locator(`#app-mode-switch [data-mode="${mode}"]`).click();
      await page.waitForFunction(
        selected => document.querySelector("#app-mode-switch .mode-switch-btn.active")?.dataset.mode === selected,
        mode
      );
      await page.reload({ waitUntil: "load", timeout: 60000 });
      await waitForApp(page);
      const actual = await page.locator("#app-mode-switch .mode-switch-btn.active").getAttribute("data-mode");
      const panel = await page.locator("main > .panel-view.active").getAttribute("id");
      if (actual !== mode || panel !== expectedPanels[mode]) {
        throw new Error(`App mode did not survive refresh: ${JSON.stringify({ mode, actual, panel })}`);
      }
    }
    if (errors.length) throw new Error(`App-mode page errors: ${JSON.stringify(errors)}`);
    console.log(JSON.stringify({ check: "app-mode-refresh", modes: expectedPanels }));
    await context.close();
  }

  // Topic application references are visible in generated problems and remain
  // informational: changing the inspected row must not mutate the problem.
  for (const mobile of [false, true]) {
    const { context, page, errors } = await createStudyPage({
      mobile,
      selectedTopicId: "shafting_rigidity_torsion"
    });
    await startRecipe(page, "problem-focus");
    await page.waitForFunction(
      () => Boolean(document.querySelector("#p-topic-reference .topic-reference-panel")) &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );
    const panel = page.locator("#p-topic-reference .topic-reference-panel");
    await panel.locator("summary").click();
    const currentBefore = await panel.locator(".topic-reference-current").textContent();
    const titleBefore = await page.locator("#p-title").textContent();
    const statementBefore = await page.locator("#p-statement").textContent();
    if (!currentBefore?.includes("Main")) {
      throw new Error("Generated torsion problem did not identify its Main application reference: " + currentBefore);
    }
    const lineButton = panel.locator('.topic-reference-select[data-application-id="line"]');
    await lineButton.click();
    const selectedText = await panel.locator(".topic-reference-selection").textContent();
    const currentAfter = await panel.locator(".topic-reference-current").textContent();
    const linePressed = await lineButton.getAttribute("aria-pressed");
    const titleAfter = await page.locator("#p-title").textContent();
    const statementAfter = await page.locator("#p-statement").textContent();
    const tableOverflow = await panel.locator(".topic-reference-table-wrap").evaluate(el => el.scrollWidth > el.clientWidth);
    if (!selectedText?.includes("Selected reference: Line") ||
        currentAfter !== currentBefore || linePressed !== "true" ||
        titleAfter !== titleBefore || statementAfter !== statementBefore ||
        (mobile && !tableOverflow) || errors.length) {
      throw new Error("Shaft application reference interaction/layout failed: " + JSON.stringify({
        mobile, currentBefore, currentAfter, selectedText, linePressed,
        titleBefore, titleAfter, tableOverflow, errors
      }));
    }
    fs.mkdirSync("browser-artifacts", { recursive: true });
    await page.screenshot({
      path: `browser-artifacts/shaft-reference-${mobile ? "mobile" : "desktop"}.png`,
      fullPage: true
    });
    console.log(JSON.stringify({
      check: "shaft-application-reference-panel",
      viewport: mobile ? "mobile" : "desktop",
      currentApplication: currentAfter,
      inspectedApplication: "Line",
      problemUnchanged: true,
      horizontalTableScroll: tableOverflow
    }));
    await context.close();
  }

  // The selected Study recipe and round count must survive while still in setup.
  {
    const { context, page, errors } = await createStudyPage();
    await page.locator('#view-study .study-preset-card[data-recipe="recall-choose-apply"]').click();
    await page.locator("#view-study .study-rounds-select").selectOption("3");
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    const selected = await page.locator('#view-study .study-preset-card[data-recipe="recall-choose-apply"]').getAttribute("aria-pressed");
    const rounds = await page.locator("#view-study .study-rounds-select").inputValue();
    if (selected !== "true" || rounds !== "3") {
      throw new Error(`Study setup preferences were lost: ${JSON.stringify({ selected, rounds })}`);
    }
    if (errors.length) throw new Error(`Study setup page errors: ${JSON.stringify(errors)}`);
    console.log(JSON.stringify({ check: "study-setup-refresh", selected, rounds }));
    await context.close();
  }

  // Study topic tags persist independently from the Topics & Mastery review selection.
  {
    const { context, page, errors } = await createStudyPage();
    const shaftTag = page.locator('#study-topic-selector [data-topic-id="shafting_rigidity_deflection"]');
    const bevelTag = page.locator('#study-topic-selector [data-topic-id="bevel_gears"]');
    await shaftTag.waitFor({ state: "visible", timeout: 30000 });
    if (await shaftTag.getAttribute("aria-pressed") !== "true") {
      throw new Error("Study topic tag did not restore its initial selected state.");
    }
    await shaftTag.click();
    await bevelTag.click();
    const before = await page.evaluate(() => ({
      study: JSON.parse(localStorage.getItem("bsme.studyTopicIds") || "[]"),
      review: JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]")
    }));
    if (JSON.stringify(before.study) !== JSON.stringify(["bevel_gears"]) ||
        JSON.stringify(before.review) !== JSON.stringify(["shafting_rigidity_deflection"])) {
      throw new Error("Study topic tags changed the wrong scope: " + JSON.stringify(before));
    }
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    const after = await page.evaluate(() => ({
      study: JSON.parse(localStorage.getItem("bsme.studyTopicIds") || "[]"),
      review: JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]"),
      shaftPressed: document.querySelector('#study-topic-selector [data-topic-id="shafting_rigidity_deflection"]')?.getAttribute("aria-pressed"),
      bevelPressed: document.querySelector('#study-topic-selector [data-topic-id="bevel_gears"]')?.getAttribute("aria-pressed")
    }));
    if (JSON.stringify(after.study) !== JSON.stringify(["bevel_gears"]) ||
        JSON.stringify(after.review) !== JSON.stringify(["shafting_rigidity_deflection"]) ||
        after.shaftPressed !== "false" || after.bevelPressed !== "true" || errors.length) {
      throw new Error("Study topic scope did not persist independently: " + JSON.stringify({ after, errors }));
    }
    console.log(JSON.stringify({ check: "study-topic-tags-refresh", after }));
    await context.close();
  }

  // Problem solving: preserve the in-progress answer and current activity.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "problem-focus");
    await page.waitForFunction(
      () => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()) &&
        document.querySelector("#p-solution-flow .step-ans-input"),
      null,
      { timeout: 60000 }
    );
    // Exercise the real problem-screen click target and the actual converter
    // overlay. The tool must start from neutral input, never the hidden answer.
    const unitControl = page.locator("#view-problem .interactive-unit").first();
    await unitControl.waitFor({ state: "visible", timeout: 30000 });
    await unitControl.click();
    const converter = page.locator("#view-unit-card");
    await converter.waitFor({ state: "visible", timeout: 30000 });
    const converterValue = await converter.locator(".uc-value").inputValue();
    const converterResult = await converter.locator(".uc-result").textContent();
    if (converterValue !== "1" ||
        !["1", "#"].includes(converterResult?.trim() || "")) {
      throw new Error(`Unit converter did not open with neutral input/result: ${JSON.stringify({ converterValue, converterResult })}`);
    }
    await converter.locator(".uc-back").click();
    await converter.waitFor({ state: "detached", timeout: 30000 });

    const answer = page.locator("#p-solution-flow .step-ans-input").first();
    await answer.fill("1e100");
    await answer.press("Enter");
    await page.waitForFunction(
      () => document.querySelector("#p-solution-flow .step-ans-input")?.classList.contains("state-wrong"),
      null,
      { timeout: 30000 }
    );
    await resumeAfterRefresh(page);
    await page.waitForTimeout(5000);
    const restoredState = await page.evaluate(() => {
      const input = document.querySelector("#p-solution-flow .step-ans-input");
      let session = null;
      let problemSession = null;
      try { session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null"); } catch {}
      try { problemSession = JSON.parse(localStorage.getItem("bsme.studyProblemSession") || "null"); } catch {}
      return {
        value: input?.value ?? null,
        stateWrong: input?.classList.contains("state-wrong") ?? false,
        statePartial: input?.classList.contains("state-partial") ?? false,
        stateCorrect: input?.classList.contains("state-correct") ?? false,
        sessionBar: document.querySelector("#study-session-bar")?.textContent,
        title: document.querySelector("#p-title")?.textContent,
        activePanel: document.querySelector("main > .panel-view.active")?.id,
        resumeButtonVisible: Boolean(document.querySelector("#view-study .study-resume-button")),
        session: session && {
          status: session.status,
          cursor: session.cursor,
          queue: session.queue,
          currentActivityState: session.currentActivityState
        },
        problemSession: problemSession && {
          topicId: problemSession.topicId,
          statement: problemSession.problem?.statement,
          firstAnswer: problemSession.problem?.solution?.[0]?.userAnswer
        }
      };
    });
    if (restoredState.value !== "1e100" || !restoredState.stateWrong ||
        !restoredState.sessionBar?.includes("Problem solving") ||
        restoredState.session?.status !== "active" ||
        restoredState.session?.cursor !== 0 || errors.length) {
      throw new Error(`Problem checkpoint did not survive refresh: ${JSON.stringify({ restoredState, errors })}`);
    }
    console.log(JSON.stringify({ check: "problem-activity-refresh", restoredState }));
    await context.close();
  }

  // Equation identification: restore the accepted equation prefix, not just the session cursor.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "equation-selection");
    await page.locator("#view-study .equation-selection-choice").first().waitFor({ state: "visible", timeout: 60000 });
    const selectionResult = await page.evaluate(() => {
      const root = document.querySelector("#view-study");
      const progress = root?.querySelector(".equation-selection-progress");
      const choices = [...(root?.querySelectorAll(".equation-selection-choice") || [])];
      for (let index = 0; index < choices.length; index++) {
        choices[index].click();
        if (/1 equation step selected/.test(progress?.textContent || "")) {
          return { accepted: true, index, count: choices.length };
        }
      }
      return { accepted: false, count: choices.length };
    });
    if (!selectionResult.accepted) {
      throw new Error(`No valid first equation choice found: ${JSON.stringify(selectionResult)}`);
    }
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => document.querySelectorAll("#view-study .equation-selection-step").length === 1,
      null,
      { timeout: 60000 }
    );
    if (errors.length) throw new Error(`Equation-selection page errors: ${JSON.stringify(errors)}`);
    console.log(JSON.stringify({ check: "equation-selection-refresh", restoredSteps: 1 }));
    await context.close();
  }

  // MCQ: preserve the selected answer and current question index.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "mcq-focus");
    await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#mcq-stage .mcq-option-btn").first().click();
    await page.waitForFunction(
      () => [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong")),
      null,
      { timeout: 30000 }
    );
    const selectedBefore = await page.evaluate(() => {
      const selected = document.querySelector("#mcq-stage .mcq-option-btn.wrong") ||
        document.querySelector("#mcq-stage .mcq-option-btn.correct");
      return selected?.querySelector(".mcq-option-key")?.textContent?.trim() || null;
    });
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong")),
      null,
      { timeout: 60000 }
    );
    const selectedAfter = await page.evaluate(() => {
      const selected = document.querySelector("#mcq-stage .mcq-option-btn.wrong") ||
        document.querySelector("#mcq-stage .mcq-option-btn.correct");
      return selected?.querySelector(".mcq-option-key")?.textContent?.trim() || null;
    });
    const disabledOptions = await page.locator("#mcq-stage .mcq-option-btn:disabled").count();
    const totalOptions = await page.locator("#mcq-stage .mcq-option-btn").count();
    if (selectedAfter?.trim() !== selectedBefore?.trim() ||
        disabledOptions !== totalOptions || errors.length) {
      throw new Error(`MCQ answer checkpoint did not survive refresh: ${JSON.stringify({ selectedBefore, selectedAfter, disabledOptions, totalOptions, errors })}`);
    }
    console.log(JSON.stringify({ check: "mcq-activity-refresh", selectedAnswer: selectedAfter?.trim() }));
    await context.close();
  }

  // Composite recipe: preserve cursor, linked scenario identity, and activity checkpoint across MCQ -> equation -> problem.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "recall-choose-apply");

    // Finish the five-question MCQ block so the same session advances to its
    // linked equation-selection activity.
    for (let question = 0; question < 5; question++) {
      const option = page.locator("#mcq-stage .mcq-option-btn:not(:disabled)").first();
      await option.waitFor({ state: "visible", timeout: 60000 });
      await option.click();
      await page.locator("#mcq-stage .mcq-nav-row .btn-generate-next").click();
    }
    // The MCQ activity has its own summary checkpoint; explicitly continue
    // from that summary to advance the enclosing Study recipe.
    await page.locator("#mcq-stage .btn-generate-next").filter({
      hasText: "Continue Study"
    }).click();
    await page.locator("#view-study .equation-selection-choice").first().waitFor({
      state: "visible", timeout: 60000
    });

    const queueSnapshot = () => page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        cursor: session?.cursor ?? null,
        status: session?.status ?? null,
        currentActivityId: session?.currentActivityState?.activityId ?? null,
        selectedEquationIds: session?.currentActivityState?.selectedEquationIds ?? null,
        queue: (session?.queue || []).map(item => ({
          type: item.type,
          activityId: item.activityId,
          topicId: item.topicId,
          bundleId: item.bundleId ?? null,
          bundleRole: item.bundleRole ?? null,
          sequenceGroup: item.sequenceGroup ?? null
        }))
      };
    });

    const before = await queueSnapshot();
    const bundleStorageKey = `bsme.studyProblemSession:${before.queue[1]?.bundleId || ""}`;
    const scenarioSnapshotRaw = await page.evaluate(
      key => localStorage.getItem(key),
      bundleStorageKey
    );
    const scenarioFingerprint = await page.evaluate(key => {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const problem = saved?.problem;
      if (!problem) return null;
      return JSON.stringify({
        topicId: saved.topicId,
        statement: problem.statement,
        system: problem.system,
        solution: problem.solution,
        equations: problem.equations,
        solverRelations: problem.solverRelations
      });
    }, bundleStorageKey);
    if (!scenarioSnapshotRaw || !scenarioFingerprint) {
      throw new Error("Composite equation activity did not persist its scenario under the bundle identity.");
    }
    const expectedTypes = ["mcq", "equation-selection", "problem"];
    if (before.cursor !== 1 || before.queue.length !== 3 ||
        before.queue.map(item => item.type).join(",") !== expectedTypes.join(",") ||
        !before.queue[1].bundleId ||
        before.queue[1].bundleId !== before.queue[2].bundleId ||
        before.queue[1].bundleRole !== "choose" ||
        before.queue[2].bundleRole !== "apply" ||
        before.queue[1].topicId !== before.queue[2].topicId ||
        before.queue.some(item => item.sequenceGroup !== "lesson")) {
      throw new Error(`Composite recipe lost its ordered scenario bundle: ${JSON.stringify(before)}`);
    }

    await resumeAfterRefresh(page);
    await page.locator("#view-study .equation-selection-choice").first().waitFor({
      state: "visible", timeout: 60000
    });
    const afterResume = await queueSnapshot();
    if (afterResume.cursor !== 1 ||
        JSON.stringify(afterResume.queue) !== JSON.stringify(before.queue)) {
      throw new Error(`Composite cursor/queue changed on refresh: ${JSON.stringify({ before, afterResume })}`);
    }

    // Commit one valid equation step, then prove its checkpoint survives a
    // refresh while the composite session remains at the same queue position.
    const firstStep = await page.evaluate(() => {
      const root = document.querySelector("#view-study");
      const progress = root?.querySelector(".equation-selection-progress");
      const initial = progress?.textContent || "";
      const choices = [...(root?.querySelectorAll(".equation-selection-choice") || [])];
      for (let index = 0; index < choices.length; index++) {
        choices[index].click();
        if ((progress?.textContent || "") !== initial) return { accepted: true, index };
      }
      return { accepted: false, count: choices.length };
    });
    if (!firstStep.accepted) {
      throw new Error(`Composite equation activity had no valid first choice: ${JSON.stringify(firstStep)}`);
    }
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => document.querySelectorAll("#view-study .equation-selection-step").length === 1,
      null,
      { timeout: 60000 }
    );
    const afterStepRefresh = await queueSnapshot();
    if (afterStepRefresh.cursor !== 1 ||
        JSON.stringify(afterStepRefresh.queue) !== JSON.stringify(before.queue) ||
        afterStepRefresh.currentActivityId !== afterStepRefresh.queue[1].activityId ||
        afterStepRefresh.selectedEquationIds?.length !== 1) {
      throw new Error(`Composite equation checkpoint did not survive refresh: ${JSON.stringify(afterStepRefresh)}`);
    }

    // Complete the equation path and advance into the paired problem activity.
    const continueToProblem = page.locator("#view-study button").filter({
      hasText: "Continue to next activity"
    });
    for (let attempt = 0; attempt < 8; attempt++) {
      if (await continueToProblem.count()) break;
      const advanced = await page.evaluate(() => {
        const root = document.querySelector("#view-study");
        const initialSteps = root?.querySelectorAll(".equation-selection-step").length || 0;
        const choices = [...(root?.querySelectorAll(".equation-selection-choice") || [])]
          .filter(button => !button.disabled);
        for (let index = 0; index < choices.length; index++) {
          choices[index].click();
          const currentSteps = root?.querySelectorAll(".equation-selection-step").length || 0;
          const hasContinue = [...(root?.querySelectorAll("button") || [])]
            .some(button => button.textContent.includes("Continue to next activity"));
          if (currentSteps > initialSteps || hasContinue) return true;
        }
        return false;
      });
      if (!advanced) {
        throw new Error("Composite equation path could not advance using the available equation inventory.");
      }
    }
    await continueToProblem.waitFor({ state: "visible", timeout: 60000 });
    await continueToProblem.click();
    await page.waitForFunction(
      () => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );

    const problemBefore = await queueSnapshot();
    const problemScenarioFingerprint = await page.evaluate(key => {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const problem = saved?.problem;
      if (!problem) return null;
      return JSON.stringify({
        topicId: saved.topicId,
        statement: problem.statement,
        system: problem.system,
        solution: problem.solution,
        equations: problem.equations,
        solverRelations: problem.solverRelations
      });
    }, bundleStorageKey);
    if (problemBefore.cursor !== 2 ||
        problemBefore.queue[2].type !== "problem" ||
        problemBefore.queue[1].bundleId !== problemBefore.queue[2].bundleId ||
        problemBefore.currentActivityId !== problemBefore.queue[2].activityId ||
        problemScenarioFingerprint !== scenarioFingerprint) {
      throw new Error(`Composite sequence did not reuse its paired scenario: ${JSON.stringify({
        problemBefore,
        scenarioChanged: problemScenarioFingerprint !== scenarioFingerprint
      })}`);
    }
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );
    const problemAfter = await queueSnapshot();
    const problemScenarioAfterRefresh = await page.evaluate(key => {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const problem = saved?.problem;
      if (!problem) return null;
      return JSON.stringify({
        topicId: saved.topicId,
        statement: problem.statement,
        system: problem.system,
        solution: problem.solution,
        equations: problem.equations,
        solverRelations: problem.solverRelations
      });
    }, bundleStorageKey);
    if (problemAfter.cursor !== 2 || problemAfter.status !== "active" ||
        problemAfter.currentActivityId !== problemAfter.queue[2].activityId ||
        JSON.stringify(problemAfter.queue) !== JSON.stringify(problemBefore.queue) ||
        problemScenarioAfterRefresh !== scenarioFingerprint || errors.length) {
      throw new Error(`Composite problem activity did not survive refresh: ${JSON.stringify({ problemBefore, problemAfter, errors })}`);
    }
    // Break the bundle deliberately: a resumed linked activity must fail
    // closed rather than silently generating a different problem.
    await page.evaluate(key => localStorage.removeItem(key), bundleStorageKey);
    await page.reload();
    await page.locator("#view-study .study-resume-button").click();
    await page.locator("#view-study.study-activity-error").waitFor({
      state: "visible", timeout: 60000
    });
    const bundleErrorText = await page.locator("#view-study").textContent();
    const missingBundleStayedMissing = await page.evaluate(
      key => localStorage.getItem(key) === null,
      bundleStorageKey
    );
    if (!bundleErrorText.includes("not regenerated") || !missingBundleStayedMissing) {
      throw new Error(`Missing linked scenario was silently regenerated: ${bundleErrorText}`);
    }
    // Restore the original snapshot only to verify session-end cleanup after
    // the fail-closed check has proved it will not regenerate missing data.
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
      key: bundleStorageKey,
      raw: scenarioSnapshotRaw
    });
    await page.locator("#study-session-bar button").filter({ hasText: "End session" }).click();
    await page.locator("#view-study.study-summary").waitFor({ state: "visible", timeout: 60000 });
    const bundleCleanedOnEnd = await page.evaluate(
      key => localStorage.getItem(key) === null,
      bundleStorageKey
    );
    if (!bundleCleanedOnEnd) throw new Error("Ended Study session retained its scenario bundle snapshot.");

    console.log(JSON.stringify({
      check: "composite-recipe-refresh",
      cursor: problemAfter.cursor,
      activityTypes: problemAfter.queue.map(item => item.type),
      sharedBundleId: problemAfter.queue[1].bundleId,
      restoredEquationSteps: afterStepRefresh.selectedEquationIds.length,
      scenarioReused: problemScenarioFingerprint === scenarioFingerprint,
      missingBundleFailsClosed: true,
      bundleCleanedOnEnd
    }));
    await context.close();
  }

  // Unit conversion: preserve the learner's typed value and attempt state.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "unit-conversion");
    const answer = page.locator("#view-study .unit-conversion-answer-input");
    await answer.waitFor({ state: "visible", timeout: 60000 });
    await answer.fill("123456789");
    await resumeAfterRefresh(page);
    const restoredAnswer = await page.locator("#view-study .unit-conversion-answer-input").inputValue();
    if (restoredAnswer !== "123456789" || errors.length) {
      throw new Error(`Unit-conversion checkpoint did not survive refresh: ${JSON.stringify({ restoredAnswer, errors })}`);
    }
    console.log(JSON.stringify({ check: "unit-conversion-refresh", restoredAnswer }));
    await context.close();
  }

  // Mobile numeric-keyboard action must submit the active answer, not advance focus.
  {
    const { context, page, errors } = await createStudyPage({ mobile: true });
    await page.locator('#app-mode-switch [data-mode="problems"]').click();
    await page.locator("#btn-generate-next").click();
    await page.waitForFunction(
      () => document.querySelector("#p-solution-flow .step-ans-input"),
      null,
      { timeout: 60000 }
    );
    const answer = page.locator("#p-solution-flow .step-ans-input").first();
    const enterHint = await answer.getAttribute("enterkeyhint");
    if (enterHint !== "done") throw new Error(`Problem answer keyboard hint should be done, received ${enterHint}`);
    await answer.fill("1e100");
    await answer.press("Enter");
    await page.waitForFunction(
      () => {
        const input = document.querySelector("#p-solution-flow .step-ans-input");
        return input?.classList.contains("state-wrong") || input?.classList.contains("state-partial");
      },
      null,
      { timeout: 30000 }
    );
    const submittedAndFocused = await answer.evaluate(input =>
      document.activeElement === input &&
      (input.classList.contains("state-wrong") || input.classList.contains("state-partial"))
    );
    if (!submittedAndFocused || errors.length) {
      throw new Error(`Mobile Enter did not commit the answer in place: ${JSON.stringify({ submittedAndFocused, errors })}`);
    }
    await answer.press("Tab");
    const tabMovedFocus = await answer.evaluate(input => document.activeElement !== input);
    if (!tabMovedFocus) throw new Error("Tab must retain its normal focus-navigation behavior after Enter submission.");
    console.log(JSON.stringify({ check: "mobile-problem-enter-submit", enterHint, tabMovedFocus }));
    await context.close();
  }

  // The unit-conversion form must use the same Done keyboard affordance while preserving Tab.
  {
    const { context, page, errors } = await createStudyPage({ mobile: true });
    await startRecipe(page, "unit-conversion");
    const answer = page.locator("#view-study .unit-conversion-answer-input");
    await answer.waitFor({ state: "visible", timeout: 60000 });
    const enterHint = await answer.getAttribute("enterkeyhint");
    if (enterHint !== "done") throw new Error(`Unit-conversion keyboard hint should be done, received ${enterHint}`);
    await answer.fill("123456789");
    await answer.press("Enter");
    await page.waitForFunction(
      () => document.querySelector("#view-study .unit-conversion-feedback")?.textContent.includes("Not quite"),
      null,
      { timeout: 30000 }
    );
    const submittedAndFocused = await answer.evaluate(input => document.activeElement === input);
    if (!submittedAndFocused || errors.length) {
      throw new Error(`Mobile unit-conversion Enter did not submit in place: ${JSON.stringify({ submittedAndFocused, errors })}`);
    }
    await answer.press("Tab");
    const checkFocused = await page.locator("#view-study .unit-conversion-check").evaluate(button => document.activeElement === button);
    if (!checkFocused) throw new Error("Tab should move from the unit answer to its Check answer button.");
    console.log(JSON.stringify({ check: "mobile-unit-conversion-enter-submit", enterHint, tabMovesToCheck: checkFocused }));
    await context.close();
  }

  // Solar PV sample collections should emerge as a semantic table in the generated
  // statement; the topic badge belongs in the problem header, not the page margin.
  for (const mobile of [false, true]) {
    const { context, page, errors } = await createStudyPage({
      mobile,
      selectedTopicId: "powerplant_design_solar_photovoltaic"
    });
    await startRecipe(page, "problem-focus");
    await page.waitForFunction(
      () => Boolean(document.querySelector(".problem-header #topic-badge")) &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );
    const solarTopic = await loadTopic("powerplant_design_solar_photovoltaic");
    const solarState = solarTopic.createSystem({ sys: "SI" });
    const solarStatement = buildProblemStatement(
      ["G_1", "P_dc_1", "P_ac_unclipped_1", "f_clip_1", "P_ac_1", "G_2", "P_dc_2", "P_ac_unclipped_2", "f_clip_2", "P_ac_2"],
      ["E_gen"],
      solarState,
      solarTopic.varsDb,
      { noun: "grid-connected photovoltaic array" }
    );
    if (!solarStatement.includes("Solar photovoltaic operating profile")) {
      throw new Error("Solar PV collection metadata did not compose a semantic table.");
    }
    await page.locator("#p-statement").evaluate((element, html) => {
      element.innerHTML = html;
      if (window.renderMathInElement) {
        window.renderMathInElement(element, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "[", right: "]", display: true },
            { left: "$", right: "$", display: false }
          ],
          output: "html",
          strict: false,
          throwOnError: false
        });
      }
    }, solarStatement);
    const table = page.locator("#p-statement .problem-statement-table");
    await table.scrollIntoViewIfNeeded();
    const tableVisible = await table.isVisible();
    const caption = await table.locator("caption").textContent();
    const rows = await table.locator("tbody tr").count();
    const renderedMath = await table.locator(".katex").count();
    const blockMath = await table.locator(".katex-display").evaluateAll(elements =>
      elements.filter(element => getComputedStyle(element).display === "block").length
    );
    const badge = page.locator(".problem-header #topic-badge");
    const badgeText = await badge.textContent();
    const badgeBox = await badge.boundingBox();
    const headerBox = await page.locator(".problem-header").boundingBox();
    const badgeCentered = Boolean(badgeBox && headerBox) &&
      Math.abs((badgeBox.x + badgeBox.width / 2) - (headerBox.x + headerBox.width / 2)) <= 3;
    const sessionBar = page.locator("#study-session-bar");
    const sessionBarVisible = await sessionBar.isVisible();
    const tableOverflow = await table.locator(".problem-statement-table-scroll").evaluate(el => el.scrollWidth > el.clientWidth);
    const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (caption !== "Solar photovoltaic operating profile" || rows < 1 || renderedMath < 1 || blockMath > 0 ||
        !badgeText?.includes("Solar Photovoltaic Powerplant") || !badgeCentered ||
        !sessionBarVisible || !tableVisible || (mobile && !tableOverflow) || pageOverflow || errors.length) {
      throw new Error("Solar PV semantic statement table/header layout failed: " + JSON.stringify({
        mobile, caption, rows, renderedMath, blockMath, badgeText, badgeCentered, sessionBarVisible, tableVisible, tableOverflow, pageOverflow, errors
      }));
    }
    fs.mkdirSync("browser-artifacts", { recursive: true });
    await page.screenshot({
      path: `browser-artifacts/solar-pv-table-${mobile ? "mobile" : "desktop"}.png`,
      fullPage: true
    });
    console.log(JSON.stringify({
      check: "solar-pv-semantic-statement-table",
      viewport: mobile ? "mobile" : "desktop",
      caption, rows, renderedMath, blockMath, badgeInHeader: true, badgeCentered, sessionBarVisible,
      horizontalTableScroll: tableOverflow, noPageOverflow: !pageOverflow
    }));
    await context.close();
  }

} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
