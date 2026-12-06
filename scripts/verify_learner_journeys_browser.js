import assert from "node:assert/strict";
import { withBrowserCase } from "./browser_test_harness.js";

const topicId = "shafting_rigidity_deflection";
const bankId = "mcq_pipe_cns_01_psychrometrics";
const storageSeed = {
  "bsme.selectedTopicIds": JSON.stringify([topicId]),
  "bsme.selectedMcqIds": JSON.stringify([bankId])
};

async function chooseActivity(page, activityType) {
  const hamburger = page.locator("#btn-hamburger");
  if (await hamburger.getAttribute("aria-expanded") !== "true") await hamburger.click();
  await page.locator("#study-activity-selector .study-modes-actions button")
    .filter({ hasText: "Clear" }).click();
  await page.locator(`#study-activity-selector [data-activity-type="${activityType}"]`).click();
  if (await hamburger.getAttribute("aria-expanded") === "true") {
    await page.locator("#btn-close-sidebar").click();
  }
  await page.waitForFunction(() =>
    document.getElementById("btn-hamburger")?.getAttribute("aria-expanded") === "false"
  );
  const start = page.locator(
    `#view-study .study-launcher-item[data-activity-type="${activityType}"] .study-launcher-start`
  );
  await start.waitFor({ state: "visible", timeout: 15000 });
  await start.click();
}

async function waitForApp(page) {
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );
}

async function runProblemJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-desktop",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32011
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const title = (await page.locator("#p-title").innerText()).trim();
    assert.ok(title.length > 0, "a generated problem title must be visible");

    const answer = page.locator("#p-solution-flow .step-ans-input").first();
    await answer.waitFor({ state: "visible", timeout: 30000 });
    await answer.fill("1e100");
    await answer.press("Enter");
    await page.waitForFunction(() => {
      const input = document.querySelector("#p-solution-flow .step-ans-input");
      return input?.classList.contains("state-wrong") ||
        input?.classList.contains("state-partial");
    }, null, { timeout: 30000 });
    const feedbackState = await answer.evaluate(input => ({
      wrong: input.classList.contains("state-wrong"),
      partial: input.classList.contains("state-partial"),
      value: input.value
    }));
    assert.equal(feedbackState.value, "1e100");
    assert.ok(feedbackState.wrong || feedbackState.partial, "an invalid numerical answer must receive visible assessment");

    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const summary = (await page.locator("#view-study.study-summary").innerText()).trim();
    assert.match(summary, /Activity complete/);
    assert.match(summary, /1 skipped/);
    return { title, feedbackState, progression: "skipped activity and reached summary" };
  });
}


function shaftRigidityOracle() {
  // Independent textbook beam/shaft equations for the deterministic SI source
  // scenario in the selected topic. This intentionally does not import the
  // production topic system, generator, relation compiler, or solver.
  const L = 600;
  const a = 360;
  const b = 240;
  const F_v = 4000;
  const F_h = 1500;
  const d = 58;
  const E_MPa = 200000;
  const sigma_allow = 120;
  const delta_allow = 0.25;
  const F = Math.hypot(F_v, F_h);
  const I = Math.PI * d ** 4 / 64;
  const Z = Math.PI * d ** 3 / 32;
  const delta_v = F_v * a ** 2 * b ** 2 / (3 * E_MPa * I * L);
  const delta_h = F_h * a ** 2 * b ** 2 / (3 * E_MPa * I * L);
  const delta = Math.hypot(delta_v, delta_h);
  const theta_A = F * a * b * (L + b) / (6 * E_MPa * I * L);
  const theta_B = F * a * b * (L + a) / (6 * E_MPa * I * L);
  const moment_Nmm = F * a * b / L;
  const Z_str = moment_Nmm / sigma_allow;
  const d_str = Math.cbrt(32 * Z_str / Math.PI);
  const I_rig = F * a ** 2 * b ** 2 / (3 * E_MPa * L * delta_allow);
  const d_rig = (64 * I_rig / Math.PI) ** 0.25;
  const theta_allow = 0.001;
  const I_slope = F * a * b * (L + a) / (6 * E_MPa * L * theta_allow);
  return {
    L, a, b, F_v, F_h, F, d, E: 200, I, Z,
    delta_v, delta_h, delta, theta_A, theta_B,
    U_b: 0.5 * F * delta / 1000,
    M: moment_Nmm / 1000,
    sigma_b: moment_Nmm / Z,
    sigma_allow, Z_str, d_str, delta_allow, I_rig, d_rig,
    theta_allow, I_slope,
    n_delta: delta_allow / delta,
    n_theta: theta_allow / theta_B,
    n_str: sigma_allow / (moment_Nmm / Z)
  };
}

const shaftVariableNames = {
  L: "Bearing Span",
  a: "Load Distance from Bearing A",
  b: "Load Distance from Bearing B",
  F_v: "Vertical Transverse Load",
  F_h: "Horizontal Transverse Load",
  F: "Resultant Transverse Load",
  d: "Shaft Diameter",
  E: "Modulus of Elasticity",
  I: "Moment of Inertia",
  Z: "Section Modulus",
  delta_v: "Vertical Plane Deflection",
  delta_h: "Horizontal Plane Deflection",
  delta: "Resultant Shaft Deflection at Load",
  theta_A: "Slope at Bearing A",
  theta_B: "Slope at Bearing B",
  U_b: "Flexural Strain Energy",
  M: "Resultant Bending Moment",
  sigma_b: "Bending Stress",
  sigma_allow: "Allowable Bending Stress",
  Z_str: "Strength-Required Section Modulus",
  d_str: "Strength-Governed Shaft Diameter",
  delta_allow: "Allowable Lateral Deflection",
  I_rig: "Deflection-Required Moment of Inertia",
  d_rig: "Deflection-Governed Shaft Diameter",
  theta_allow: "Allowable Bearing Slope",
  I_slope: "Slope-Required Moment of Inertia",
  n_delta: "Deflection Rigidity Factor",
  n_theta: "Bearing Alignment Factor",
  n_str: "Bending Strength Margin"
};

function targetVariableFromInput(input, names) {
  const label = input.getAttribute("aria-label") || "";
  const displayName = label.replace(/^Answer for\\s+/i, "").trim();
  return Object.entries(names)
    .find(([, name]) => name.toLocaleLowerCase() === displayName.toLocaleLowerCase())?.[0] || null;
}

async function runCorrectProblemGradingJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-correct-answer-independent-oracle",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32019
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const answer = page.locator("#p-solution-flow .step-ans-input").first();
    await answer.waitFor({ state: "visible", timeout: 30000 });
    const target = await answer.evaluate(targetVariableFromInput, shaftVariableNames);
    assert.ok(target, 'the visible target must map to the independent shaft oracle');
    const expected = shaftRigidityOracle()[target];
    assert.ok(Number.isFinite(expected), `Independent oracle must resolve ${target}`);
    await answer.fill(String(expected));
    await answer.press("Enter");
    await page.waitForFunction(() =>
      document.querySelector("#p-solution-flow .step-ans-input")?.classList.contains("state-correct")
    , null, { timeout: 30000 });
    assert.equal(await answer.isDisabled(), true,
      "a correct numerical answer must visibly commit the step");
    assert.equal(await answer.evaluate(input => input.classList.contains("state-correct")), true);
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    const restored = page.locator("#p-solution-flow .step-ans-input").first();
    await restored.waitFor({ state: "visible", timeout: 60000 });
    assert.equal(await restored.evaluate(input => input.classList.contains("state-correct")), true,
      "the committed correct step must restore visibly after refresh");
    assert.equal(await restored.isDisabled(), true);
    return { target, independentlyCalculatedAnswer: expected, restoredCorrectState: true };
  });
}

async function runPartialProblemGradingJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-partial-credit-wrong-variable",
    viewport: { width: 390, height: 844 },
    mobile: true,
    storageSeed,
    seed: 32020
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const answer = page.locator("#p-solution-flow .step-ans-input").first();
    await answer.waitFor({ state: "visible", timeout: 30000 });
    const target = await answer.evaluate(targetVariableFromInput, shaftVariableNames);
    assert.ok(target, "the visible target must map to the independent shaft oracle");
    const alternateGiven = target === "L" ? { variable: "a", value: 360 } : { variable: "L", value: 600 };
    await answer.fill(`${alternateGiven.variable}=${alternateGiven.value}`);
    await answer.press("Enter");
    await page.waitForFunction(() =>
      document.querySelector("#p-solution-flow .step-ans-input")?.classList.contains("state-partial")
    , null, { timeout: 30000 });
    const feedback = (await page.locator("#p-solution-flow .answer-feedback-partial").first().innerText()).trim();
    assert.match(feedback, /Partial credit:/,
      "a physically correct value assigned to a connected but different variable must receive partial credit");
    assert.match(feedback, /given in this problem/i,
      "partial-credit diagnostics must classify the alternate quantity as a given");
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    const restored = page.locator("#p-solution-flow .step-ans-input").first();
    await restored.waitFor({ state: "visible", timeout: 60000 });
    assert.equal(await restored.evaluate(input => input.classList.contains("state-partial")), true,
      "partial-answer status must restore visibly after refresh");
    assert.equal(await restored.inputValue(), `${alternateGiven.variable}=${alternateGiven.value}`);
    const restoredFeedback = (await page.locator("#p-solution-flow .answer-feedback-partial").first().innerText()).trim();
    assert.equal(restoredFeedback, feedback,
      "the learner's partial-credit diagnostic must survive refresh");
    return { target, alternateGiven, feedback, restoredPartialState: true };
  });
}

async function runEquationJourney({ name, viewport, mobile = false, seed }) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed,
    seed
  }, async ({ page }) => {
    await chooseActivity(page, "equation-selection");
    const choices = page.locator("#view-study .equation-selection-choice");
    await choices.first().waitFor({ state: "visible", timeout: 60000 });
    const givenLabels = await page.locator(
      "#view-study .equation-selection-scope .equation-selection-variables"
    ).first().locator(".equation-selection-variable").evaluateAll(nodes =>
      nodes.map(node => (node.getAttribute("title") || node.textContent || "").trim())
    );
    const choiceCount = await choices.count();
    let knownOutputIndex = -1;
    for (let index = 0; index < choiceCount; index++) {
      const label = (await choices.nth(index).innerText()).trim();
      if (givenLabels.includes(label)) {
        knownOutputIndex = index;
        break;
      }
    }
    assert.notEqual(knownOutputIndex, -1, "the visible equation inventory must include a proposal to solve for an already-given quantity");
    await choices.nth(knownOutputIndex).click();
    const rejectedFeedback = (await page.locator("#view-study .equation-selection-feedback").innerText()).trim();
    assert.match(rejectedFeedback, /already among the known quantities/i, "an invalid known-output proposal must be visibly rejected");

    let acceptedIndex = -1;
    for (let index = 0; index < choiceCount; index++) {
      if (index === knownOutputIndex || await choices.nth(index).isDisabled()) continue;
      await choices.nth(index).click();
      const progress = (await page.locator("#view-study .equation-selection-progress").innerText()).trim();
      if (/^1 equation step selected/.test(progress)) {
        acceptedIndex = index;
        break;
      }
    }
    assert.notEqual(acceptedIndex, -1, "a valid equation/output proposal must be accepted through a real browser click");
    const acceptedFeedback = (await page.locator("#view-study .equation-selection-feedback").innerText()).trim();
    assert.match(acceptedFeedback, /Good reasoning|Correct\./);
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-study .equation-selection-step").first()
      .waitFor({ state: "visible", timeout: 60000 });
    assert.equal(await page.locator("#view-study .equation-selection-step").count(), 1,
      "the accepted equation prefix must restore visibly after refresh");
    return { rejectedFeedback, acceptedFeedback, restoredSteps: 1, viewport };
  });
}

async function runUnitConversionJourney({ name, viewport, mobile = false, seed }) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    seed,
    storageSeed
  }, async ({ page }) => {
    await chooseActivity(page, "unit-conversion");
    const answer = page.locator("#view-study .unit-conversion-answer-input");
    await answer.waitFor({ state: "visible", timeout: 60000 });
    const prompt = (await page.locator("#view-study .unit-conversion-prompt").innerText()).trim();
    assert.ok(prompt.length > 0, "the source quantity and requested target unit must be visible");
    await answer.fill("1e100");
    await page.locator("#view-study .unit-conversion-check").click();
    await page.waitForFunction(() =>
      document.querySelector("#view-study .unit-conversion-feedback")?.textContent.includes("Not quite")
    );
    const feedback = (await page.locator("#view-study .unit-conversion-feedback").innerText()).trim();
    assert.match(feedback, /Not quite/);
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-study .unit-conversion-answer-input")
      .waitFor({ state: "visible", timeout: 60000 });
    assert.equal(await page.locator("#view-study .unit-conversion-answer-input").inputValue(), "1e100",
      "the learner's entered answer must restore after refresh");
    const restoredPrompt = (await page.locator("#view-study .unit-conversion-prompt").innerText()).trim();
    const restoredAttemptState = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.currentActivityState?.unitConversion || null;
    });
    assert.ok(restoredPrompt.length > 0, "the conversion task must remain visible after refresh");
    assert.equal(restoredAttemptState?.attemptCount, 1,
      "the submitted-attempt count must survive refresh");
    assert.equal(restoredAttemptState?.attempts?.length, 1,
      "the unit-conversion evidence event must survive refresh");
    return { prompt, feedback, restoredAnswer: "1e100", restoredAttemptCount: restoredAttemptState.attemptCount, viewport };
  });
}

async function runMcqJourney({ name, viewport, mobile = false, seed }) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed,
    seed
  }, async ({ page }) => {
    await chooseActivity(page, "mcq");
    const options = page.locator("#mcq-stage .mcq-option-btn");
    await options.first().waitFor({ state: "visible", timeout: 60000 });
    const question = (await page.locator("#mcq-stage .mcq-question-text").innerText()).trim();
    assert.ok(question.length > 0, "the MCQ prompt must be visible");
    await options.first().click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong"))
    );
    const selectedKey = async () => {
      const wrong = page.locator("#mcq-stage .mcq-option-btn.wrong").first();
      const correct = page.locator("#mcq-stage .mcq-option-btn.correct").first();
      const selected = await wrong.count() ? wrong : correct;
      return (await selected.locator(".mcq-option-key").innerText()).trim();
    };
    const selectedBefore = await selectedKey();
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#mcq-stage .mcq-option-btn").first()
      .waitFor({ state: "visible", timeout: 60000 });
    const selectedAfter = await selectedKey();
    assert.equal(selectedAfter, selectedBefore, "the selected MCQ answer and grading state must restore visibly");
    await page.locator("#mcq-stage .mcq-nav-row button").filter({ hasText: "Next" }).click();
    await page.waitForFunction(() =>
      /^2 \/ /.test(document.getElementById("mcq-toolbar-progress")?.textContent || "")
    );
    const progress = (await page.locator("#mcq-toolbar-progress").innerText()).trim();
    return { question, selectedAnswer: selectedAfter, progress, viewport };
  });
}


async function runMcqMasterySelectionJourney() {
  const bankId = "mcq_pipe_cns_01_psychrometrics";
  const masterySeed = {
    "bsme.selectedTopicIds": JSON.stringify([topicId]),
    "bsme.selectedMcqIds": JSON.stringify([bankId]),
    "me_mcq_mastery": JSON.stringify({
      [`${bankId}::1`]: { attempts: [true], seen: 1 }
    })
  };
  return withBrowserCase({
    name: "journey-mcq-mastery-selection-persistence",
    viewport: { width: 1365, height: 900 },
    storageSeed: masterySeed,
    seed: 32018
  }, async ({ page }) => {
    const hamburger = page.locator("#btn-hamburger");
    if (await hamburger.getAttribute("aria-expanded") !== "true") await hamburger.click();
    const drawer = page.locator("#sidebar-drawer");
    await page.waitForFunction(() =>
      document.querySelector("#sidebar-drawer")?.getAttribute("aria-hidden") === "false"
    );
    const subject = drawer.locator('.topic-mastery-node[data-node-id="subject:PIPE-CNS"]');
    await subject.scrollIntoViewIfNeeded();
    if (await subject.getAttribute("aria-expanded") !== "true") {
      await subject.locator(".topic-mastery-disclosure").click();
    }
    const category = drawer.locator(".topic-mastery-category")
      .filter({ hasText: "PIPE-CNS-01" }).first();
    await category.scrollIntoViewIfNeeded();
    if (await category.getAttribute("aria-expanded") !== "true") {
      await category.locator(".topic-mastery-disclosure").click();
    }
    const bank = page.locator(`.topic-mastery-mcq-set[data-mcq-id="${bankId}"]`);
    await bank.waitFor({ state: "visible", timeout: 30000 });
    const mastery = (await bank.locator(".topic-mastery-percentage").innerText()).trim();
    assert.match(mastery, /^\d+% · 1\/32$/,
      "the PIPE-CNS bank leaf must visibly show its own question-level mastery projection");
    assert.ok(Number.parseInt(mastery, 10) > 50,
      "one correct attempt must raise the bank's posterior above its neutral prior");
    const progressWidth = await bank.locator(".topic-mastery-bar-fill").evaluate(node => node.style.width);
    assert.ok(Number.parseFloat(progressWidth) > 50,
      "the MCQ bank progress bar must reflect its independent evidence");

    const checkbox = bank.locator(".topic-mastery-checkbox");
    assert.equal(await checkbox.isChecked(), true, "the seeded bank selection must be visible as selected");
    await checkbox.uncheck();
    await page.waitForFunction(id =>
      !JSON.parse(localStorage.getItem("bsme.selectedMcqIds") || "[]").includes(id),
    bankId);
    await checkbox.check();
    await page.waitForFunction(id =>
      JSON.parse(localStorage.getItem("bsme.selectedMcqIds") || "[]").includes(id),
    bankId);
    const selectedTopics = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]")
    );
    assert.deepEqual(selectedTopics, [topicId],
      "changing MCQ bank selection must not mutate generated-problem topic selection");

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    const reopenedDrawer = page.locator("#sidebar-drawer");
    const reopenedSubject = reopenedDrawer.locator('.topic-mastery-node[data-node-id="subject:PIPE-CNS"]');
    if (await reopenedSubject.getAttribute("aria-expanded") !== "true") {
      await reopenedSubject.locator(".topic-mastery-disclosure").click();
    }
    const reopenedCategory = reopenedDrawer.locator(".topic-mastery-category")
      .filter({ hasText: "PIPE-CNS-01" }).first();
    if (await reopenedCategory.getAttribute("aria-expanded") !== "true") {
      await reopenedCategory.locator(".topic-mastery-disclosure").click();
    }
    const reopened = page.locator(`.topic-mastery-mcq-set[data-mcq-id="${bankId}"]`);
    await reopened.waitFor({ state: "visible", timeout: 30000 });
    assert.equal(await reopened.locator(".topic-mastery-checkbox").isChecked(), true,
      "the MCQ bank selection must restore after refresh");
    assert.equal((await reopened.locator(".topic-mastery-percentage").innerText()).trim(), mastery,
      "the MCQ bank's own mastery projection must restore after refresh");
    const finalTopics = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]")
    );
    assert.deepEqual(finalTopics, [topicId],
      "MCQ persistence must remain isolated from formula-topic selection");
    return { bankId, mastery, selectedAfterReload: true, topicSelectionIsolated: true };
  });
}

const results = [];
results.push(await runCorrectProblemGradingJourney());
results.push(await runPartialProblemGradingJourney());
results.push(await runProblemJourney());
results.push(await runEquationJourney({
  name: "journey-equation-identification-desktop",
  viewport: { width: 1365, height: 900 },
  seed: 32012
}));
results.push(await runEquationJourney({
  name: "journey-equation-identification-mobile",
  viewport: { width: 390, height: 844 },
  mobile: true,
  seed: 32013
}));
results.push(await runUnitConversionJourney({
  name: "journey-unit-conversion-desktop",
  viewport: { width: 1365, height: 900 },
  seed: 32014
}));
results.push(await runUnitConversionJourney({
  name: "journey-unit-conversion-narrow-mobile",
  viewport: { width: 320, height: 740 },
  mobile: true,
  seed: 32015
}));
results.push(await runMcqJourney({
  name: "journey-mcq-desktop",
  viewport: { width: 1365, height: 900 },
  seed: 32016
}));
results.push(await runMcqJourney({
  name: "journey-mcq-mobile",
  viewport: { width: 390, height: 844 },
  mobile: true,
  seed: 32017
}));
results.push(await runMcqMasterySelectionJourney());

console.log(JSON.stringify({ check: "real-learner-journeys", cases: results.length, results }));
