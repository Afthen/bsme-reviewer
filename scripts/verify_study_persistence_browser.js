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

async function openStudySidebar(page) {
  await page.evaluate(() => {
    const drawer = document.getElementById("sidebar-drawer");
    if (window.matchMedia("(min-width: 769px)").matches) drawer?.classList.remove("collapsed");
    else drawer?.classList.add("open");
  });
}

async function closeStudySidebar(page) {
  // Set the same final state as the close button without coupling this
  // persistence test to pointer hit-testing during concurrent CSS transitions.
  await page.evaluate(() => {
    const drawer = document.getElementById("sidebar-drawer");
    const overlay = document.getElementById("sidebar-overlay");
    if (!drawer) return;
    if (window.matchMedia("(min-width: 769px)").matches) {
      drawer.classList.add("collapsed");
      drawer.classList.remove("open");
    } else {
      drawer.classList.remove("open");
      drawer.classList.add("collapsed");
    }
    overlay?.classList.remove("active");
  });
  await page.waitForFunction(() => {
    const drawer = document.getElementById("sidebar-drawer");
    return !drawer || (
      drawer.classList.contains("collapsed") &&
      !drawer.classList.contains("open")
    );
  }, null, { timeout: 5000 });
  await page.waitForTimeout(250);
}

async function createStudyPage({ mobile = false, selectedTopicId = topicId } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1365, height: 900 },
    ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || error.message));
  // Keep generated scenarios reproducible across CI runs so equation-path
  // regressions are not confused with random fixture changes.
  await page.addInitScript(() => {
    let state = 0x6d2b79f5;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openStudySidebar(page);
  // Seed once after the first boot. An init script would run on every reload
  // and overwrite the very preference/session state this suite is verifying.
  await page.evaluate(({ topicId: topic, bankId: bank }) => {
    localStorage.clear();
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
  }, { topicId: selectedTopicId, bankId: mcqBankId });
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openStudySidebar(page);
  return { context, page, errors };
}

async function startRecipe(page, recipe, rounds = 1) {
  await openStudySidebar(page);
  const activityMap = {
    "problem-focus": ["problem"],
    "mcq-focus": ["mcq"],
    "equation-selection": ["equation-selection"],
    "unit-conversion": ["unit-conversion"],
    "recall-choose-apply": ["mcq", "equation-selection", "problem"],
    "balanced-mix": ["problem", "mcq", "equation-selection", "unit-conversion"]
  };
  const actions = page.locator("#study-activity-selector .study-topic-tag-actions button");
  await actions.filter({ hasText: "Clear" }).click();
  for (const type of (activityMap[recipe] || [])) {
    await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
  }
  await page.locator("#study-session-setup .study-rounds-select").selectOption(String(rounds));
  await page.locator("#study-session-setup .study-start").click();
  await closeStudySidebar(page);
}

async function resumeAfterRefresh(page) {
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openStudySidebar(page);
  const resume = page.locator("#study-session-setup .study-resume-button");
  await resume.waitFor({ state: "visible", timeout: 30000 });
  await resume.click();
  await closeStudySidebar(page);
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });

  // The unified workspace has no header mode tabs; Study Modes selection persists in the sidebar.
  {
    const { context, page, errors } = await createStudyPage();
    const headerTabs = await page.locator("#app-mode-switch").count();
    const modeNames = await page.locator("#study-activity-selector [data-activity-type]").evaluateAll(
      buttons => buttons.map(button => button.dataset.activityType)
    );
    if (headerTabs !== 0 ||
        modeNames.join(",") !== "problem,mcq,equation-selection,unit-conversion") {
      throw new Error("Study Modes did not replace the top-level tabs: " + JSON.stringify({ headerTabs, modeNames }));
    }
    const actions = page.locator("#study-activity-selector .study-topic-tag-actions button");
    await actions.filter({ hasText: "Clear" }).click();
    for (const type of ["problem", "mcq"]) {
      await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
    }
    await page.locator("#study-session-setup .study-rounds-select").selectOption("3");
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
  await openStudySidebar(page);
    const selected = await page.evaluate(() => ({
      problem: document.querySelector('#study-activity-selector [data-activity-type="problem"]')?.getAttribute("aria-pressed"),
      mcq: document.querySelector('#study-activity-selector [data-activity-type="mcq"]')?.getAttribute("aria-pressed"),
      equation: document.querySelector('#study-activity-selector [data-activity-type="equation-selection"]')?.getAttribute("aria-pressed"),
      rounds: document.querySelector("#study-session-setup .study-rounds-select")?.value
    }));
    if (selected.problem !== "true" || selected.mcq !== "true" ||
        selected.equation !== "false" || selected.rounds !== "3" || errors.length) {
      throw new Error("Study Modes or rounds did not survive refresh: " + JSON.stringify({ selected, errors }));
    }
    console.log(JSON.stringify({ check: "study-modes-refresh", selected }));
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

  // The selected independent mode set and round count persist while the builder is in the sidebar.
  {
    const { context, page, errors } = await createStudyPage();
    const actions = page.locator("#study-activity-selector .study-topic-tag-actions button");
    await actions.filter({ hasText: "Clear" }).click();
    for (const type of ["mcq", "unit-conversion", "equation-selection"]) {
      await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
    }
    await page.locator("#study-session-setup .study-rounds-select").selectOption("3");
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
  await openStudySidebar(page);
    const state = await page.evaluate(() => ({
      modes: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
      selectedButtons: [...document.querySelectorAll("#study-activity-selector [data-activity-type][aria-pressed='true']")]
        .map(button => button.dataset.activityType),
      rounds: document.querySelector("#study-session-setup .study-rounds-select")?.value
    }));
    if (state.modes.join(",") !== "mcq,unit-conversion,equation-selection" ||
        state.rounds !== "3" || errors.length) {
      throw new Error("Study Modes order or session length did not persist: " + JSON.stringify({ state, errors }));
    }
    console.log(JSON.stringify({ check: "study-mode-order-refresh", state }));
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
        resumeButtonVisible: Boolean(document.querySelector("#study-session-setup .study-resume-button")),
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

  // Multiple selected modes remain ordered but independent: no implicit lesson or scenario bundle.
  {
    const { context, page, errors } = await createStudyPage();
    await startRecipe(page, "recall-choose-apply");

    // Finish the MCQ block and continue into equation identification.
    for (let question = 0; question < 5; question++) {
      const option = page.locator("#mcq-stage .mcq-option-btn:not(:disabled)").first();
      await option.waitFor({ state: "visible", timeout: 60000 });
      await option.click();
      await page.locator("#mcq-stage .mcq-nav-row .btn-generate-next").click();
    }
    await page.locator("#mcq-stage .btn-generate-next").filter({ hasText: "Continue Study" }).click();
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
    const expectedTypes = ["mcq", "equation-selection", "problem"];
    if (before.cursor !== 1 || before.queue.length !== 3 ||
        before.queue.map(item => item.type).join(",") !== expectedTypes.join(",") ||
        before.queue.some(item => item.bundleId !== null ||
          item.bundleRole !== null || item.sequenceGroup !== null) ||
        before.queue[1].activityId === before.queue[2].activityId) {
      throw new Error("Selected modes were not materialized as independent ordered activities: " + JSON.stringify(before));
    }

    await resumeAfterRefresh(page);
    await page.locator("#view-study .equation-selection-choice").first().waitFor({
      state: "visible", timeout: 60000
    });
    const afterResume = await queueSnapshot();
    if (afterResume.cursor !== before.cursor ||
        JSON.stringify(afterResume.queue) !== JSON.stringify(before.queue)) {
      throw new Error("Independent activity order changed on refresh: " + JSON.stringify({ before, afterResume }));
    }

    // Commit one valid equation step and prove its activity checkpoint survives a refresh.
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
    if (!firstStep.accepted) throw new Error("No valid first equation choice: " + JSON.stringify(firstStep));
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => document.querySelectorAll("#view-study .equation-selection-step").length === 1,
      null,
      { timeout: 60000 }
    );
    const afterStepRefresh = await queueSnapshot();
    if (afterStepRefresh.cursor !== 1 ||
        afterStepRefresh.currentActivityId !== afterStepRefresh.queue[1].activityId ||
        afterStepRefresh.selectedEquationIds?.length !== 1) {
      throw new Error("Equation activity checkpoint did not survive refresh: " + JSON.stringify(afterStepRefresh));
    }

    // Finish equation identification and confirm the following problem has its own queue identity.
    const continueButton = page.locator("#view-study button").filter({ hasText: "Continue to next activity" });
    for (let attempt = 0; attempt < 8; attempt++) {
      if (await continueButton.count()) break;
      const advanced = await page.evaluate(() => {
        const root = document.querySelector("#view-study");
        const initialSteps = root?.querySelectorAll(".equation-selection-step").length || 0;
        const choices = [...(root?.querySelectorAll(".equation-selection-choice") || [])].filter(button => !button.disabled);
        for (const choice of choices) {
          choice.click();
          if ((root?.querySelectorAll(".equation-selection-step").length || 0) > initialSteps ||
              [...(root?.querySelectorAll("button") || [])].some(button =>
                button.textContent.includes("Continue to next activity"))) return true;
        }
        return false;
      });
      if (!advanced) throw new Error("Equation path could not advance through available choices.");
    }
    await continueButton.waitFor({ state: "visible", timeout: 60000 });
    await continueButton.click();
    await page.waitForFunction(
      () => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );
    const problem = await queueSnapshot();
    if (problem.cursor !== 2 ||
        problem.currentActivityId !== problem.queue[2].activityId ||
        problem.queue[1].bundleId !== null ||
        problem.queue[2].bundleId !== null ||
        problem.queue[1].activityId === problem.queue[2].activityId ||
        errors.length) {
      throw new Error("Problem generation was not kept independent from equation identification: " +
        JSON.stringify({ problem, errors }));
    }
    await resumeAfterRefresh(page);
    await page.waitForFunction(
      () => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
        Boolean(document.querySelector("#p-title")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );
    const problemAfter = await queueSnapshot();
    if (problemAfter.cursor !== 2 ||
        problemAfter.currentActivityId !== problemAfter.queue[2].activityId ||
        JSON.stringify(problemAfter.queue) !== JSON.stringify(problem.queue) || errors.length) {
      throw new Error("Independent problem activity did not survive refresh: " + JSON.stringify({ problem, problemAfter, errors }));
    }
    console.log(JSON.stringify({ check: "independent-mode-sequence-refresh", queue: problemAfter.queue }));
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
    await startRecipe(page, "problem-focus");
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
