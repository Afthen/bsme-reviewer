import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import { withBrowserCase } from "./browser_test_harness.js";
import { FLOW_SKIP_STREAK_LIMIT, FLOW_MASTERY_CRITERION, FLOW_REVIEW_LIMIT } from "@core/study/flow_state.js";

const topicId = "shafting_rigidity_deflection";
const bankId = "mcq_pipe_cns_01_psychrometrics";
const storageSeed = {
  "bsme.selectedTopicIds": JSON.stringify([topicId]),
  "bsme.selectedMcqIds": JSON.stringify([bankId]),
  "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
};

async function chooseActivity(page, activityType) {
  await waitForApp(page);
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
  const start = page.locator("#view-study .study-launcher-start");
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

async function openCurriculumOnMobile(page) {
  const hamburger = page.locator("#btn-hamburger");
  if (await hamburger.getAttribute("aria-expanded") !== "true") await hamburger.click();
  await page.locator('[data-sidebar-nav="curriculum"]').click();
  if (await hamburger.getAttribute("aria-expanded") === "true") {
    await page.locator("#btn-close-sidebar").click();
  }
  await page.waitForFunction(() =>
    document.getElementById("btn-hamburger")?.getAttribute("aria-expanded") === "false"
  );
}

async function openSidebarForSecondarySurfaces(page): Promise<void> {
  const hamburger = page.locator("#btn-hamburger");
  if (await hamburger.getAttribute("aria-expanded") !== "true") await hamburger.click();
  await page.locator("#study-surfaces .study-secondary-surfaces").waitFor({ state: "visible", timeout: 15000 });
}

async function clickSecondarySurface(page, name: string, { close = true }: { close?: boolean } = {}): Promise<void> {
  await openSidebarForSecondarySurfaces(page);
  await page.getByRole("button", { name, exact: true }).click();
  if (close) await page.locator("#btn-close-sidebar").click();
}

async function runMeslVectorAssessmentJourney() {
  return withBrowserCase({
    name: "journey-mesl-vector-assessment-study-recovery",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      "bsme.selectedTopicIds": "[]",
      "bsme.selectedMcqIds": "[]",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 6, testTimerSeconds: 0 })
    },
    seed: 32031
  }, async ({ page }) => {
    await waitForApp(page);
    await openCurriculumOnMobile(page);
    const course = page.locator('#view-curriculum [data-curriculum-id="mesl-statics"]');
    await course.locator("summary.curriculum-course-summary").click();
    await course.locator(".curriculum-module-row").filter({ hasText: "Force systems and equilibrium" }).locator("summary").first().click();
    const practice = course.locator(".curriculum-practice-module");
    await practice.waitFor({ state: "visible", timeout: 30000 });
    await practice.click();

    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "null");
      return Array.isArray(sets) && sets.reduce((sum, set) => sum + (Array.isArray(set.questions) ? set.questions.length : 0), 0) === 6;
    }, null, { timeout: 60000 });
    const generated = await page.evaluate(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "[]");
      const questions = sets.flatMap(set => set.questions || []);
      return {
        count: questions.length,
        methodSelectionCount: questions.filter(question => question.assessment?.kind === "conceptual-mcq").length,
        numericalCount: questions.filter(question => question.assessment?.kind === "numerical-mcq").length,
        oracleIds: questions.map(question => question.assessment?.solution?.oracleId),
        modelIds: [...new Set(questions.map(question => question.assessment?.knowledge?.modelId))]
      };
    });
    assert.equal(generated.count, 6);
    assert.equal(generated.methodSelectionCount, 2);
    assert.equal(generated.numericalCount, 4);
    assert.ok(generated.oracleIds.includes("vector3-operation-selection-oracle-v1"));
    assert.ok(generated.oracleIds.includes("vector3-dot-product-oracle-v1"));
    assert.equal(generated.oracleIds.filter(id => id === "vector3-cross-product-oracle-v1").length, 3);
    assert.equal(generated.modelIds.length, 2);

    const options = page.locator("#mcq-stage .mcq-option-btn");
    await options.first().waitFor({ state: "visible", timeout: 30000 });
    const prompt = (await page.locator("#mcq-stage .mcq-question-text").innerText()).trim();
    await options.first().click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong"))
    );
    const selected = await page.locator("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong")
      .first().locator(".mcq-option-key").innerText();
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() => {
      const feedback = document.querySelector("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong");
      const notice = document.querySelector("#view-mcq .mcq-generated-notice");
      return Boolean(feedback || notice);
    }, null, { timeout: 30000 });
    const restored = await page.locator("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong")
      .first().locator(".mcq-option-key").innerText();
    const notice = await page.locator("#view-mcq .mcq-generated-notice").count();
    assert.equal(notice, 0, "MESL generated assessment must restore through the existing local session path");
    assert.equal(restored, selected, "the selected response and feedback must survive reload");
    return { prompt, generated, selected: selected.trim(), restored: restored.trim() };
  });
}

async function runMeslVectorAssessmentTestJourney() {
  return withBrowserCase({
    name: "journey-mesl-vector-assessment-test-recovery-and-submit",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      "bsme.selectedTopicIds": "[]",
      "bsme.selectedMcqIds": "[]",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 6, testTimerSeconds: 0 })
    },
    seed: 32032
  }, async ({ page }) => {
    await waitForApp(page);
    const launchMode = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      return dispatchStudyCommand("launch-mode", { mode: "test" });
    });
    assert.equal(launchMode?.success, true);
    await openCurriculumOnMobile(page);
    const course = page.locator('#view-curriculum [data-curriculum-id="mesl-statics"]');
    await course.locator("summary.curriculum-course-summary").click();
    await course.locator(".curriculum-module-row").filter({ hasText: "Force systems and equilibrium" }).locator("summary").first().click();
    const practice = course.locator(".curriculum-practice-module");
    await practice.waitFor({ state: "visible", timeout: 30000 });
    await practice.click();

    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "null");
      return Array.isArray(sets) && sets.reduce((sum, set) => sum + (set.questions?.length || 0), 0) === 6;
    }, null, { timeout: 60000 });
    const generated = await page.evaluate(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "[]");
      const questions = sets.flatMap(set => set.questions || []);
      return {
        count: questions.length,
        methodSelectionCount: questions.filter(question => question.assessment?.kind === "conceptual-mcq").length,
        numericalCount: questions.filter(question => question.assessment?.kind === "numerical-mcq").length,
        oracleIds: questions.map(question => question.assessment?.solution?.oracleId)
      };
    });
    assert.equal(generated.count, 6);
    assert.equal(generated.methodSelectionCount, 2);
    assert.equal(generated.numericalCount, 4);
    assert.ok(generated.oracleIds.includes("vector3-operation-selection-oracle-v1"));

    const examItems = page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item");
    await examItems.first().waitFor({ state: "visible", timeout: 30000 });
    assert.equal(await examItems.count(), 6);
    for (const item of await examItems.all()) {
      await item.locator(".mcq-option-btn").first().click();
    }
    const selectedBeforeReload = await page.locator("#mcq-stage .mcq-option-btn.selected").count();
    assert.equal(selectedBeforeReload, 6);
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 30000 });
    const selectedAfterReload = await page.locator("#mcq-stage .mcq-option-btn.selected").count();
    assert.equal(selectedAfterReload, 6, "all six Test responses must restore from the local snapshot");
    const submitted = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      return dispatchStudyCommand("submit");
    });
    assert.ok(submitted);
    await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
    return { generated, selectedBeforeReload, selectedAfterReload, submitted: Boolean(submitted) };
  });
}


async function runMeslTrigonometricProjectionAssessmentJourney() {
  return withBrowserCase({
    name: "journey-mesl-trigonometric-projection-study-recovery",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      "bsme.selectedTopicIds": "[]",
      "bsme.selectedMcqIds": "[]",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 6, testTimerSeconds: 0 })
    },
    seed: 32033
  }, async ({ page }) => {
    await waitForApp(page);
    await openCurriculumOnMobile(page);
    const foundation = page.locator('#view-curriculum [data-curriculum-id="plane-trigonometry"]');
    await foundation.locator("summary.curriculum-course-summary").click();
    await foundation.locator(".curriculum-module-row").filter({ hasText: "Identities and applications" }).locator("summary").first().click();
    const module = foundation.locator(".curriculum-course-details").filter({ hasText: "Identities and applications" });
    const practice = module.locator(".curriculum-practice-module");
    await practice.waitFor({ state: "visible", timeout: 30000 });
    assert.equal((await practice.innerText()).trim(), "Practice inclined-member projections");
    await practice.click();

    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "null");
      return Array.isArray(sets) &&
        sets.reduce((sum, set) => sum + (Array.isArray(set.questions) ? set.questions.length : 0), 0) === 2;
    }, null, { timeout: 60000 });
    const generated = await page.evaluate(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "[]");
      const questions = sets.flatMap(set => set.questions || []);
      return {
        count: questions.length,
        kinds: questions.map(question => question.assessment?.kind),
        oracleIds: questions.map(question => question.assessment?.solution?.oracleId),
        targetIds: questions.map(question => question.assessment?.prompt?.targetQuantityIds ?? [])
      };
    });
    assert.equal(generated.count, 2);
    assert.ok(generated.kinds.every(kind => kind === "numerical-mcq"));
    assert.ok(generated.oracleIds.every(id => id === "inclined-member-trigonometric-projection-oracle-v1"));
    assert.ok(generated.targetIds.every(ids => ids.length === 1));

    const options = page.locator("#mcq-stage .mcq-option-btn");
    await options.first().waitFor({ state: "visible", timeout: 30000 });
    await options.first().click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong"))
    );
    const selected = await page.locator("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong")
      .first().locator(".mcq-option-key").innerText();
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() =>
      Boolean(document.querySelector("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong")),
      null, { timeout: 30000 }
    );
    const restored = await page.locator("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong")
      .first().locator(".mcq-option-key").innerText();
    assert.equal(restored, selected, "projection response and feedback must restore through the existing local Study path");
    return { generated, selected: selected.trim(), restored: restored.trim() };
  });
}

async function runMeslReferenceJourney() {
  return withBrowserCase({
    name: "journey-mesl-reference-provenance",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32023
  }, async ({ page }) => {
    await waitForApp(page);
    const topicTree = page.locator("#sidebar-drawer .topic-mastery-tree");
    await topicTree.waitFor({ state: "visible", timeout: 30000 });
    const subjectItems = topicTree.locator('.topic-mastery-node[role="treeitem"][data-node-type="subject"]');
    const initiallyExpanded = await subjectItems.evaluateAll(nodes =>
      nodes.filter(node => node.getAttribute("aria-expanded") === "true")
        .map(node => node.getAttribute("aria-label"))
    );
    assert.deepEqual(initiallyExpanded, [],
      "the curriculum tree must not hard-code particular subjects as initially expanded");
    const firstSubject = subjectItems.first();
    await firstSubject.focus();
    await firstSubject.press("ArrowRight");
    assert.equal(await firstSubject.getAttribute("aria-expanded"), "true",
      "learners must be able to progressively expand a subject with the keyboard");
    await firstSubject.press("ArrowLeft");
    assert.equal(await firstSubject.getAttribute("aria-expanded"), "false",
      "learners must be able to collapse a subject with the keyboard");
    await page.locator('[data-sidebar-nav="curriculum"]').click();
    const section = page.locator("#view-curriculum #curriculum-mesl-scope");
    await section.waitFor({ state: "visible", timeout: 30000 });
    const scopeText = await section.innerText();
    assert.match(scopeText, /Current development focus: BSME Integrative, beginning with the MESL study scope/i,
      "the curriculum must identify Integrative as the active focus and MESL as the first slice");
    assert.match(scopeText, /MESL is the first focused slice, not the full Integrative syllabus/i,
      "the MESL outline must not be conflated with the complete Integrative subject");
    assert.doesNotMatch(scopeText, /being developed in parallel|not a later layer gated on MESL completion/i,
      "superseded parallel-priority copy must not return");
    assert.match(scopeText, /complete scope and institution-specific capstone context remain to be confirmed/i,
      "the learner-facing page must not invent an institution-specific Integrative scope");
    assert.match(scopeText, /this MESL outline is not an Integrative syllabus/i,
      "the initial MESL outline must not be presented as a complete Integrative syllabus");
    assert.doesNotMatch(scopeText, /separate later layer/i,
      "superseded Integrative sequencing copy must not return");
    const graphSection = page.locator("#view-curriculum #curriculum-knowledge-graph");
    await graphSection.waitFor({ state: "visible", timeout: 30000 });
    const graphPrecedesCurriculum = await page.evaluate(() => {
      const graph = document.querySelector("#view-curriculum #curriculum-knowledge-graph");
      const curriculum = document.querySelector("#view-curriculum #curriculum-mesl-scope");
      return Boolean(graph && curriculum && (graph.compareDocumentPosition(curriculum) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
    assert.equal(graphPrecedesCurriculum, true, "knowledge discovery must precede catalogue and curriculum detail");
    // Study references live inside collapsed module details. Expand the learner-visible
    // sections before asserting that their links are present and safely configured.
    for (const summary of await section.locator("details > summary").all()) {
      await summary.click();
    }
    const links = section.locator("a.curriculum-reference-link");
    await links.first().waitFor({ state: "visible", timeout: 30000 });
    const linkData = await links.evaluateAll(anchors => anchors.map(anchor => ({
      href: anchor.href,
      target: anchor.target,
      rel: anchor.rel,
      title: anchor.textContent?.trim() ?? ""
    })));
    assert.ok(linkData.length >= 20, "MESL modules must expose their mapped study references");
    assert.ok(linkData.every(link => link.href.startsWith("https://") &&
      link.target === "_blank" && link.rel.includes("noopener") && link.title.length > 0),
    "external study links must be HTTPS and opened safely");
    assert.ok(linkData.some(link => link.href.includes("openstax.org")));
    assert.ok(linkData.some(link => link.href.includes("ocw.mit.edu")));
    assert.ok(linkData.some(link => link.href.includes("gutenberg.org")));
    const geometryNote = await page.locator(
      '[data-curriculum-id="plane-solid-geometry"] .curriculum-scope-note'
    ).innerText();
    assert.match(geometryNote, /solid-geometry reference remains unassigned/i);

    const graphLoaderPath = "src/curriculum/knowledge_graph.js";
    const graphLoaderLoadedBefore = await page.evaluate(path =>
      performance.getEntriesByType("resource").some(entry =>
        new URL(entry.name, location.href).pathname.endsWith(path)
      ), graphLoaderPath);
    assert.equal(graphLoaderLoadedBefore, false, "the graph loader must not be fetched during initial app loading");
    await graphSection.locator(".curriculum-knowledge-graph-load").click();
    await page.waitForFunction(() =>
      document.querySelector("#curriculum-knowledge-graph > .curriculum-knowledge-graph-status")
        ?.textContent?.includes("Knowledge graph loaded from"),
    null, { timeout: 120000 });
    const graphLoaderLoadedAfter = await page.evaluate(path =>
      performance.getEntriesByType("resource").some(entry =>
        new URL(entry.name, location.href).pathname.endsWith(path)
      ), graphLoaderPath);
    assert.equal(graphLoaderLoadedAfter, true, "the graph loader must be fetched only after the user requests discovery");
    const graphTabs = graphSection.locator(".curriculum-knowledge-graph-controls button");
    await graphTabs.first().waitFor({ state: "visible", timeout: 30000 });
    const graphResolutions = (await graphTabs.allTextContents()).map(label => label.trim());
    assert.deepEqual(graphResolutions, ["Quantities", "Relations", "Concepts", "Models", "Topics", "Subjects"]);

    const conceptTab = graphSection.locator('[data-knowledge-graph-resolution="concept"]');
    await conceptTab.click();
    assert.equal(await conceptTab.getAttribute("aria-pressed"), "true");
    const graphSearch = graphSection.locator("#curriculum-knowledge-graph-search");
    await graphSearch.fill("mathematics.real-scalar");
    await page.waitForFunction(() => [
      ...document.querySelectorAll("#curriculum-knowledge-graph .curriculum-knowledge-graph-column:first-child li")
    ].some(item => /mathematics\.real-scalar/i.test(item.textContent ?? "")), null, { timeout: 15000 });
    const relationTab = graphSection.locator('[data-knowledge-graph-resolution="relation"]');
    await relationTab.click();
    assert.equal(await relationTab.getAttribute("aria-pressed"), "true");
    await graphSearch.fill("mass");
    await page.waitForFunction(() => [
      ...document.querySelectorAll("#curriculum-knowledge-graph .curriculum-knowledge-graph-column:first-child li")
    ].some(item => /mass/i.test(item.textContent ?? "")), null, { timeout: 15000 });
    const graphSummary = await graphSection.locator(".curriculum-knowledge-graph-summary").innerText();
    const filteredNodeCount = await graphSection.locator(".curriculum-knowledge-graph-column").first().locator("li").count();
    assert.match(graphSummary, /nodes.*edges.*correspondence candidates/i);
    assert.ok(filteredNodeCount > 0, "the graph search must return matching quantity nodes");

    return {
      referenceLinkCount: linkData.length,
      publishers: [...new Set(linkData.map(link => new URL(link.href).hostname))],
      geometryCoverage: "partial",
      graphResolutions,
      graphSummary,
      filteredNodeCount
    };
  });
}

async function runProductionStudyDispatcherJourney() {
  return withBrowserCase({
    name: "journey-production-study-command-dispatch",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
    },
    seed: 32021
  }, async ({ page }) => {
    await waitForApp(page);
    const dispatched = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      const selection = dispatchStudyCommand("activity-selection", { activityTypes: ["unit-conversion"] });
      const mode = dispatchStudyCommand("launch-mode", { mode: "study" });
      const settings = dispatchStudyCommand("settings", { questionCount: 5, testTimerSeconds: 0 });
      const start = await dispatchStudyCommand("start", {
        activityTypes: ["unit-conversion"],
        questionQuota: 5
      });
      return {
        selection: selection?.success,
        mode: mode?.success,
        settings: settings?.success,
        start: start?.success,
        selected: start?.state?.plan?.selectedActivityTypes,
        eligible: start?.state?.plan?.eligibleActivityTypes
      };
    });
    assert.equal(dispatched.selection, true);
    assert.equal(dispatched.mode, true);
    assert.equal(dispatched.settings, true);
    assert.equal(dispatched.start, true);
    assert.deepEqual(dispatched.selected, ["unit-conversion"]);
    assert.deepEqual(dispatched.eligible, ["unit-conversion"]);
    await page.locator("#view-study .unit-conversion-answer-input").waitFor({ state: "visible", timeout: 60000 });

    const before = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        cursor: session?.cursor,
        quota: session?.plan?.questionQuota,
        queueLength: session?.queue?.length,
        presented: session?.presentedActivityId,
        current: session?.queue?.[session?.cursor]?.activityId
      };
    });
    assert.equal(before.cursor, 0);
    assert.equal(before.quota, 5);
    assert.equal(before.queueLength, 5);
    assert.equal(before.presented, before.current);

    const skipped = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return dispatchStudyCommand("skip", { activityId: session.queue[session.cursor].activityId });
    });
    assert.equal(skipped?.success, true);
    await page.locator("#view-study .unit-conversion-answer-input").waitFor({ state: "visible", timeout: 60000 });
    const afterSkip = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return { cursor: session?.cursor, outcomes: session?.outcomes?.length, current: session?.queue?.[session?.cursor]?.type };
    });
    assert.deepEqual(afterSkip, { cursor: 1, outcomes: 1, current: "unit-conversion" });

    await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      dispatchStudyCommand("finish");
    });
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const ended = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        reason: session?.endReason,
        cursor: session?.cursor,
        outcomes: session?.outcomes?.length,
        presented: session?.presentedActivityId
      };
    });
    assert.equal(ended.status, "ended");
    assert.equal(ended.reason, "finished-early");
    assert.equal(ended.cursor, 1);
    assert.equal(ended.outcomes, 1);
    assert.ok(ended.presented);
    return { dispatched, before, afterSkip, ended };
  });
}

async function runProductionMcqDispatcherJourney() {
  return withBrowserCase({
    name: "journey-production-mcq-command-dispatch",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
    },
    seed: 32022
  }, async ({ page }) => {
    await waitForApp(page);
    const dispatched = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      dispatchStudyCommand("activity-selection", { activityTypes: ["mcq"] });
      dispatchStudyCommand("launch-mode", { mode: "test" });
      dispatchStudyCommand("settings", { questionCount: 1, testTimerSeconds: 0 });
      const start = await dispatchStudyCommand("start", { activityTypes: ["mcq"], questionQuota: 1 });
      return { success: start?.success, eligible: start?.state?.plan?.eligibleActivityTypes };
    });
    assert.equal(dispatched.success, true);
    assert.deepEqual(dispatched.eligible, ["mcq"]);
    await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 60000 });
    const letter = (await page.locator("#mcq-stage .mcq-option-btn .mcq-option-key").first().innerText()).trim();
    const commands = await page.evaluate(async selectedLetter => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      const answer = dispatchStudyCommand("answer", { letter: selectedLetter });
      const submit = dispatchStudyCommand("submit");
      return { answer, submit };
    }, letter);
    await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
    assert.ok(commands);
    assert.equal(await page.getByRole("button", { name: "Continue Study", exact: true }).count(), 1);
    await page.getByRole("button", { name: "Continue Study", exact: true }).click();
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.cursor === 1 || session?.status === "ended";
    }, null, { timeout: 30000 });
    const advanced = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        cursor: session?.cursor,
        outcomes: session?.outcomes?.length,
        type: session?.outcomes?.[0]?.type,
        result: session?.outcomes?.[0]?.status
      };
    });
    assert.equal(advanced.cursor, 1);
    assert.equal(advanced.outcomes, 1);
    assert.equal(advanced.type, "mcq");
    assert.equal(advanced.result, "completed");
    return { dispatched, letter, advanced };
  });
}

async function runSubmittedMcqTimeoutJourney() {
  return withBrowserCase({
    name: "journey-submitted-mcq-remains-completed-at-session-deadline",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 60 })
    },
    seed: 32023
  }, async ({ page }) => {
    await waitForApp(page);
    const started = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      dispatchStudyCommand("activity-selection", { activityTypes: ["mcq"] });
      dispatchStudyCommand("launch-mode", { mode: "test" });
      dispatchStudyCommand("settings", { questionCount: 1, testTimerSeconds: 60 });
      return dispatchStudyCommand("start", { activityTypes: ["mcq"], questionQuota: 1 });
    });
    assert.equal(started?.success, true);
    await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 60000 });
    const letter = (await page.locator("#mcq-stage .mcq-option-btn .mcq-option-key").first().innerText()).trim();
    const submission = await page.evaluate(async selectedLetter => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      const answer = dispatchStudyCommand("answer", { letter: selectedLetter });
      const submit = dispatchStudyCommand("submit");
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      const checkpoint = session?.currentActivityState?.mcq;
      return {
        answer,
        submit,
        phase: checkpoint?.phase ?? null,
        examSubmitted: checkpoint?.examSubmitted ?? null,
        questionIdType: typeof checkpoint?.sessionItems?.[0]?.questionId,
        summaryVisible: Boolean(document.querySelector("#mcq-stage #mcq-summary-title"))
      };
    }, letter);
    if (!submission.answer?.success || !submission.submit?.success ||
        submission.phase !== "summary" || submission.examSubmitted !== true ||
        submission.questionIdType !== "string") {
      throw new Error("Submitted MCQ exam did not reach its persisted summary state: " + JSON.stringify(submission));
    }
    await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
    const checkpoint = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.currentActivityState?.mcq;
    });
    assert.equal(checkpoint?.phase, "summary");
    assert.equal(checkpoint?.examSubmitted, true);
    assert.equal(checkpoint?.result?.total, 1);

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.waitForFunction(() => Boolean(
      document.querySelector("#mcq-stage #mcq-summary-title") ||
      document.querySelector("#view-study.study-activity-error") ||
      document.querySelector("#view-study.study-summary")
    ), null, { timeout: 10000 }).catch(() => null);
    const restoreDiagnostics = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      const snapshot = session?.currentActivityState?.mcq;
      return {
        status: session?.status ?? null,
        deadlineAt: session?.testDeadlineAt ?? null,
        now: Date.now(),
        cursor: session?.cursor ?? null,
        presentedActivityId: session?.presentedActivityId ?? null,
        currentActivity: session?.queue?.[session?.cursor] ?? null,
        checkpointActivityId: session?.currentActivityState?.activityId ?? null,
        checkpoint: snapshot ? {
          phase: snapshot.phase,
          mcqMode: snapshot.mcqMode,
          examSubmitted: snapshot.examSubmitted,
          answers: snapshot.answers,
          result: snapshot.result,
          sessionItems: snapshot.sessionItems
        } : null,
        activePanels: [...document.querySelectorAll(".active")].map(element => element.id),
        studyText: document.getElementById("view-study")?.innerText?.slice(0, 1200) ?? "",
        mcqText: document.getElementById("view-mcq")?.innerText?.slice(0, 1200) ?? "",
        activityError: document.querySelector("#view-study.study-activity-error")?.innerText ?? null
      };
    });
    if (!await page.locator("#mcq-stage #mcq-summary-title").isVisible().catch(() => false)) {
      throw new Error("Submitted MCQ summary was not restored after reload: " + JSON.stringify(restoreDiagnostics));
    }
    await page.locator("#mcq-stage #mcq-summary-title").waitFor({ state: "visible", timeout: 30000 });
    const restoredCheckpoint = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.currentActivityState?.mcq;
    });
    assert.equal(restoredCheckpoint?.phase, "summary");
    assert.equal(restoredCheckpoint?.examSubmitted, true);
    assert.deepEqual(restoredCheckpoint?.result, checkpoint.result);

    await page.evaluate(() => {
      const now = Date.now();
      Date.now = () => now + 60000;
    });
    await page.waitForTimeout(200);
    const afterClockAdvance = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        deadline: session?.testDeadlineAt ?? null,
        phase: session?.currentActivityState?.mcq?.phase ?? null,
        summaryVisible: Boolean(document.querySelector("#mcq-stage #mcq-summary-title"))
      };
    });
    assert.equal(afterClockAdvance.status, "active");
    assert.equal(afterClockAdvance.deadline, null);
    assert.equal(afterClockAdvance.phase, "summary");
    assert.equal(afterClockAdvance.summaryVisible, true);
    return { letter, checkpoint: checkpoint.result, afterClockAdvance };
  });
}

async function runUnansweredMcqTimeoutJourney() {
  return withBrowserCase({
    name: "journey-unanswered-mcq-is-not-graded-at-session-deadline",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 60 })
    },
    seed: 32024
  }, async ({ page }) => {
    await waitForApp(page);
    const started = await page.evaluate(async () => {
      const { dispatchStudyCommand } = await import(new URL("/app.js", location.origin).href);
      dispatchStudyCommand("activity-selection", { activityTypes: ["mcq"] });
      dispatchStudyCommand("launch-mode", { mode: "test" });
      dispatchStudyCommand("settings", { questionCount: 1, testTimerSeconds: 60 });
      return dispatchStudyCommand("start", { activityTypes: ["mcq"], questionQuota: 1 });
    });
    assert.equal(started?.success, true);
    await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 60000 });
    const before = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        activityId: session?.queue?.[session?.cursor]?.activityId,
        presentedActivityId: session?.presentedActivityId,
        outcomes: session?.outcomes?.length,
        answers: session?.currentActivityState?.mcq?.answers,
        examSubmitted: session?.currentActivityState?.mcq?.examSubmitted
      };
    });
    assert.equal(before.presentedActivityId, before.activityId);
    assert.equal(before.outcomes, 0);
    assert.deepEqual(before.answers, {});
    assert.equal(before.examSubmitted, false);

    await page.evaluate(() => {
      const now = Date.now();
      Date.now = () => now + 60000;
    });
    await page.waitForTimeout(200);
    const afterClockAdvance = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        deadline: session?.testDeadlineAt ?? null,
        cursor: session?.cursor,
        outcomes: session?.outcomes?.length,
        presented: session?.presentedActivityId,
        timedOut: session?.timedOutActivityId ?? null,
        answers: session?.currentActivityState?.mcq?.answers,
        examSubmitted: session?.currentActivityState?.mcq?.examSubmitted
      };
    });
    assert.equal(afterClockAdvance.status, "active");
    assert.equal(afterClockAdvance.deadline, null);
    assert.equal(afterClockAdvance.cursor, 0);
    assert.equal(afterClockAdvance.outcomes, 0);
    assert.equal(afterClockAdvance.presented, before.activityId);
    assert.equal(afterClockAdvance.timedOut, null);
    assert.deepEqual(afterClockAdvance.answers, {});
    assert.equal(afterClockAdvance.examSubmitted, false);
    return { before, afterClockAdvance };
  });
}

async function runMixedScopeFallbackJourney() {
  return withBrowserCase({
    name: "journey-mixed-scope-fallback-to-eligible-lanes",
    viewport: { width: 390, height: 844 },
    storageSeed: {
      ...storageSeed,
      "bsme.selectedTopicIds": "[]",
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem", "mcq", "unit-conversion"]),
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
    },
    seed: 32020
  }, async ({ page }) => {
    await waitForApp(page);
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
    const start = page.locator("#view-study .study-launcher-start");
    assert.equal(await start.isEnabled(), true,
      "the eligible unit-conversion lane should remain launchable when Problem and MCQ scopes are unavailable");
    const warning = await page.locator("#view-study .study-launcher-session-controls .study-launcher-requirement").last().textContent();
    assert.match(warning || "", /will be omitted from this session/);
    await start.click();
    await page.locator("#view-study .unit-conversion-answer-input").waitFor({ state: "visible", timeout: 60000 });
    const before = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        queue: (session?.queue || []).map(item => item.type),
        cursor: session?.cursor,
        quota: session?.plan?.questionQuota,
        selectedActivityTypes: session?.plan?.selectedActivityTypes,
        eligibleActivityTypes: session?.plan?.eligibleActivityTypes,
        scope: session?.plan?.scope,
        selected: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]")
      };
    });
    assert.deepEqual(before.queue, ["unit-conversion", "unit-conversion", "unit-conversion", "unit-conversion", "unit-conversion"]);
    assert.equal(before.cursor, 0);
    assert.equal(before.quota, 5);
    assert.deepEqual(before.selectedActivityTypes, ["problem", "mcq", "unit-conversion"]);
    assert.deepEqual(before.eligibleActivityTypes, ["unit-conversion"]);
    assert.deepEqual(before.scope.topicIds, []);
    assert.deepEqual(before.scope.mcqBankIds, []);
    assert.deepEqual(before.selected, ["problem", "mcq", "unit-conversion"]);

    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await page.locator("#view-study .unit-conversion-answer-input").waitFor({ state: "visible", timeout: 60000 });
    const afterSkip = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return { cursor: session?.cursor, queueLength: session?.queue?.length, current: session?.queue?.[session?.cursor]?.type };
    });
    assert.deepEqual(afterSkip, { cursor: 1, queueLength: 5, current: "unit-conversion" });
    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const ended = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return { status: session?.status, cursor: session?.cursor, outcomes: session?.outcomes?.length };
    });
    assert.deepEqual(ended, { status: "ended", cursor: 2, outcomes: 2 });
    return { before, afterSkip, ended };
  });
}




async function runActivityStartCollapsesSidebarJourney() {
  return withBrowserCase({
    name: "journey-started-activity-reclaims-primary-workspace",
    viewport: { width: 928, height: 1000 },
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify([topicId]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.studyLaunchMode.v1": "study",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
    },
    seed: 32043
  }, async ({ page }) => {
    await waitForApp(page);
    assert.equal(await page.locator("#btn-hamburger").getAttribute("aria-expanded"), "true");
    await page.locator("#view-study .study-launcher-start").click();
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const state = await page.evaluate(() => ({
      sidebarCollapsed: document.getElementById("sidebar-drawer")?.classList.contains("collapsed"),
      sidebarExpanded: document.getElementById("btn-hamburger")?.getAttribute("aria-expanded"),
      activityTitle: document.querySelector("#view-problem #p-title")?.textContent || ""
    }));
    assert.equal(state.sidebarCollapsed, true);
    assert.equal(state.sidebarExpanded, "false");
    assert.ok(state.activityTitle.length > 0);
    return state;
  });
}

async function runEmptyStudyLauncherActivitySelectionJourney() {
  return withBrowserCase({
    name: "journey-empty-study-launcher-opens-activity-selector",
    viewport: { width: 928, height: 1000 },
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify([topicId]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": "[]",
      "bsme.studyLaunchMode.v1": "study"
    },
    seed: 32042
  }, async ({ page }) => {
    await waitForApp(page);
    await page.getByRole("button", { name: "Choose activities", exact: true }).click();
    assert.equal(await page.locator("#btn-hamburger").getAttribute("aria-expanded"), "true");
    assert.equal(await page.locator('[data-sidebar-nav="home"]').getAttribute("aria-current"), "page");
    assert.equal(await page.locator('[data-sidebar-nav="topics"]').getAttribute("aria-current"), null);
    const choices = await page.locator("#study-activity-selector [data-activity-type]").count();
    assert.equal(choices, 4);
    return { drawerOpen: true, activeDestination: "home", activityChoices: choices };
  });
}

async function runTestModeEligibilityJourney() {
  return withBrowserCase({
    name: "journey-test-mode-discloses-preserved-study-only-activities",
    viewport: { width: 928, height: 1000 },
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify([topicId]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["equation-selection", "unit-conversion"]),
      "bsme.studyLaunchMode.v1": "test",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 2, testTimerSeconds: 0 })
    },
    seed: 32041
  }, async ({ page }) => {
    await waitForApp(page);
    await page.locator('[data-sidebar-nav="test"]').click();
    await page.locator("#view-study .study-launcher-title").waitFor({ state: "visible", timeout: 15000 });
    const testState = await page.evaluate(() => ({
      copy: document.querySelector("#view-study .study-launcher-empty")?.innerText || "",
      selected: [...document.querySelectorAll("#study-activity-selector [data-activity-type][aria-checked='true']")]
        .map(node => node.getAttribute("data-activity-type")),
      startDisabled: document.querySelector("#view-study .study-launcher-start")?.disabled
    }));
    assert.match(testState.copy, /Test supports Problem solving and MCQ Review only/);
    assert.match(testState.copy, /remain selected for your next Study session/);
    assert.deepEqual(testState.selected, ["equation-selection", "unit-conversion"]);
    assert.equal(testState.startDisabled, true);

    await page.locator('[data-sidebar-nav="review"]').click();
    await page.locator('#view-study .study-launcher-item[data-activity-type="equation-selection"]').waitFor({ state: "visible" });
    await page.locator('#view-study .study-launcher-item[data-activity-type="unit-conversion"]').waitFor({ state: "visible" });
    const studyState = await page.evaluate(() => ({
      selected: [...document.querySelectorAll("#study-activity-selector [data-activity-type][aria-checked='true']")]
        .map(node => node.getAttribute("data-activity-type")),
      available: [...document.querySelectorAll("#view-study .study-launcher-item[data-activity-type]")]
        .map(node => node.getAttribute("data-activity-type"))
    }));
    assert.deepEqual(studyState.selected, ["equation-selection", "unit-conversion"]);
    assert.deepEqual(studyState.available, ["equation-selection", "unit-conversion"]);
    return { testState, studyState };
  });
}

async function runEarlyEndJourney() {
  return withBrowserCase({
    name: "journey-early-end-preserves-unpresented-quota",
    viewport: { width: 928, height: 1000 },
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
    },
    seed: 32020
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.waitForFunction(() =>
      Boolean(document.querySelector("#view-problem #p-title")?.offsetParent) ||
      Boolean(document.querySelector("#view-study.study-activity-error")),
    null, { timeout: 60000 });
    const preparationError = await page.locator("#view-study.study-activity-error").innerText().catch(() => "");
    assert.equal(preparationError, "", "Study activity preparation failed: " + preparationError);
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 1000 });
    const before = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        cursor: session?.cursor,
        quota: session?.plan?.questionQuota,
        queueLength: session?.queue?.length,
        presented: session?.presentedActivityId,
        current: session?.queue?.[session?.cursor]?.activityId,
        outcomes: session?.outcomes?.length,
        problemSnapshotKeys: Object.keys(localStorage).filter(key => key.startsWith("bsme.studyProblemSession:")).sort()
      };
    });
    assert.ok(before.problemSnapshotKeys.length > 0, "the active generated problem must have a durable snapshot");
    assert.equal(before.status, "active");
    assert.equal(before.cursor, 0);
    assert.equal(before.quota, 5);
    assert.equal(before.queueLength, 5);
    assert.equal(before.presented, before.current);
    assert.equal(before.outcomes, 0);

    // Reopen the desktop sidebar during the active task to reproduce the dense
    // context panel visible in the supplied summary screenshot.
    await page.locator("#btn-hamburger").click();
    assert.equal(await page.locator("#btn-hamburger").getAttribute("aria-expanded"), "true");
    await page.getByRole("button", { name: "End session", exact: true }).click();
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const ended = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        status: session?.status,
        reason: session?.endReason,
        cursor: session?.cursor,
        queueLength: session?.queue?.length,
        presented: session?.presentedActivityId,
        outcomes: session?.outcomes?.length,
        problemSnapshotKeys: Object.keys(localStorage).filter(key => key.startsWith("bsme.studyProblemSession:")).sort(),
        summary: document.querySelector("#view-study.study-summary .study-summary-outcomes")?.textContent || "",
        sidebarCollapsed: document.getElementById("sidebar-drawer")?.classList.contains("collapsed"),
        sidebarExpanded: document.getElementById("btn-hamburger")?.getAttribute("aria-expanded")
      };
    });
    assert.equal(ended.status, "ended");
    assert.equal(ended.reason, "finished-early");
    assert.equal(ended.cursor, 0);
    assert.equal(ended.queueLength, 5);
    assert.equal(ended.presented, before.presented);
    assert.equal(ended.outcomes, 0);
    assert.deepEqual(ended.problemSnapshotKeys, before.problemSnapshotKeys,
      "early end must preserve the exposed problem's partial work");
    assert.match(ended.summary, /1 of 5 presented/);
    assert.equal(ended.sidebarCollapsed, true, "summary takes the full workspace after the sidebar was open");
    assert.equal(ended.sidebarExpanded, "false");

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    assert.equal(await page.locator("#sidebar-drawer").evaluate(node => node.classList.contains("collapsed")), true,
      "restored summary also keeps next-session navigation out of the primary workspace");
    const restored = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return {
        reason: session?.endReason,
        cursor: session?.cursor,
        outcomes: session?.outcomes?.length,
        problemSnapshotKeys: Object.keys(localStorage).filter(key => key.startsWith("bsme.studyProblemSession:")).sort()
      };
    });
    assert.deepEqual(restored, {
      reason: "finished-early", cursor: 0, outcomes: 0,
      problemSnapshotKeys: before.problemSnapshotKeys
    });

    await page.getByRole("button", { name: "Back to study activities", exact: true }).click();
    await page.locator("#view-study .study-launcher-start").click();
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const nextSessionKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter(key => key.startsWith("bsme.studyProblemSession:")).sort()
    );
    assert.equal(nextSessionKeys.length, 1);
    assert.equal(nextSessionKeys.some(key => before.problemSnapshotKeys.includes(key)), false,
      "starting a new session must retire archived partial snapshots from the prior session");
    return { before, ended, restored, nextSessionKeys };
  });
}


async function runStructuredDecisionSubmissionJourney() {
  return withBrowserCase({
    name: "journey-structured-decision-correct-partial-invalid-and-reload",
    viewport: { width: 390, height: 844 },
    storageSeed,
    seed: 32024
  }, async ({ page }) => {
    await waitForApp(page);
    await chooseActivity(page, "problem");
    await page.locator("#view-problem .solution-section").waitFor({ state: "visible", timeout: 60000 });
    const provenance = [{
      modelId: "browser-selection-fixture",
      sourceEntityId: "relation:axial-stress",
      sourceField: "equation",
      evidenceKind: "authored"
    }];
    const fixture = {
      id: "browser-structured-selection-fixture",
      kind: "structured-multi-step",
      response: { kind: "structured", fields: [
        { id: "length", label: "Axial length", response: {
          kind: "numeric", targetQuantityId: "length", expectedValue: 2,
          unit: "m", absoluteTolerance: 0.01, relativeTolerance: 0
        } },
        { id: "equation", label: "Governing equation", response: {
          kind: "selection", purpose: "governing-equation",
          options: [
            { id: "axial", label: "Average axial stress", evidenceId: "relation:axial-stress", provenance },
            { id: "torsion", label: "Circular-shaft torsion", evidenceId: "relation:torsion", provenance }
          ],
          correctOptionId: "axial"
        } }
      ] },
      prompt: { stem: "Select the governing relation and enter the independently verified length.", context: [],
        instructions: ["Choose the relation supported by the premise.", "Enter the length with a compatible unit."],
        targetQuantityIds: ["length"] },
      premise: { assumptions: ["The member is prismatic and linearly elastic."] }
    };
    const mount = () => page.evaluate(async question => {
      const { renderStructuredAssessmentView } = await import(new URL("src/ui/assessment/structured_assessment_view.js", location.href).href);
      const root = document.querySelector("#view-problem");
      if (!(root instanceof HTMLElement)) throw new Error("Problem view root is missing.");
      renderStructuredAssessmentView(root, question);
    }, fixture);
    const submit = async () => page.locator("#p-solution-flow .structured-assessment-submit").click();
    const latest = () => page.evaluate(() => {
      const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
      return attempts.filter(item => item.questionId === "browser-structured-selection-fixture").at(-1);
    });
    await mount();
    const value = page.locator("#assessment-length");
    const unit = page.locator("#p-solution-flow .structured-assessment-unit");
    const choice = page.locator("#assessment-equation");

    await value.fill("2.01");
    await unit.fill("m");
    await choice.selectOption("axial");
    await submit();
    let evidence = await latest();
    assert.equal(evidence.evaluation.status, "correct", "inclusive absolute-tolerance boundary must be accepted");
    assert.equal(evidence.evaluation.score, 1);
    assert.equal((await page.locator(".structured-assessment-summary").innerText()).trim(), "All response fields correct.");
    assert.deepEqual(evidence.evaluation.fieldResults.map(field => field.status), ["correct", "correct"]);

    await value.fill("200");
    await unit.fill("cm");
    await submit();
    evidence = await latest();
    assert.equal(evidence.evaluation.status, "correct", "unit conversion must normalize centimetres to metres");

    await value.fill("3");
    await unit.fill("m");
    await submit();
    evidence = await latest();
    assert.equal(evidence.evaluation.status, "partial");
    assert.equal(evidence.evaluation.score, 0.5, "one correct selection plus one incorrect quantity must earn deterministic partial credit");
    assert.deepEqual(evidence.evaluation.fieldResults.map(field => field.status), ["incorrect", "correct"]);
    assert.equal(await page.locator(".structured-assessment-result[data-status='incorrect']").count(), 1);
    assert.equal(await page.locator(".structured-assessment-result[data-status='correct']").count(), 1);
    assert.match(await page.locator(".structured-assessment-result").first().innerText(), /Recheck the derivation/,
      "incorrect numeric fields must expose field-specific feedback");

    await value.fill("");
    await unit.fill("m");
    await submit();
    evidence = await latest();
    assert.equal(evidence.evaluation.status, "invalid", "missing numeric response must remain invalid");
    assert.equal(evidence.evaluation.fieldResults[0].status, "invalid");
    assert.equal(evidence.evaluation.fieldResults[1].status, "correct");

    await value.fill("2");
    await unit.fill("kg");
    await submit();
    evidence = await latest();
    assert.equal(evidence.evaluation.status, "invalid", "dimensionally mismatched units must be rejected");

    const mismatch = await page.evaluate(async question => {
      const { evaluateAssessmentResponse } = await import(new URL("src/core/assessment/assessment_validation.js", location.href).href);
      return evaluateAssessmentResponse(question, {
        kind: "structured",
        fields: {
          length: { kind: "numeric", value: 2, unit: "m" },
          equation: { kind: "numeric", value: 1, unit: "m" }
        }
      });
    }, fixture);
    assert.equal(mismatch.status, "invalid", "a numeric payload cannot satisfy a selection field");

    await value.fill("2");
    await unit.fill("m");
    await choice.selectOption("");
    await submit();
    evidence = await latest();
    assert.equal(evidence.evaluation.status, "invalid", "a missing governing-equation selection must be rejected");
    assert.equal(evidence.evaluation.fieldResults[0].status, "correct");
    assert.equal(evidence.evaluation.fieldResults[1].status, "invalid");
    assert.match(evidence.evaluation.fieldResults[1].feedback, /Select one of the available evidence-backed options/);

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    // The active Study session is restored on reload; resume it instead of trying to launch a second session.
    await page.locator("#view-problem .solution-section").waitFor({ state: "visible", timeout: 60000 });
    await mount();
    assert.equal(await page.locator("#assessment-length").inputValue(), "2");
    assert.equal(await unit.inputValue(), "m", "restore the unit from the latest persisted attempt, not an earlier invalid attempt");
    assert.equal(await choice.inputValue(), "", "restore the latest deliberately unanswered equation-selection field");
    const restored = await latest();
    assert.equal(restored.evaluation.status, "invalid");
    assert.equal(restored.evaluation.feedback, evidence.evaluation.feedback);
    const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]")
      .filter(item => item.questionId === "browser-structured-selection-fixture").length);
    assert.equal(attempts, 6);
    return { correctBoundary: true, unitConversion: true, partialCredit: 0.5, invalidCases: 3, mismatch: mismatch.status, restored: restored.evaluation.status, attempts };
  });
}

async function runProblemPreparationRecoveryJourney() {
  return withBrowserCase({
    name: "journey-study-problem-preparation-error-recovery",
    viewport: { width: 1365, height: 900 },
    storageSeed: {
      ...storageSeed,
      "bsme.selectedTopicIds": JSON.stringify(["powerplant_design_open_feedwater_heater"]),
      "bsme.selectedMcqIds": "[]",
      "bsme.disableServiceWorker": "1"
    },
    seed: 32041
  }, async ({ page }) => {
    await waitForApp(page);
    await page.route("**/open_feedwater_heater/index.js", route => route.abort());
    await chooseActivity(page, "problem");
    const errorView = page.locator("#view-study.study-activity-error");
    await errorView.waitFor({ state: "visible", timeout: 60000 });
    assert.match(await errorView.innerText(), /This activity could not be prepared/i);
    const failed = await page.evaluate(() => JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null"));
    assert.equal(failed?.status, "active");
    assert.equal(failed?.cursor, 0, "failed preparation must not consume a question slot");
    assert.equal(failed?.presentedActivityId, null, "failed preparation must not mark the activity presented");
    assert.equal(failed?.preparationFailures?.[failed?.queue?.[0]?.activityId], 1,
      "the failed preparation must be recorded against the current activity");
    await page.unroute("**/open_feedwater_heater/index.js");
    await errorView.locator(".study-activity-error-actions button").click();
    await page.locator("#p-title").waitFor({ state: "visible", timeout: 60000 });
    const recovered = await page.evaluate(() => JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null"));
    assert.equal(recovered?.status, "active");
    assert.equal(recovered?.cursor, 0, "successful retry must continue the same question slot");
    return { errorShown: true, retryRecovered: true, cursor: recovered.cursor };
  });
}
async function runProblemJourney() {
  return withBrowserCase({
    name: "journey-structured-multi-step-problem-desktop",
    viewport: { width: 1365, height: 900 },
    storageSeed: {
      ...storageSeed,
      // The open feedwater-heater topic is covered by a runtime integration test
      // that proves structured multi-step generation and independent replay.
      "bsme.selectedTopicIds": JSON.stringify(["powerplant_design_open_feedwater_heater"])
    },
    seed: 32011
  }, async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("bsme.studySessionSettings.v1", JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })));
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-statement .statement-paragraph").first().waitFor({ state: "visible", timeout: 10000 });
    const statementMarkup = await page.locator("#p-statement").innerHTML();
    assert.match(statementMarkup, /class="statement-paragraph"/, "structured problem statements must preserve semantic paragraph markup");
    assert.doesNotMatch(statementMarkup, /&lt;(?:p|span)\\b/i, "generated statement markup must not be displayed as escaped source text");
    const title = (await page.locator("#p-title").innerText()).trim();
    const fields = page.locator("#p-solution-flow .structured-assessment-field");
    const fieldCount = await fields.count();
    const numericInputs = page.locator("#p-solution-flow .structured-assessment-field input[type=number]");
    const selectionControls = page.locator("#p-solution-flow .structured-assessment-selection");
    const numericCount = await numericInputs.count();
    const selectionCount = await selectionControls.count();
    assert.ok(title.length > 0);
    assert.ok(numericCount >= 2, "a structured problem must expose at least two separately graded quantities");
    assert.ok(selectionCount <= 1, "the equation decision is a bounded, single-select structured field");
    for (let index = 0; index < numericCount; index++) await numericInputs.nth(index).fill("1e100");
    let selectedOption = null;
    if (selectionCount === 1) {
      const options = selectionControls.locator("option");
      selectedOption = await options.nth(1).getAttribute("value");
      assert.ok(selectedOption, "a bounded equation-selection field must expose a selectable option");
      await selectionControls.selectOption(selectedOption);
    }
    await page.locator("#p-solution-flow .structured-assessment-submit").click();
    await page.locator("#p-solution-flow .structured-assessment-summary").waitFor({ state: "visible", timeout: 30000 });
    const evidence = await page.evaluate(() => {
      const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
      return attempts.at(-1);
    });
    const fieldResults = evidence?.evaluation?.fieldResults ?? [];
    const numericFieldIds = await page.locator("#p-solution-flow .structured-assessment-field[data-target-quantity-id]")
      .evaluateAll(nodes => nodes.map(node => node.dataset.fieldId));
    const numericResults = fieldResults.filter(result => numericFieldIds.includes(result.fieldId));
    assert.equal(numericResults.length, numericCount);
    assert.ok(numericResults.every(result => result.status === "incorrect"),
      "the deliberately out-of-range numeric responses must each be incorrect: " + JSON.stringify(fieldResults));
    const decisionResults = fieldResults.filter(result => !numericFieldIds.includes(result.fieldId));
    assert.equal(decisionResults.length, selectionCount);
    assert.ok(decisionResults.every(result => result.status === "correct" || result.status === "incorrect"));
    const expectedStatus = decisionResults.some(result => result.status === "correct") ? "partial" : "incorrect";
    assert.equal(evidence?.evaluation?.status, expectedStatus,
      "overall status must preserve field-level partial credit instead of collapsing a correct decision into incorrect");
    assert.ok(evidence?.evaluation?.score >= 0 && evidence?.evaluation?.score < 1);
    assert.equal(fieldResults.length, fieldCount);
    assert.ok(evidence?.questionId);

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 60000 });
    const restored = await numericInputs.evaluateAll(inputs => inputs.map(input => input.value));
    assert.deepEqual(restored.map(Number), Array.from({ length: numericCount }, () => 1e100),
      "restored numeric fields must preserve their numeric value regardless of browser-normalized text formatting");
    if (selectionCount === 1) assert.equal(await selectionControls.inputValue(), selectedOption);
    const restoredEvidence = await page.evaluate(() => {
      const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
      return attempts.at(-1);
    });
    assert.equal(restoredEvidence?.questionId, evidence.questionId);
    assert.equal(restoredEvidence?.evaluation?.score, evidence.evaluation.score);
    return { title, fieldCount, numericCount, selectionCount, evidence: evidence.evaluation, restored };
  });
}


const shaftVariableNames = {
  L: "Bearing Span",
  a: "Load Distance from Bearing A",
  b: "Load Distance from Bearing B",
  F: "Resultant Transverse Load",
  I: "Moment of Inertia",
  theta_A: "Slope at Bearing A"
};

function targetVariableFromInput(input, names) {
  const label = input.getAttribute("aria-label") || "";
  const displayName = label.replace(/^Answer for\s+/i, "").trim();
  return Object.entries(names)
    .find(([, name]) => displayName.toLocaleLowerCase().startsWith(name.toLocaleLowerCase()))?.[0] || null;
}

async function readDisplayedQuantity(page, variable) {
  const locator = page.locator(`#p-statement .interactive-var[data-var="${variable}"]`);
  const result = await locator.evaluate((element, variable) => {
    const token = element.closest(".math-token");
    const text = token?.textContent || "";
    const match = text.match(/=\s*([+-]?[0-9][0-9,]*(?:\.[0-9]+)?(?:e[+-]?[0-9]+)?)\s*(.*)$/i);
    const unit = token?.querySelector(`.interactive-unit[data-var="${variable}"]`)?.textContent || "";
    return match ? { value: Number(match[1].replaceAll(",", "")), unit: unit || match[2] } : null;
  }, variable);
  assert.ok(result && Number.isFinite(result.value) && result.unit,
    `Visible problem statement must expose a parseable given for ${variable}; diagnostic=${JSON.stringify(result)}`);
  return result;
}

function extractDisplayedUnit(unitText) {
  const fraction = unitText.match(/\\(?:frac|tfrac|dfrac)\{(\\(?:text|mathrm)\{[^}]+\}(?:[_^]\{[^}]+\})?)\}\{(\\(?:text|mathrm)\{[^}]+\}(?:[_^]\{[^}]+\})?)\}/i);
  if (fraction) return fraction[1] + "/" + fraction[2];
  const tex = unitText.match(/\\(?:text|mathrm)\{[^}]+\}(?:[_^]\{[^}]+\})?(?:\s*(?:\/|\\cdot|\\,)\s*\\(?:text|mathrm)\{[^}]+\}(?:[_^]\{[^}]+\})?)*/i);
  return tex?.[0] || unitText;
}

function normalizeDisplayedUnit(unit) {
  return String(unit || "")
    .replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/gi, "$1")
    .replace(/\\(?:cdot|times)/gi, "*")
    .replace(/\\[,;!]/g, "")
    .replace(/\\(?:left|right)/g, "")
    .replace(/[\u2000-\u200f\u202f\u2060]/g, "")
    .replace(/[{}\\]/g, "")
    .replace(/[_^]/g, "")
    .replace(/⁴/g, "4")
    .replace(/²/g, "2")
    .replace(/\s/g, "")
    .toLowerCase();
}

function lengthToMillimetres(quantity) {
  const unit = normalizeDisplayedUnit(quantity.unit);
  const factors = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8, ftm: 1828.8, yd: 914.4, mi: 1609344, nmi: 1852000, ftus: 304.8006096012192 };
  assert.ok(Object.hasOwn(factors, unit), "Independent oracle does not support displayed length unit [" + quantity.unit + "]");
  return quantity.value * factors[unit];
}

function lengthFromMillimetres(value, unit) {
  const normalized = normalizeDisplayedUnit(unit);
  const factors = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8, yd: 914.4, ftus: 304.8006096012192 };
  assert.ok(Object.hasOwn(factors, normalized), "Independent oracle does not support response length unit [" + unit + "]");
  return value / factors[normalized];
}

function forceToNewtons(quantity) {
  const unit = normalizeDisplayedUnit(quantity.unit);
  if (unit === "n") return quantity.value;
  if (unit === "kn") return quantity.value * 1000;
  if (unit === "lbf" || unit === "lb_f") return quantity.value * 4.4482216152605;
  if (unit === "klbf" || unit === "klb_f") return quantity.value * 4448.2216152605;
  if (unit === "kgf" || unit === "kg_f") return quantity.value * 9.80665;
  assert.fail("Independent oracle does not support displayed force unit [" + quantity.unit + "]");
}

function forceFromNewtons(value, unit) {
  const normalized = normalizeDisplayedUnit(unit);
  if (normalized === "n") return value;
  if (normalized === "kn") return value / 1000;
  if (normalized === "lbf") return value / 4.4482216152605;
  if (normalized === "klbf") return value / 4448.2216152605;
  if (normalized === "kgf") return value / 9.80665;
  assert.fail("Independent oracle does not support response force unit [" + unit + "]");
}

function modulusToMPa(quantity) {
  const unit = normalizeDisplayedUnit(quantity.unit);
  if (unit === "mpa") return quantity.value;
  if (unit === "gpa") return quantity.value * 1000;
  if (unit === "pa") return quantity.value / 1e6;
  if (unit === "ksi" || (unit.includes("klbf") && unit.includes("in2"))) {
    return quantity.value * 6.894757293168;
  }
  assert.fail("Independent oracle does not support displayed modulus unit [" + quantity.unit + "]");
}

function inertiaToMillimetres4(quantity) {
  const unit = normalizeDisplayedUnit(quantity.unit);
  if (unit === "mm4") return quantity.value;
  if (unit === "cm4") return quantity.value * 1e4;
  if (unit === "m4") return quantity.value * 1e12;
  if (unit === "in4") return quantity.value * 25.4 ** 4;
  assert.fail("Independent oracle does not support displayed inertia unit [" + quantity.unit + "]");
}

function inertiaFromMillimetres4(value, unit) {
  const normalized = normalizeDisplayedUnit(unit);
  if (normalized === "mm4") return value;
  if (normalized === "cm4") return value / 1e4;
  if (normalized === "m4") return value / 1e12;
  if (normalized === "in4") return value / (25.4 ** 4);
  assert.fail("Independent oracle does not support response inertia unit [" + unit + "]");
}

function angleToRadians(quantity) {
  const unit = normalizeDisplayedUnit(quantity.unit);
  if (unit === "rad") return quantity.value;
  if (unit === "mrad") return quantity.value / 1000;
  if (unit === "deg" || unit === "degree" || unit === "degrees") return quantity.value * Math.PI / 180;
  assert.fail("Independent shaft oracle does not support angle unit [" + quantity.unit + "]");
}

function valueInResponseUnit(target, value, unit) {
  if (["L", "a", "b", "d", "d_rig", "d_str", "delta_v", "delta_h", "delta"].includes(target)) {
    return lengthFromMillimetres(value, unit);
  }
  if (target === "F") return forceFromNewtons(value, unit);
  if (["I", "I_x", "I_rig", "I_slope"].includes(target)) return inertiaFromMillimetres4(value, unit);
  if (target === "theta_A" || target === "theta_B") {
    return normalizeDisplayedUnit(unit) === "deg" ? value * 180 / Math.PI : value;
  }
  if (target === "M") {
    const normalized = normalizeDisplayedUnit(unit);
    if (normalized === "n*mm" || normalized === "nmm") return value;
    if (normalized === "n*m" || normalized === "nm") return value / 1000;
    if (normalized === "kn*m" || normalized === "knm") return value / 1e6;
    if (normalized === "lbf*in" || normalized === "lbfin") return value / (4.4482216152605 * 25.4);
    if (normalized === "klbf*in" || normalized === "klbfin") return value / (4448.2216152605 * 25.4);
  }
  assert.fail("Independent shaft oracle does not support target " + target + " in response unit [" + unit + "]");
}

async function readDisplayedQuantityIfPresent(page, variable) {
  const locator = page.locator(`#p-statement .interactive-var[data-var="${variable}"]`);
  if (await locator.count() === 0) return null;
  const displayed = await locator.first().evaluate((element, variable) => {
    const wrapper = element.closest(".math-token");
    const semanticWrapper = wrapper?.cloneNode(true);
    for (const katex of semanticWrapper?.querySelectorAll(".katex") || []) {
      const annotation = katex.querySelector('annotation[encoding="application/x-tex"]');
      const math = katex.querySelector(".katex-mathml math");
      if (annotation || math) {
        katex.replaceWith(document.createTextNode(annotation?.textContent || math?.textContent || ""));
      }
    }
    const text = (semanticWrapper?.textContent || wrapper?.textContent || "").replaceAll("{,}", ",").replace(/\\,/g, " ");
    const match = text.match(/=\s*([+-]?[0-9][0-9,]*(?:\.[0-9]+)?(?:e[+-]?[0-9]+)?)\s*(.*)$/i);
    const unitElement = wrapper?.querySelector(`.interactive-unit[data-var="${variable}"]`);
    const unitText = unitElement?.querySelector('annotation[encoding="application/x-tex"]')?.textContent ||
      unitElement?.textContent || "";
    return match ? {
      value: Number(match[1].replaceAll(",", "")),
      unitText,
      source: semanticWrapper ? "katex-mathml" : "rendered-text"
    } : null;
  }, variable);
  return displayed
    ? { value: displayed.value, unit: extractDisplayedUnit(displayed.unitText) }
    : null;
}

async function shaftRigidityOracleFromVisibleGivens(page, target) {
  // Independent calculations use only learner-visible givens and canonical
  // beam/shaft relations, never the generated answer values.
  const [E_plain, E_y, Fv_display, Fh_display, L_display, a_display, b_display, d_display, I_plain, I_x, deltaAllow_display, thetaAllow_display, thetaB_display] = await Promise.all([
    readDisplayedQuantityIfPresent(page, "E"),
    readDisplayedQuantityIfPresent(page, "E_y"),
    readDisplayedQuantityIfPresent(page, "F_v"),
    readDisplayedQuantityIfPresent(page, "F_h"),
    readDisplayedQuantityIfPresent(page, "L"),
    readDisplayedQuantityIfPresent(page, "a"),
    readDisplayedQuantityIfPresent(page, "b"),
    readDisplayedQuantityIfPresent(page, "d"),
    readDisplayedQuantityIfPresent(page, "I"),
    readDisplayedQuantityIfPresent(page, "I_x"),
    readDisplayedQuantityIfPresent(page, "delta_allow"),
    readDisplayedQuantityIfPresent(page, "theta_allow"),
    readDisplayedQuantityIfPresent(page, "theta_B")
  ]);
  const E_display = E_plain ?? E_y;
  const I_display = I_plain ?? I_x;
  const requireQuantity = (quantity, variable) => {
    assert.ok(quantity && Number.isFinite(quantity.value) && quantity.unit,
      "Independent shaft oracle requires visible given " + variable);
    return quantity;
  };
  const F_v = Fv_display ? forceToNewtons(Fv_display) : null;
  const F_h = Fh_display ? forceToNewtons(Fh_display) : null;
  const F = F_v !== null && F_h !== null ? Math.hypot(F_v, F_h) : null;

  const L_for_inertia = L_display ? lengthToMillimetres(L_display) : null;
  const b_for_inertia = b_display ? lengthToMillimetres(b_display) : null;
  const a_for_inertia = a_display ? lengthToMillimetres(a_display)
    : L_for_inertia !== null && b_for_inertia !== null ? L_for_inertia - b_for_inertia : null;
  const thetaB_rad = thetaB_display
    ? angleToRadians(thetaB_display)
    : null;
  const I_from_bearing_slope = thetaB_rad !== null && F !== null && E_display && L_for_inertia !== null &&
      a_for_inertia !== null && b_for_inertia !== null
    ? F * a_for_inertia * b_for_inertia * (L_for_inertia + a_for_inertia) /
      (6 * modulusToMPa(E_display) * L_for_inertia * thetaB_rad)
    : null;
  const I = I_display
    ? inertiaToMillimetres4(I_display)
    : d_display
      ? Math.PI * lengthToMillimetres(d_display) ** 4 / 64
      : I_from_bearing_slope;
  if (target === "I" || target === "I_x") {
    assert.ok(Number.isFinite(I),
      "Independent shaft oracle requires visible I or d; target=" + target +
      "; visible=" + JSON.stringify(await page.locator("#p-statement .interactive-var").evaluateAll(nodes =>
        nodes.map(node => ({
          variable: node.getAttribute("data-var"),
          text: node.closest(".math-token")?.textContent?.trim() || node.textContent?.trim()
        }))
      )));
    return { I, I_x: I };
  }
  if (target === "d") {
    assert.ok(Number.isFinite(I), "Independent shaft oracle requires visible I");
    return { d: (64 * I / Math.PI) ** 0.25 };
  }
  if (target === "I_rig" || target === "d_rig") {
    assert.ok(Number.isFinite(F) && Number.isFinite(E_display?.value) &&
      Number.isFinite(deltaAllow_display?.value) && L_display && a_display && b_display,
      "Independent rigidity-sizing oracle requires visible resultant loads, E, allowable deflection, and bearing spans");
    const E = modulusToMPa(E_display);
    const L = lengthToMillimetres(L_display);
    const a = lengthToMillimetres(a_display);
    const b = lengthToMillimetres(b_display);
    const deltaAllow = lengthToMillimetres(deltaAllow_display);
    const I_rig = F * a ** 2 * b ** 2 / (3 * E * L * deltaAllow);
    return { I_rig, d_rig: (64 * I_rig / Math.PI) ** 0.25 };
  }
  if (target === "I_slope") {
    assert.ok(Number.isFinite(F) && E_display && thetaAllow_display && L_display && a_display && b_display,
      "Independent slope-sizing oracle requires visible loads, E, allowable slope, and bearing spans");
    const E = modulusToMPa(E_display);
    const L = lengthToMillimetres(L_display);
    const a = lengthToMillimetres(a_display);
    const b = lengthToMillimetres(b_display);
    const thetaAllow = angleToRadians(thetaAllow_display);
    const I_slope = F * a * b * (L + a) / (6 * E * L * thetaAllow);
    return { I_slope };
  }
  if (target === "F") {
    assert.ok(Number.isFinite(F), "Independent shaft oracle requires visible F_v and F_h");
    return { F };
  }

  const availableSpans = [L_display, a_display, b_display].filter(Boolean).length;
  assert.ok(availableSpans >= 2,
    `Independent shaft oracle needs at least two visible span quantities; target=${target}, visible=${JSON.stringify({ L: L_display, a: a_display, b: b_display })}`);
  const L = L_display ? lengthToMillimetres(L_display)
    : lengthToMillimetres(a_display) + lengthToMillimetres(b_display);
  const a = a_display ? lengthToMillimetres(a_display) : L - lengthToMillimetres(b_display);
  const b = b_display ? lengthToMillimetres(b_display) : L - a;
  if (target === "L" || target === "a" || target === "b") return { L, a, b };

  const E = modulusToMPa(requireQuantity(E_display, "E_y"));
  const delta_v = F_v === null ? null : F_v * a ** 2 * b ** 2 / (3 * E * I * L);
  const delta_h = F_h === null ? null : F_h * a ** 2 * b ** 2 / (3 * E * I * L);
  if (target === "delta_v") {
    assert.ok(Number.isFinite(delta_v), "Independent vertical-plane oracle requires visible F_v");
    return { delta_v };
  }
  if (target === "delta_h") {
    assert.ok(Number.isFinite(delta_h), "Independent horizontal-plane oracle requires visible F_h");
    return { delta_h };
  }
  if (target === "delta") {
    assert.ok(Number.isFinite(delta_v) && Number.isFinite(delta_h),
      "Independent resultant-deflection oracle requires visible F_v and F_h");
    return { delta: Math.hypot(delta_v, delta_h) };
  }
  if (target === "theta_A" || target === "theta_B") {
    assert.ok(Number.isFinite(F), "Independent bearing-slope oracle requires visible resultant transverse load");
    const theta_A = F * a * b * (L + b) / (6 * E * I * L);
    const theta_B = F * a * b * (L + a) / (6 * E * I * L);
    return { theta_A, theta_B };
  }
  assert.fail(`Independent shaft oracle does not resolve target ${target}`);
}

async function fillStructuredShaftResponse(page, incorrectFieldIndex = -1) {
  const fieldsets = page.locator("#p-solution-flow .structured-assessment-field");
  const numericFields = fieldsets.filter({ has: page.locator("input.structured-assessment-value[type=number]") });
  const numericCount = await numericFields.count();
  assert.ok(numericCount >= 2, "structured shaft assessment must expose at least two numeric quantities");
  const answers = [];
  for (let index = 0; index < numericCount; index++) {
    const fieldset = numericFields.nth(index);
    const target = await fieldset.getAttribute("data-target-quantity-id");
    assert.ok(target, "every numeric structured field must expose its target quantity identity");
    const oracle = await shaftRigidityOracleFromVisibleGivens(page, target);
    const expected = oracle[target];
    assert.ok(Number.isFinite(expected), `independent shaft oracle must resolve ${target}`);
    const unitInput = fieldset.locator("input.structured-assessment-unit");
    const unit = await unitInput.inputValue();
    const expectedInUnit = valueInResponseUnit(target, expected, unit);
    const submitted = index === incorrectFieldIndex
      ? expectedInUnit * 1.1 + (expectedInUnit === 0 ? 1 : 0)
      : expectedInUnit;
    await fieldset.locator("input.structured-assessment-value").fill(String(Number(submitted.toPrecision(14))));
    answers.push({ target, expected: expectedInUnit, submitted, unit });
  }

  const selections = page.locator("#p-solution-flow .structured-assessment-selection");
  const selectionCount = await selections.count();
  assert.ok(selectionCount <= 1, "shaft assessment exposes at most one bounded governing-equation choice");
  if (selectionCount === 1) {
    const correctOption = await selections.first().locator("option").nth(1).getAttribute("value");
    assert.ok(correctOption, "governing-equation choice must expose its evidence-backed option");
    await selections.first().selectOption(correctOption);
  }
  return { answers, numericCount, selectionCount, fieldCount: await fieldsets.count() };
}

async function readAssessmentEvidence(page) {
  return page.evaluate(() => {
    const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
    const attempt = attempts.at(-1) || null;
    if (!attempt) return null;
    const question = Object.keys(localStorage).map(key => {
      try {
        const session = JSON.parse(localStorage.getItem(key) || "null");
        return session?.problem?.assessmentQuestion?.id === attempt.questionId
          ? session.problem.assessmentQuestion
          : null;
      } catch {
        return null;
      }
    }).find(Boolean);
    const problem = Object.keys(localStorage).map(key => {
      try {
        const session = JSON.parse(localStorage.getItem(key) || "null");
        return session?.problem?.assessmentQuestion?.id === attempt.questionId ? session.problem : null;
      } catch {
        return null;
      }
    }).find(Boolean);
    const assessmentFields = question?.response?.kind === "structured"
      ? question.response.fields.map(field => ({
        id: field.id,
        kind: field.response.kind,
        targetQuantityId: field.response.targetQuantityId ?? null,
        expectedValue: field.response.expectedValue ?? null,
        unit: field.response.unit ?? null
      }))
      : [];
    const debugQuantityIds = ["L", "a", "b", "F_v", "F_h", "F", "d", "E", "I", "theta_B"];
    const problemState = problem ? {
      system: {
        sys: problem.system?.sys ?? null,
        units: problem.system?._u ?? {},
        values: Object.fromEntries(debugQuantityIds.map(id => [id, problem.system?.[id] ?? null]))
      },
      metadata: Object.fromEntries(debugQuantityIds.map(id => [id, {
        unit: problem.varsDb?.[id]?.unit ?? null,
        dimension: problem.varsDb?.[id]?.dimension ?? null
      }])),
      givens: problem.givens,
      solution: problem.solution?.map(step => ({
        targetVar: step.targetVar,
        targetQuantityId: step.targetQuantityId ?? null,
        expectedVal: step.expectedVal,
        requiredUnits: step.requiredUnits ?? null
      })) ?? []
    } : null;
    return { ...attempt, assessmentFields, problemState };
  });
}

async function runCorrectProblemGradingJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-correct-answer-independent-oracle",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32019
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    const renderOutcome = await page.waitForFunction(() => {
      const title = document.querySelector("#view-problem #p-title");
      if (title?.offsetParent) return { kind: "problem" };
      const error = document.querySelector("#view-study.study-activity-error");
      if (error?.offsetParent) return { kind: "error", message: error.innerText };
      return false;
    }, null, { timeout: 15000 }).then(handle => handle.jsonValue()).catch(() => null);
    if (renderOutcome?.kind === "error") {
      throw new Error("Study problem preparation failed: " + renderOutcome.message);
    }
    if (!renderOutcome) {
      const diagnostics = await page.evaluate(() => {
        const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
        const current = session?.queue?.[session?.cursor] ?? null;
        return {
          studyClass: document.getElementById("view-study")?.className ?? null,
          problemClass: document.getElementById("view-problem")?.className ?? null,
          visiblePanels: [...document.querySelectorAll(".view")].filter(node => !node.hidden).map(node => node.id),
          session: session ? {
            status: session.status,
            cursor: session.cursor,
            queueLength: session.queue?.length ?? null,
            current,
            preparationFailures: session.preparationFailures ?? null,
            currentActivityState: session.currentActivityState ?? null
          } : null
        };
      });
      throw new Error("Study problem view did not render: " + JSON.stringify(diagnostics));
    }
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 1000 });
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 30000 });
    const setup = await fillStructuredShaftResponse(page);
    await page.locator("#p-solution-flow .structured-assessment-submit").click();
    await page.locator("#p-solution-flow .structured-assessment-summary").waitFor({ state: "visible", timeout: 30000 });
    const evidence = await readAssessmentEvidence(page);
    assert.equal(evidence?.evaluation?.status, "correct", "independent browser oracle mismatch: " + JSON.stringify({
      setup,
      contract: evidence?.assessmentFields,
      problemState: evidence?.problemState,
      submission: evidence?.submission,
      evaluation: evidence?.evaluation
    }));
    assert.equal(evidence?.evaluation?.score, 1);
    assert.equal(evidence?.evaluation?.fieldResults?.length, setup.fieldCount);
    assert.ok(evidence?.questionId);

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-summary").waitFor({ state: "visible", timeout: 30000 });
    const restored = await readAssessmentEvidence(page);
    assert.equal(restored?.evaluation?.status, "correct", "a committed correct assessment must restore after refresh");
    assert.equal(restored?.questionId, evidence.questionId);
    return { ...setup, independentlyCalculated: true, restoredCorrectState: true };
  });
}

async function runPartialProblemGradingJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-partial-credit-independent-oracle",
    viewport: { width: 390, height: 844 },
    mobile: true,
    storageSeed,
    seed: 32019
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 30000 });
    const setup = await fillStructuredShaftResponse(page, 0);
    await page.locator("#p-solution-flow .structured-assessment-submit").click();
    await page.locator("#p-solution-flow .structured-assessment-summary").waitFor({ state: "visible", timeout: 30000 });
    const evidence = await readAssessmentEvidence(page);
    assert.equal(evidence?.evaluation?.status, "partial", "partially correct structured work must receive partial credit: " + JSON.stringify({
      setup,
      contract: evidence?.assessmentFields,
      problemState: evidence?.problemState,
      submission: evidence?.submission,
      evaluation: evidence?.evaluation
    }));
    assert.ok(evidence?.evaluation?.score > 0 && evidence?.evaluation?.score < 1);
    assert.equal(evidence?.evaluation?.fieldResults?.length, setup.fieldCount);

    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-summary").waitFor({ state: "visible", timeout: 30000 });
    const restored = await readAssessmentEvidence(page);
    assert.equal(restored?.evaluation?.status, "partial", "partial structured feedback must restore after refresh");
    assert.equal(restored?.questionId, evidence.questionId);
    return { ...setup, restoredPartialState: true };
  });
}

async function runUntouchedSkipJourney() {
  return withBrowserCase({
    name: "journey-generated-problem-untouched-skip",
    viewport: { width: 320, height: 740 },
    mobile: true,
    storageSeed,
    seed: 32021
  }, async ({ page }) => {
    const assertNoHorizontalOverflow = async stage => {
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        main: document.querySelector("main")?.scrollWidth ?? 0
      }));
      assert.ok(dimensions.document <= dimensions.viewport, stage + ": document must not overflow horizontally: " + JSON.stringify(dimensions));
      assert.ok(dimensions.body <= dimensions.viewport, stage + ": body must not overflow horizontally: " + JSON.stringify(dimensions));
      assert.ok(dimensions.main <= dimensions.viewport, stage + ": main workspace must not overflow horizontally: " + JSON.stringify(dimensions));
      return dimensions;
    };
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 30000 });
    const activeViewport = await assertNoHorizontalOverflow("320px active problem");
    const values = page.locator("#p-solution-flow input.structured-assessment-value");
    const valueCount = await values.count();
    assert.ok(valueCount >= 2);
    for (let index = 0; index < valueCount; index++) {
      assert.equal(await values.nth(index).inputValue(), "", "untouched skip must not prefill a learner answer");
    }
    const selection = page.locator("#p-solution-flow .structured-assessment-selection");
    if (await selection.count()) assert.equal(await selection.first().inputValue(), "");
    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 30000 });
    const summary = (await page.locator("#view-study.study-summary").innerText()).trim();
    const summaryViewport = await assertNoHorizontalOverflow("320px session summary");
    assert.match(summary, /Study session ended after repeated skips/);
    assert.match(summary, /2 skipped/);
    assert.doesNotMatch(summary, /1 correct|1 incorrect|1 partial/i,
      "an untouched skip must not be recorded as a learner answer");
    const evidence = await readAssessmentEvidence(page);
    assert.equal(evidence, null, "skipping without submission must not create assessment evidence");
    return { untouchedStructuredFields: valueCount, summary, activeViewport, summaryViewport };
  });
}

interface SkipPageLocator {
  waitFor(options: { state?: string; timeout?: number }): Promise<void>;
  isEnabled(): Promise<boolean>;
  getAttribute(name: string): Promise<string | null>;
  innerText(): Promise<string>;
  focus(): Promise<void>;
}

interface SkipPage {
  locator(selector: string): SkipPageLocator;
  readonly keyboard: { press(key: string): Promise<void> };
  evaluate<T>(fn: () => T | Promise<T>): Promise<T>;
  waitForFunction<T>(fn: (arg: T) => boolean, arg?: T, options?: { timeout?: number }): Promise<void>;
}

interface ProblemSkipJourneyOptions {
  readonly name: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly mobile: boolean;
  readonly useShortcut: boolean;
}

async function runProblemSkipJourney({ name, viewport, mobile, useShortcut }: ProblemSkipJourneyOptions) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed: {
      ...storageSeed,
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: FLOW_SKIP_STREAK_LIMIT + 1, testTimerSeconds: 0 })
    },
    seed: 32051
  }, async ({ page }: { page: SkipPage }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    await page.locator("#p-solution-flow .structured-assessment-form").waitFor({ state: "visible", timeout: 60000 });
    const skip = page.locator("#btn-skip-problem");
    await skip.waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await skip.isEnabled(), true);
    assert.equal(await skip.getAttribute("aria-label"), "Skip this problem without credit and move to the next");
    assert.equal(await skip.getAttribute("aria-keyshortcuts"), "Alt+S");
    const hint = await page.locator("#problem-skip-hint").innerText();
    assert.match(hint, /Alt\+S/);
    assert.match(hint, /No credit/i);
    const layout = await page.evaluate(() => {
      const button = document.querySelector("#btn-skip-problem");
      const rect = button?.getBoundingClientRect();
      return {
        height: rect?.height ?? 0,
        bottom: rect?.bottom ?? 0,
        viewportHeight: window.innerHeight,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        visible: Boolean(button && rect && rect.width > 0 && rect.height > 0)
      };
    });
    assert.equal(layout.visible, true, "skip control must be visible on the problem screen");
    assert.equal(layout.overflow, false, "skip control must not cause horizontal overflow");
    assert.ok(layout.height >= 44, "skip touch target must be at least 44px high");
    if (viewport.width <= 390) {
      assert.ok(layout.bottom <= layout.viewportHeight + 1 && layout.bottom >= layout.viewportHeight - 100,
        "skip control must sit in one-hand reach at the bottom of the narrow phone viewport");
    }
    const before = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      const mastery = Object.fromEntries(Object.keys(localStorage).filter(key => key.startsWith("me_")).sort()
        .map(key => [key, localStorage.getItem(key)]));
      return {
        activityId: session.queue[session.cursor].activityId,
        nextActivityId: session.queue[session.cursor + 1]?.activityId ?? null,
        cursor: session.cursor,
        mastery
      };
    });
    if (useShortcut) {
      await page.keyboard.press("Alt+s");
    } else {
      await skip.focus();
      assert.equal(await page.evaluate(() => document.activeElement?.id), "btn-skip-problem");
      await page.keyboard.press("Enter");
    }
    await page.waitForFunction((previousId: string) => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return Boolean(session && session.cursor === 1 && session.outcomes?.length === 1 &&
        session.queue[session.cursor]?.activityId !== previousId);
    }, before.activityId, { timeout: 60000 });
    await page.waitForFunction((expectedId: string | null) => {
      const next = document.getElementById("btn-generate-next");
      return next !== null && next.dataset.studyActivityId === expectedId &&
        !document.getElementById("view-problem")?.hasAttribute("hidden");
    }, before.nextActivityId, { timeout: 60000 });
    const after = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      const outcome = session.outcomes[0];
      const notice = document.getElementById("study-skip-status");
      const mastery = Object.fromEntries(Object.keys(localStorage).filter(key => key.startsWith("me_")).sort()
        .map(key => [key, localStorage.getItem(key)]));
      return {
        cursor: session.cursor,
        nextActivityId: session.queue[session.cursor].activityId,
        outcome: {
          status: outcome.status,
          skipEvent: outcome.skipEvent,
          hasSuccess: "success" in outcome,
          hasCorrect: "correct" in outcome,
          hasStreak: "streak" in outcome
        },
        noticeText: notice?.textContent ?? "",
        noticeVisible: Boolean(notice && !notice.hidden),
        mastery
      };
    });
    assert.equal(after.cursor, 1);
    assert.notEqual(after.nextActivityId, before.activityId,
      "skip must move to another problem, not repeat the same item immediately");
    assert.equal(after.outcome.status, "skipped");
    assert.equal(after.outcome.skipEvent.kind, "skip");
    assert.equal(after.outcome.skipEvent.activityId, before.activityId);
    assert.equal(after.outcome.skipEvent.activityType, "problem");
    assert.equal(after.outcome.skipEvent.nextActivityId, after.nextActivityId);
    assert.equal(after.outcome.skipEvent.credit, "none");
    assert.equal(after.outcome.hasSuccess, false, "skip must not record a success count");
    assert.equal(after.outcome.hasCorrect, false, "skip must not record a correct result");
    assert.equal(after.outcome.hasStreak, false, "skip must not record a streak gain");
    assert.deepEqual(after.mastery, before.mastery, "skip must not change persisted mastery state");
    assert.equal(after.noticeVisible, true);
    assert.equal(after.noticeText, "Skipped. No credit was given. Next problem is ready.");
    assert.doesNotMatch(after.noticeText, /penalty|punish|fail|lazy|shame/i);
    if (useShortcut) {
      const additionalSkips = FLOW_SKIP_STREAK_LIMIT - 1;
      for (let index = 0; index < additionalSkips; index++) {
        const skipNumber = index + 2;
        await page.keyboard.press("Alt+s");
        const isLastSkip = skipNumber === FLOW_SKIP_STREAK_LIMIT;
        if (!isLastSkip) {
          await page.waitForFunction((expectedCursor: number) => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return Boolean(session && session.cursor === expectedCursor && session.outcomes?.length === expectedCursor);
          }, skipNumber, { timeout: 60000 });
          await page.waitForFunction(() => {
            const next = document.getElementById("btn-generate-next");
            return Boolean(next?.dataset.studyActivityId);
          }, null, { timeout: 60000 });
        }
      }
      await page.locator("#view-study.study-summary h1").waitFor({ state: "visible", timeout: 60000 });
      const summary = await page.evaluate(() => {
        const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
        const root = document.getElementById("view-study");
        return {
          status: session?.status,
          endReason: session?.endReason,
          outcomes: session?.outcomes?.length,
          text: root?.innerText ?? "",
          buttons: [...(root?.querySelectorAll("button") ?? [])].map(button => button.textContent?.trim() ?? ""),
          skipEventCount: session?.outcomes?.filter((outcome: { skipEvent?: { kind?: string } }) => outcome.skipEvent?.kind === "skip").length ?? 0,
          hasRepeat: (session?.outcomes ?? []).some((outcome: { activityId?: string; skipEvent?: { nextActivityId?: string | null } }) =>
            outcome.skipEvent?.nextActivityId && outcome.skipEvent.nextActivityId === outcome.activityId)
        };
      });
      assert.equal(summary.status, "ended");
      assert.equal(summary.endReason, "skip-limit");
      assert.equal(summary.outcomes, FLOW_SKIP_STREAK_LIMIT);
      assert.equal(summary.skipEventCount, FLOW_SKIP_STREAK_LIMIT);
      assert.equal(summary.hasRepeat, false, "repeated skips must not loop on the same item");
      assert.match(summary.text, /Study session ended after repeated skips/);
      assert.match(summary.text, /no mastery credit/i);
      assert.doesNotMatch(summary.text, /penalty|punish|lazy|shame/i);
      assert.ok(summary.buttons.includes("Change topic scope"));
      assert.ok(summary.buttons.includes("Back to study activities"));
    }
    return {
      before: { activityId: before.activityId, cursor: before.cursor },
      after: { cursor: after.cursor, nextActivityId: after.nextActivityId, noticeText: after.noticeText },
      layout
    };
  });
}

async function runRatioPercentagePartialFeedbackJourney(theme) {
  return withBrowserCase({
    name: "journey-ratio-percentage-partial-warning-" + theme,
    viewport: { width: 1365, height: 900 },
    storageSeed: { ...storageSeed, "bsme.themeMode": theme },
    seed: theme === "dark" ? 65002 : 65001
  }, async ({ page }) => {
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const setup = await page.evaluate(async () => {
      const [{ loadAllTopics }, { generateProblem }, { renderProblemView }] = await Promise.all([
        import("@topics/index.js"),
        import("@core/problem/problem_gen.js"),
        import("@ui/problem/problem_view.js")
      ]);
      const topics = await loadAllTopics();
      let selected = null;
      for (const topic of topics) {
        const percentVars = Object.entries(topic.varsDb || {})
          .filter(([, meta]) => meta?.unit === "%")
          .map(([key]) => key);
        if (percentVars.length === 0) continue;
        for (let attempt = 0; attempt < 12; attempt++) {
          let problem;
          try {
            problem = generateProblem(topic, () => 0, {
              mode: "SI",
              generationProfile: { disableFading: true }
            });
          } catch {
            continue;
          }
          const activeSteps = problem.solution.filter(step => !step.isFaded);
          const activeIndex = activeSteps.findIndex(step => percentVars.includes(step.targetVar));
          if (activeIndex < 0) continue;
          const step = activeSteps[activeIndex];
          step.expectedVal = 65;
          step.isAnswered = false;
          step.isRevealed = false;
          delete step.draftValue;
          delete step.draftStatus;
          delete step.draftFeedback;
          problem.system[step.targetVar] = 65;
          problem.system._u ||= {};
          problem.system._u[step.targetVar] = "%";
          selected = { topic, problem, activeIndex, targetVar: step.targetVar };
          break;
        }
        if (selected) break;
      }
      if (!selected) {
        throw new Error("No generated problem exposed a percentage target within the deterministic search budget.");
      }
      const { topic, problem, activeIndex, targetVar } = selected;
      renderProblemView(
        problem,
        topic.solverRelations || topic.equations || [],
        topic.id,
        topic.equations || []
      );
      return { topicId: topic.id, targetVar, activeIndex, expected: 65, unit: problem.system._u[targetVar] };
    });

    const answer = page.locator("#step-item-" + setup.activeIndex + " .step-ans-input");
    await answer.waitFor({ state: "visible", timeout: 30000 });
    assert.equal(await answer.getAttribute("data-required-unit"), "%",
      "the generated percentage target must expose its required answer frame");
    await answer.fill("0.65");
    await answer.press("Enter");
    await page.waitForFunction(index =>
      document.querySelector("#step-item-" + index + " .step-ans-input")?.classList.contains("state-partial"),
    setup.activeIndex, { timeout: 30000 });

    const feedback = page.locator("#step-item-" + setup.activeIndex + " .answer-feedback-partial");
    await feedback.waitFor({ state: "visible", timeout: 30000 });
    const state = await answer.evaluate(input => {
      const id = input.getAttribute("aria-describedby");
      const node = id ? document.getElementById(id) : null;
      if (!node) return null;
      const style = getComputedStyle(node);
      const probe = document.createElement("span");
      probe.style.borderLeft = "3px solid var(--warning)";
      document.body.appendChild(probe);
      const warningColor = getComputedStyle(probe).borderLeftColor;
      probe.remove();
      return {
        inputClasses: [...input.classList],
        describedBy: id,
        feedbackText: node.textContent.trim(),
        role: node.getAttribute("role"),
        live: node.getAttribute("aria-live"),
        visible: style.display !== "none" && style.visibility !== "hidden"
          && node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0,
        borderLeftColor: style.borderLeftColor,
        warningColor,
        backgroundColor: style.backgroundColor,
        theme: document.documentElement.dataset.theme
      };
    });
    assert.ok(state, "the ratio/percentage feedback must be associated with the answer input");
    assert.ok(state.inputClasses.includes("state-partial"), "0.65 for 65% must render partial state");
    assert.ok(!state.inputClasses.includes("state-wrong"), "ratio/percentage equivalence must not render danger state");
    assert.ok(!state.inputClasses.includes("state-correct"), "ratio/percentage equivalence must not render full-success state");
    assert.match(state.feedbackText, /correct after unit conversion/i);
    assert.match(state.feedbackText, /Partial credit:/);
    assert.equal(state.role, "status");
    assert.equal(state.live, "polite");
    assert.equal(state.visible, true);
    assert.equal(state.borderLeftColor, state.warningColor,
      "partial feedback must use the rendered warning color in the active theme");
    assert.notEqual(state.backgroundColor, "rgba(0, 0, 0, 0)",
      "partial feedback must have a visible rendered background");
    assert.equal(state.theme, theme);
    return { ...setup, ...state };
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
    const rejectedChoiceLabel = (await choices.nth(knownOutputIndex).innerText()).trim();
    const otherChoiceLabels = await choices.evaluateAll((nodes, rejected) =>
      nodes.map(node => node.innerText.trim()).filter(label => label && label !== rejected),
    rejectedChoiceLabel);
    for (const label of otherChoiceLabels) {
      assert.equal(rejectedFeedback.toLocaleLowerCase().includes(label.toLocaleLowerCase()), false,
        "rejection feedback must not disclose an uncommitted alternative equation/output");
    }

    let acceptedIndex = -1;
    for (let index = 0; index < choiceCount; index++) {
      if (index === knownOutputIndex || await choices.nth(index).isDisabled()) continue;
      await choices.nth(index).focus();
      await choices.nth(index).press("Enter");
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
  const mcqStorageSeed = {
    ...storageSeed,
    "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 5, testTimerSeconds: 0 })
  };
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed: mcqStorageSeed,
    seed
  }, async ({ page }) => {
    await chooseActivity(page, "mcq");
    const options = page.locator("#mcq-stage .mcq-option-btn");
    await options.first().waitFor({ state: "visible", timeout: 60000 });
    const question = (await page.locator("#mcq-stage .mcq-question-text").innerText()).trim();
    assert.ok(question.length > 0, "the MCQ prompt must be visible");
    await options.first().focus();
    await options.first().press("Enter");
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
    await page.locator("#mcq-stage .mcq-nav-row button").last().click();
    await page.locator("#mcq-stage button").filter({ hasText: "Continue Study" })
      .waitFor({ state: "visible", timeout: 30000 });
    await page.locator("#mcq-stage button").filter({ hasText: "Continue Study" }).click();
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return session?.cursor === 1 && session?.status === "active";
    }, null, { timeout: 30000 });
    await page.locator("#mcq-stage .mcq-option-btn").first()
      .waitFor({ state: "visible", timeout: 30000 });
    const progress = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return { cursor: session?.cursor, quota: session?.plan?.questionQuota };
    });
    assert.deepEqual(progress, { cursor: 1, quota: 5 });
    return { question, selectedAnswer: selectedAfter, progress, viewport };
  });
}


async function runGeneratedMcqJourney() {
  return withBrowserCase({
    name: "journey-generated-unified-assessment-mcq",
    viewport: { width: 1365, height: 900 },
    storageSeed: {
      ...storageSeed,
      "bsme.selectedTopicIds": JSON.stringify(["powerplant_design_closed_feedwater_heater"]),
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 2, testTimerSeconds: 0 })
    },
    seed: 32018
  }, async ({ page }) => {
    await waitForApp(page);
    await page.locator('[data-sidebar-nav="mcq"]').click();
    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    const generate = page.locator("#btn-generate-assessment-mcqs");
    await generate.waitFor({ state: "visible", timeout: 30000 });
    await generate.click();
    await page.waitForFunction(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "null");
      return Array.isArray(sets) && sets.some(set => Array.isArray(set.questions) && set.questions.length > 0);
    }, null, { timeout: 60000 });
    const generated = await page.evaluate(() => {
      const sets = JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "[]");
      const questions = sets.flatMap(set => set.questions || []);
      return {
        count: questions.length,
        scenarioIds: questions.filter(question => question.assessment?.kind === "scenario-mcq")
          .map(question => question.id),
        kinds: [...new Set(questions.map(question => question.assessment?.kind).filter(Boolean))]
      };
    });
    assert.ok(generated.count > 0, "the unified assessment engine must populate the generated MCQ session");
    assert.ok(generated.scenarioIds.length > 0, "scenario-based MCQs must be projected into the learner-facing MCQ mode");

    const options = page.locator("#mcq-stage .mcq-option-btn");
    await options.first().waitFor({ state: "visible", timeout: 30000 });
    const prompt = (await page.locator("#mcq-stage .mcq-question-text").innerText()).trim();
    await options.first().click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
        .some(button => button.classList.contains("correct") || button.classList.contains("wrong"))
    );
    const selectedLocator = async () => {
      const wrong = page.locator("#mcq-stage .mcq-option-btn.wrong").first();
      const correct = page.locator("#mcq-stage .mcq-option-btn.correct").first();
      const selected = await wrong.count() ? wrong : correct;
      return (await selected.locator(".mcq-option-key").innerText()).trim();
    };
    const selected = await selectedLocator();
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.locator("#view-mcq").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForFunction(() => {
      const feedback = document.querySelector("#mcq-stage .mcq-option-btn.correct, #mcq-stage .mcq-option-btn.wrong");
      const notice = document.querySelector("#view-mcq .mcq-generated-notice");
      return Boolean(feedback || notice);
    }, { timeout: 30000 });
    const restoreDiagnostic = await page.evaluate(() => ({
      notice: document.querySelector("#view-mcq .mcq-generated-notice")?.textContent ?? null,
      snapshot: localStorage.getItem("bsme.generatedMcqSnapshot.v1"),
      generatedSetCount: (() => {
        try { return JSON.parse(localStorage.getItem("bsme.generatedMcqSets.v1") || "[]").length; }
        catch { return -1; }
      })()
    }));
    assert.equal(restoreDiagnostic.notice, null,
      `generated MCQ restore must not fall back to launcher: ${JSON.stringify(restoreDiagnostic)}`);
    const restored = await selectedLocator();
    assert.equal(restored, selected, "generated MCQ feedback and selected response must survive reload");
    return { prompt, generatedCount: generated.count, scenarioCount: generated.scenarioIds.length, kinds: generated.kinds, restored };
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
    const evidenceHelp = drawer.locator(".topic-mastery-help");
    await evidenceHelp.locator("summary").click();
    const evidenceExplanation = await evidenceHelp.locator(".topic-mastery-help-content").innerText();
    assert.match(evidenceExplanation, /Mastery estimate: based on retained assessment evidence/);
    assert.match(evidenceExplanation, /Presented: on MCQ banks, this counts question exposure only/);
    assert.match(evidenceExplanation, /Not assessed: no qualifying evidence is available/);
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
    const exposure = (await bank.locator(".topic-mastery-percentage").innerText()).trim();
    assert.equal(exposure, "Presented: 1/32",
      "the MCQ bank must expose its presentation count without treating it as an attempt denominator");
    const exposureLabel = await bank.locator(".topic-mastery-percentage").getAttribute("aria-label");
    assert.match(exposureLabel || "", /Presented count is exposure only/);
    assert.equal(await bank.locator(".topic-mastery-bar").count(), 0,
      "presentation alone must not render an MCQ mastery bar");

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
    assert.equal((await reopened.locator(".topic-mastery-percentage").innerText()).trim(), exposure,
      "the MCQ bank's exposure-only projection must restore after refresh");
    assert.match(await reopened.locator(".topic-mastery-percentage").getAttribute("aria-label") || "",
      /Presented count is exposure only/);
    assert.equal(await reopened.locator(".topic-mastery-bar").count(), 0,
      "reloaded exposure must not create a mastery bar");
    const finalTopics = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]")
    );
    assert.deepEqual(finalTopics, [topicId],
      "MCQ persistence must remain isolated from formula-topic selection");
    return { bankId, exposure, selectedAfterReload: true, topicSelectionIsolated: true };
  });
}


async function runMcqStoredContentSecurityJourney() {
  return withBrowserCase({
    name: "journey-mcq-stored-content-security",
    viewport: { width: 1365, height: 900 },
    storageSeed: {},
    seed: 32091
  }, async ({ page }) => {
    await waitForApp(page);
    let externalRequests = 0;
    await page.route("https://example.invalid/**", async route => {
      externalRequests++;
      await route.abort();
    });
    const result = await page.evaluate(async () => {
      const { renderMcqSafeContent } = await import("@ui/mcq/mcq_safe_content.js");
      const target = document.createElement("div");
      const payload = [
        '<p onclick="window.__mcqInjected = true">Safe <strong>formatting</strong> and \\(1+1\\).</p>',
        '<img src="https://example.invalid/track" onerror="window.__mcqInjected = true">',
        '<svg onload="window.__mcqInjected = true"><script>window.__mcqInjected = true</script></svg>',
        '<iframe src="https://example.invalid/frame"></iframe>',
        '<a href="javascript:window.__mcqInjected = true">link text</a>',
        '<span style="position:fixed;inset:0" class="answer-leak">visible text</span>',
        '<script>window.__mcqInjected = true</script>'
      ].join("");
      renderMcqSafeContent(target, payload);
      document.body.appendChild(target);
      return {
        html: target.innerHTML,
        text: target.textContent,
        injected: Boolean(window.__mcqInjected),
        activeElements: target.querySelectorAll("script,style,iframe,svg,img,object,embed,form,input,button").length,
        attributes: [...target.querySelectorAll("*")].flatMap(element => [...element.attributes].map(attribute => attribute.name))
      };
    });
    const persisted = await page.evaluate(async () => {
      const { loadCustomSet } = await import("@mcq/custom_store.js");
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("bsme_mcq_custom_v1", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("sets", { keyPath: "id" });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("sets", "readwrite");
        transaction.objectStore("sets").put({
          id: "remote-image-bank",
          title: "Remote image bank",
          baseUrl: "https://example.invalid/assets/",
          questions: [{
            id: "q1",
            q: "Safe question",
            options: ["A", "B"],
            answer: "A",
            image: "https://example.invalid/track"
          }]
        });
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
      const loaded = await loadCustomSet("remote-image-bank");
      return { image: loaded?.questions[0]?.image ?? null, baseUrl: loaded?.baseUrl ?? null };
    });
    assert.deepEqual(persisted, { image: null, baseUrl: null },
      "legacy custom-bank URLs must not introduce cross-origin image requests");
    assert.equal(result.injected, false, "stored MCQ content must not execute script or event handlers");
    await page.waitForTimeout(100);
    assert.equal(externalRequests, 0, "inert parsing must not request external resources from stored markup");
    assert.equal(result.activeElements, 0, "active and externally loading elements must be dropped");
    assert.ok(!result.attributes.some(name => name.startsWith("on") || name === "style" || name === "class" || name === "href" || name === "src"),
      "untrusted attributes and URL-bearing attributes must not survive reconstruction");
    assert.ok(result.text.includes("Safe formatting and \\(1+1\\)."), "safe formatting and TeX text must remain visible");
    assert.match(result.text, /link text/, "unknown passive elements should preserve their text");
    return { activeElements: result.activeElements, attributes: result.attributes, texPreserved: true };
  });
}

interface ReviewLaterJourneyOptions {
  readonly name: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly seeded?: boolean;
}

async function runReviewLaterJourney({ name, viewport, seeded = false }: ReviewLaterJourneyOptions) {
  const masteryIds = [
    "eq_base_shaft_solid_i",
    "eq_base_shaft_solid_z",
    "eq_base_flexure_z",
    "eq_shaft_rdef_span",
    "eq_shaft_rdef_force_res",
    "eq_shaft_rdef_dv"
  ];
  const storageSeedForCase = seeded
    ? {
        "bsme.selectedTopicIds": JSON.stringify([topicId]),
        "bsme.selectedMcqIds": "[]",
        "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
        "bsme.studyLaunchMode.v1": "study",
        "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
      }
    : storageSeed;
  return withBrowserCase({
    name,
    viewport,
    storageSeed: storageSeedForCase,
    seed: seeded ? 32091 : 32090
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    if (seeded) {
      await page.evaluate(async (ids: string[]) => {
        const { recordAttempt } = await import(new URL("/src/mastery/engine.js", location.origin).href);
        for (const id of ids) recordAttempt(id, false);
      }, masteryIds);
    }
    await clickSecondarySurface(page, "Review later");
    await page.locator(".review-later").waitFor({ state: "visible", timeout: 15000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflow, false, "Review later must not overflow horizontally");
    const reviewPrimaryButton = seeded ? ".review-later-start" : ".review-later-empty-action";
    await page.locator(".review-later-title").waitFor({ state: "visible", timeout: 10000 });
    assert.equal((await page.locator(".review-later-title").innerText()).trim(), "Review later");
    assert.ok((await page.locator(".review-later-description").innerText()).trim().length > 0,
      "Review later must show its description");
    await page.locator(".review-later-list").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(reviewPrimaryButton).waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".review-later-back").waitFor({ state: "visible", timeout: 10000 });
    const reviewTokenChecks: Material3TokenCheck[] = [
      { selector: "#view-study", property: "background-color", token: "--md-sys-color-surface" },
      { selector: ".review-later-title", property: "color", token: "--md-sys-color-on-surface" },
      { selector: ".review-later-description", property: "color", token: "--md-sys-color-on-surface-variant" },
      { selector: reviewPrimaryButton, property: "background-color", token: "--md-sys-color-primary" },
      { selector: reviewPrimaryButton, property: "color", token: "--md-sys-color-on-primary" }
    ];
    if (seeded) {
      reviewTokenChecks.push({ selector: ".review-later-item", property: "background-color", token: "--md-sys-color-surface-container" });
    }
    const reviewMaterial3 = await verifyMaterial3Screen(page, {
      label: "Review later",
      root: "#view-study",
      primaryText: ".review-later-title",
      primaryButton: reviewPrimaryButton,
      focusContainer: "#view-study",
      tokenChecks: reviewTokenChecks,
      reducedMotionSelectors: ["#view-study", reviewPrimaryButton, ".review-later-back"]
    });
    if (!seeded) {
      const text = (await page.locator(".review-later").innerText()).trim();
      assert.match(text, /No items are due for review\./);
      const back = page.locator(".review-later-back");
      await back.waitFor({ state: "visible", timeout: 10000 });
      await back.click();
      await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
      return { text, material3: reviewMaterial3 };
    }

    // Seeded case: list is non-empty, shows topic/label/reason/timing, capped.
    const items = page.locator(".review-later-item");
    const count = await items.count();
    assert.ok(count > 0, "seeded mastery must produce due review items");
    assert.ok(count <= 3, "review list must respect FLOW_REVIEW_LIMIT");
    for (let i = 0; i < count; i++) {
      const item = items.nth(i);
      const topic = (await item.locator(".review-later-item-topic").innerText()).trim();
      const label = (await item.locator(".review-later-item-label").innerText()).trim();
      const reason = (await item.locator(".review-later-item-reason").innerText()).trim();
      const timing = (await item.locator(".review-later-item-timing").innerText()).trim();
      assert.ok(topic.length > 0, "each due item must show its topic");
      assert.ok(label.length > 0, "each due item must show its label");
      assert.match(reason, /Mastery is below the 80% mastery criterion|due for review after/, "each due item must show a plain reason");
      assert.ok(timing.length > 0, "each due item must show due timing");
    }

    // Order matches buildSpacedReviewQueue.
    const expectedLabels = await page.evaluate(async () => {
      const { TOPIC_EQUATION_MANIFEST } = await import(new URL("/src/topics/index.js", location.origin).href);
      const { getMasteryDetails } = await import(new URL("/src/mastery/engine.js", location.origin).href);
      const { buildSpacedReviewQueue } = await import(new URL("/src/core/study/flow_state.js", location.origin).href);
      const topicEntry = TOPIC_EQUATION_MANIFEST.find((entry: { id: string }) => entry.id === "shafting_rigidity_deflection");
      const reviewItems: any[] = [];
      for (const equation of topicEntry?.equations ?? []) {
        if (equation.mastery === false) continue;
        const key = typeof equation.masteryId === "string" && equation.masteryId ? equation.masteryId : equation.id;
        const details = getMasteryDetails(key);
        if (!details.hasAttempts) continue;
        const lastReviewedAt = details.lastReviewedAt;
        reviewItems.push({
          id: `shafting_rigidity_deflection:${key}`,
          title: typeof equation.name === "string" && equation.name ? equation.name : key,
          topicId: "shafting_rigidity_deflection",
          mastery: details.selectionMastery,
          hasAttempts: details.hasAttempts,
          daysSinceLastReview: typeof lastReviewedAt === "number"
            ? Math.max(0, Math.floor((Date.now() - lastReviewedAt) / 86400000))
            : undefined,
          reviewStage: details.reviewStage
        });
      }
      const queue = buildSpacedReviewQueue(reviewItems, 3);
      return queue.items.map((item: { title: string }) => item.title);
    });
    const actualLabels: string[] = [];
    for (let i = 0; i < count; i++) {
      actualLabels.push((await items.nth(i).locator(".review-later-item-label").innerText()).trim());
    }
    assert.deepEqual(actualLabels, expectedLabels.slice(0, count), "review order must match buildSpacedReviewQueue");

    // Start review session.
    const start = page.getByRole("button", { name: "Start review session", exact: true });
    await start.click();
    await page.waitForFunction(() =>
      (document.querySelector("#p-title")?.textContent ?? "").trim().length > 0,
      null,
      { timeout: 60000 }
    );

    const back = page.getByRole("button", { name: "Back to study activities", exact: true });
    // Back may not exist after start; ignore.
    return { count, actualLabels, material3: reviewMaterial3 };
  });
}

interface MasteryJourneyOptions {
  readonly name: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly seeded?: boolean;
}

async function runMasteryJourney({ name, viewport, seeded = false }: MasteryJourneyOptions) {
  const masteryIds = [
    "eq_base_shaft_solid_i",
    "eq_base_shaft_solid_z",
    "eq_base_flexure_z",
    "eq_shaft_rdef_span",
    "eq_shaft_rdef_force_res",
    "eq_shaft_rdef_dv"
  ];
  const storageSeedForCase = seeded
    ? {
        "bsme.selectedTopicIds": JSON.stringify([topicId]),
        "bsme.selectedMcqIds": "[]",
        "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
        "bsme.studyLaunchMode.v1": "study",
        "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
      }
    : storageSeed;
  return withBrowserCase({
    name,
    viewport,
    storageSeed: storageSeedForCase,
    seed: seeded ? 32093 : 32092
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    if (seeded) {
      await page.evaluate(async (ids: string[]) => {
        const { recordAttempt } = await import(new URL("/src/mastery/engine.js", location.origin).href);
        for (const id of ids) recordAttempt(id, false);
      }, masteryIds);
    }
    await clickSecondarySurface(page, "Mastery");
    await page.locator(".mastery-view").waitFor({ state: "visible", timeout: 15000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflow, false, "Mastery must not overflow horizontally");
    await page.locator(".mastery-title").waitFor({ state: "visible", timeout: 10000 });
    assert.equal((await page.locator(".mastery-title").innerText()).trim(), "Mastery");
    await page.locator("#mastery-meaning").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".mastery-state-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".mastery-weak-spots-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".mastery-next-action-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#mastery-next-action").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#mastery-back").waitFor({ state: "visible", timeout: 10000 });
    const masteryMaterial3 = await verifyMaterial3Screen(page, {
      label: "Mastery",
      root: "#view-study",
      primaryText: ".mastery-title",
      primaryButton: "#mastery-next-action",
      focusContainer: "#view-study",
      tokenChecks: [
        { selector: "#view-study", property: "background-color", token: "--md-sys-color-surface" },
        { selector: ".mastery-title", property: "color", token: "--md-sys-color-on-surface" },
        { selector: "#mastery-meaning", property: "color", token: "--md-sys-color-on-surface-variant" },
        { selector: "#mastery-next-action", property: "background-color", token: "--md-sys-color-primary" },
        { selector: "#mastery-next-action", property: "color", token: "--md-sys-color-on-primary" }
      ],
      reducedMotionSelectors: ["#view-study", "#mastery-next-action", "#mastery-back"]
    });
    const criterionPercent = Math.round(FLOW_MASTERY_CRITERION * 100);
    const text = (await page.locator(".mastery-view").innerText()).trim();
    assert.match(text, new RegExp(`${criterionPercent}%`), "mastery meaning line must use the real criterion");
    if (!seeded) {
      assert.match(text, /0\/1 topics assessed/);
      assert.match(text, /No weak spots identified\./);
      const back = page.locator("#mastery-back");
      await back.waitFor({ state: "visible", timeout: 10000 });
      await back.click();
      await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
      return { empty: true, material3: masteryMaterial3 };
    }
    const weakCount = await page.locator(".mastery-weak-spot").count();
    assert.ok(weakCount > 0, "seeded mastery must produce weak spots");
    assert.ok(weakCount <= FLOW_REVIEW_LIMIT, "weak spots must respect the cap");
    const next = page.locator("#mastery-next-action");
    await next.waitFor({ state: "visible", timeout: 10000 });
    const back = page.locator("#mastery-back");
    await back.waitFor({ state: "visible", timeout: 10000 });
    return { weakCount, criterionPercent, material3: masteryMaterial3 };
  });
}

async function runAtlasJourney({ name, viewport, seeded = false }: { name: string; viewport: { width: number; height: number }; seeded?: boolean }) {
  const storageSeedForCase = seeded
    ? {
        "bsme.selectedTopicIds": JSON.stringify([topicId]),
        "bsme.selectedMcqIds": "[]",
        "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
        "bsme.studyLaunchMode.v1": "study",
        "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
      }
    : storageSeed;
  const masteryIds = [
    "eq_base_shaft_solid_i",
    "eq_base_shaft_solid_z",
    "eq_base_flexure_z",
    "eq_shaft_rdef_span",
    "eq_shaft_rdef_force_res",
    "eq_shaft_rdef_dv"
  ];
  return withBrowserCase({
    name,
    viewport,
    storageSeed: storageSeedForCase,
    seed: seeded ? 32095 : 32094
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    if (seeded) {
      await page.evaluate(async (ids: string[]) => {
        const { recordAttempt } = await import(new URL("/src/mastery/engine.js", location.origin).href);
        for (const id of ids) recordAttempt(id, false);
      }, masteryIds);
    }
    await clickSecondarySurface(page, "Atlas");
    await page.locator(".atlas-view").waitFor({ state: "visible", timeout: 15000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflow, false, "Atlas must not overflow horizontally");
    await page.locator(".atlas-title").waitFor({ state: "visible", timeout: 10000 });
    assert.equal((await page.locator(".atlas-title").innerText()).trim(), "Atlas");
    await page.locator(".atlas-description").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#atlas-summary").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".atlas-current-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".atlas-outline-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".atlas-next-action-section").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#atlas-next-action").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".atlas-view .primer-breadcrumbs a").waitFor({ state: "visible", timeout: 10000 });
    const atlasMaterial3 = await verifyMaterial3Screen(page, {
      label: "Atlas",
      root: "#view-study",
      primaryText: ".atlas-title",
      primaryButton: "#atlas-next-action",
      focusContainer: "#view-study",
      tokenChecks: [
        { selector: "#view-study", property: "background-color", token: "--md-sys-color-surface" },
        { selector: ".atlas-title", property: "color", token: "--md-sys-color-on-surface" },
        { selector: "#atlas-summary", property: "color", token: "--md-sys-color-on-surface-variant" },
        { selector: "#atlas-next-action", property: "background-color", token: "--md-sys-color-primary" },
        { selector: "#atlas-next-action", property: "color", token: "--md-sys-color-on-primary" }
      ],
      reducedMotionSelectors: ["#view-study", "#atlas-next-action", ".atlas-view .primer-breadcrumbs a"]
    });
    const text = (await page.locator(".atlas-view").innerText()).trim();
    assert.match(text, /Atlas/);
    assert.match(text, /Where you are now/);
    if (!seeded) {
      const back = page.locator(".atlas-view .primer-breadcrumbs a");
      await back.waitFor({ state: "visible", timeout: 10000 });
      await back.click();
      await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
      return { empty: true, material3: atlasMaterial3 };
    }
    const next = page.locator("#atlas-next-action");
    await next.waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".atlas-view .primer-breadcrumbs a").waitFor({ state: "visible", timeout: 10000 });
    return { seeded: true, material3: atlasMaterial3 };
  });
}

async function runSecondarySurfacesJourney() {
  return withBrowserCase({
    name: "journey-secondary-surfaces-single-place",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32099
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    await clickSecondarySurface(page, "Review later");
    await page.locator(".review-later").waitFor({ state: "visible", timeout: 15000 });

    await clickSecondarySurface(page, "Mastery");
    await page.locator(".mastery-view").waitFor({ state: "visible", timeout: 15000 });

    await clickSecondarySurface(page, "Atlas");
    await page.locator(".atlas-view").waitFor({ state: "visible", timeout: 15000 });

    await clickSecondarySurface(page, "Change topic scope", { close: false });
    await page.waitForFunction(() => document.getElementById("btn-hamburger")?.getAttribute("aria-expanded") === "true", null, { timeout: 10000 });
    return { walked: ["Review later", "Mastery", "Atlas", "Change topic scope"] };
  });
}

async function runPhoneKeyboardA11yJourney() {
  return withBrowserCase({
    name: "journey-phone-keyboard-a11y-first-view-start-wrong-skip-back",
    viewport: { width: 320, height: 740 },
    mobile: true,
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify([topicId]),
      "bsme.selectedMcqIds": JSON.stringify([]),
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.studyLaunchMode.v1": "study",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 2, testTimerSeconds: 0 })
    },
    seed: 32099
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    // First view: no horizontal overflow on phone.
    const firstOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(firstOverflow, false, "first view must not overflow horizontally on phone");

    // Start the session using keyboard only.
    const start = page.getByRole("button", { name: "Start Review session", exact: true });
    await start.waitFor({ state: "visible", timeout: 15000 });
    await start.focus();
    await page.keyboard.press("Enter");
    await page.waitForSelector("#view-problem #p-title", { timeout: 60000 });
    await page.waitForTimeout(2000);

    // Wrong answer using keyboard: type a wrong value, submit with Enter.
    const valueInput = page.locator(".structured-assessment-value").first();
    await valueInput.waitFor({ state: "visible", timeout: 15000 });
    await valueInput.focus();
    await valueInput.fill("999999");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".wrong-answer-feedback", { timeout: 15000 });
    const feedbackFocused = await page.evaluate(() => document.activeElement?.classList?.contains("wrong-answer-feedback"));
    assert.equal(feedbackFocused, true, "wrong-answer feedback must receive focus after a wrong submission");

    // Skip via keyboard shortcut Alt+S.
    await page.keyboard.press("Alt+s");
    await page.waitForTimeout(1500);
    const skipStatus = await page.locator("#study-skip-status").innerText().catch(() => "");
    // Back to Study: end session via keyboard, then Back to study activities.
    const endSession = page.getByRole("button", { name: "End session", exact: true });
    if (await endSession.count()) {
      await endSession.focus();
      await page.keyboard.press("Enter");
    }
    await page.waitForSelector("#view-study.study-summary", { timeout: 30000 }).catch(() => null);
    const back = page.getByRole("button", { name: "Back to study activities", exact: true });
    await back.waitFor({ state: "visible", timeout: 30000 });
    await back.focus();
    await page.keyboard.press("Enter");
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 30000 });
    return { firstOverflow, feedbackFocused, skipStatus: skipStatus.trim() };
  });
}

interface Material3TokenCheck {
  readonly selector: string;
  readonly property: "color" | "background-color" | "fill";
  readonly token: string;
}

interface Material3ScreenEvidence {
  readonly label: string;
  readonly root: string;
  readonly primaryText: string;
  readonly primaryButton: string;
  readonly focusContainer: string;
  readonly tokenChecks: readonly Material3TokenCheck[];
  readonly reducedMotionSelectors: readonly string[];
}

type ContrastMeasurement =
  | { readonly ok: true; readonly ratio: number; readonly foreground: string; readonly background: string }
  | { readonly ok: false; readonly reason: string };

function maxCssDurationMs(value: string): number {
  return Math.max(0, ...value.split(",").map(part => {
    const text = part.trim();
    if (text.endsWith("ms")) return Number.parseFloat(text);
    if (text.endsWith("s")) return Number.parseFloat(text) * 1000;
    return 0;
  }));
}

async function expectMaterial3Token(page: Page, { selector, property, token }: Material3TokenCheck): Promise<void> {
  const result = await page.evaluate(({ selector, property, token }) => {
    const normalizeColor = (value: string): string | null => {
      const text = String(value || "").trim();
      const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
      if (hex) {
        const source = hex[1]!.length === 3
          ? [...hex[1]!].map(character => character + character).join("")
          : hex[1]!;
        return [0, 2, 4].map(index => Number.parseInt(source.slice(index, index + 2), 16)).join(",");
      }
      const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(text);
      if (!rgb) return null;
      return [rgb[1], rgb[2], rgb[3]].map(channel => Math.round(Number(channel))).join(",");
    };
    const tokenValue = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    const expected = normalizeColor(tokenValue);
    if (!expected) return { ok: false, expected: tokenValue, actual: null };
    const element = document.querySelector(selector);
    if (!element) return { ok: false, expected, actual: "missing element" };
    const actual = normalizeColor(getComputedStyle(element).getPropertyValue(property));
    return { ok: actual === expected, expected, actual };
  }, { selector, property, token });
  assert.equal(result.ok, true,
    `${selector} ${property} must use ${token}: expected rgb(${result.expected}), got ${result.actual == null ? "unresolved" : `rgb(${result.actual})`}`);
}

async function measureContrast(page: Page, selector: string, property: "color" | "fill" = "color"): Promise<ContrastMeasurement> {
  return page.evaluate(({ selector, property }) => {
    type Rgba = [number, number, number, number];
    type Rgb = [number, number, number];
    const parseColor = (value: string): Rgba | null => {
      const text = String(value || "").trim();
      const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
      if (hex) {
        const raw = hex[1]!.length === 3 ? [...hex[1]!].map(character => character + character).join("") : hex[1]!;
        return [Number.parseInt(raw.slice(0, 2), 16), Number.parseInt(raw.slice(2, 4), 16), Number.parseInt(raw.slice(4, 6), 16), 1];
      }
      const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(text);
      if (!rgb) return null;
      const alphaText = rgb[4];
      const alpha = alphaText === undefined ? 1 : alphaText.endsWith("%") ? Number.parseFloat(alphaText) / 100 : Number.parseFloat(alphaText);
      return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alpha];
    };
    const blend = (top: Rgba, bottom: Rgb): Rgb => [
      top[0] * top[3] + bottom[0] * (1 - top[3]),
      top[1] * top[3] + bottom[1] * (1 - top[3]),
      top[2] * top[3] + bottom[2] * (1 - top[3])
    ];
    const luminance = (rgb: Rgb): number => {
      const linear = rgb.map(channel => {
        const value = channel / 255;
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
    };
    const element = document.querySelector(selector);
    if (!element) return { ok: false as const, reason: `missing element ${selector}` };
    const own = getComputedStyle(element);
    const rawForeground = property === "fill" ? own.getPropertyValue("fill") : own.color;
    const foreground = parseColor(rawForeground);
    if (!foreground) return { ok: false as const, reason: `unresolved foreground color for ${selector}` };
    const layers: Rgba[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage && style.backgroundImage !== "none") {
        return { ok: false as const, reason: `background image behind ${selector}` };
      }
      const color = parseColor(style.backgroundColor);
      if (color && color[3] > 0) layers.push(color);
    }
    let background: Rgb = [255, 255, 255];
    for (let index = layers.length - 1; index >= 0; index--) background = blend(layers[index]!, background);
    const foregroundOnBackground = blend(foreground, background);
    const lf = luminance(foregroundOnBackground);
    const lb = luminance(background);
    const ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
    return {
      ok: true as const,
      ratio,
      foreground: rawForeground,
      background: `rgb(${background.map(value => Math.round(value)).join(", ")})`
    };
  }, { selector, property });
}

async function checkKeyboardFocusOrder(page: Page, containerSelector: string): Promise<number> {
  const targets = await page.evaluate((containerSelector) => {
    const container = document.querySelector(containerSelector);
    if (!container) return null;
    const radioGroups = new Set<string>();
    const focusable = [...container.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [tabindex]")]
      .filter(element => {
        if (element.tabIndex < 0) return false;
        if (element instanceof HTMLButtonElement && element.disabled) return false;
        if (element instanceof HTMLInputElement && element.disabled) return false;
        if (element instanceof HTMLSelectElement && element.disabled) return false;
        if (element instanceof HTMLTextAreaElement && element.disabled) return false;
        if (element.closest("[inert]")) return false;
        // Closed <details> content is not tabbable; only its <summary> is.
        {
          let closedContent = false;
          let node = element;
          while (node && node.parentElement) {
            const details = node.parentElement.closest("details");
            if (!details) break;
            if (details === node) { node = details.parentElement; continue; }
            if (!details.open) {
              const summary = details.querySelector(":scope > summary");
              if (!(summary && (summary === node || summary.contains(node)))) { closedContent = true; break; }
            }
            node = details.parentElement;
          }
          if (closedContent) return false;
        }
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        if (element instanceof HTMLInputElement && element.type === "radio" && element.name) {
          if (radioGroups.has(element.name)) return false;
          radioGroups.add(element.name);
        }
        return true;
      });
    (window as unknown as { __focusOrderTargets?: Element[] }).__focusOrderTargets = focusable;
    return focusable.map(element => {
      const labelledBy = (element.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean)
        .map(id => document.getElementById(id)?.textContent || "").join(" ");
      const labels = element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement
        ? [...(element.labels ?? [])].map(label => label.textContent || "").join(" ")
        : "";
      const name = element.getAttribute("aria-label") || labelledBy || element.getAttribute("title") || labels || element.textContent || "";
      return { name: name.trim().slice(0, 80), tag: element.tagName.toLowerCase() };
    });
  }, containerSelector);
  assert.ok(targets && targets.length > 0, `expected focusable controls in ${containerSelector}`);
  for (const target of targets) {
    assert.ok(target.name.length > 0, `focusable ${target.tag} in ${containerSelector} must have an accessible name`);
  }
  await page.evaluate(() => {
    const first = (window as unknown as { __focusOrderTargets?: Element[] }).__focusOrderTargets?.[0];
    if (first instanceof HTMLElement) first.focus();
  });
  for (let index = 0; index < targets.length; index++) {
    if (index > 0) await page.keyboard.press("Tab");
    const state = await page.evaluate((expectedIndex) => {
      const order = (window as unknown as { __focusOrderTargets?: Element[] }).__focusOrderTargets || [];
      const active = document.activeElement;
      const activeIndex = active ? order.indexOf(active) : -1;
      const style = active ? getComputedStyle(active) : null;
      const visibleIndicator = Boolean(style && (
        style.boxShadow !== "none" ||
        (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth || "0") > 0)
      ));
      return { activeIndex, visibleIndicator, expectedTag: order[expectedIndex]?.tagName.toLowerCase() ?? null };
    });
    assert.equal(state.activeIndex, index,
      `keyboard Tab order in ${containerSelector} must follow the visible control order: stop ${index} reached ${state.activeIndex}`);
    if (index > 0) {
      assert.equal(state.visibleIndicator, true,
        `focused ${state.expectedTag} in ${containerSelector} must show a visible focus indicator`);
    }
  }
  return targets.length;
}

async function checkReducedMotionPath(page: Page, rootSelector: string, selectors: readonly string[]): Promise<void> {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const normalRootAnimation = await page.evaluate(selector => {
    const element = document.querySelector(selector);
    return element ? getComputedStyle(element).animationDuration : null;
  }, rootSelector);
  assert.ok(normalRootAnimation != null && maxCssDurationMs(normalRootAnimation) > 0.02,
    `${rootSelector} must have an active entry animation before the reduced-motion path is checked`);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const selector of selectors) {
    const durations = await page.evaluate(selector => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const style = getComputedStyle(element);
      return { animationDuration: style.animationDuration, transitionDuration: style.transitionDuration };
    }, selector);
    assert.ok(durations, `reduced-motion check could not find ${selector}`);
    assert.ok(maxCssDurationMs(durations.animationDuration) <= 0.02 && maxCssDurationMs(durations.transitionDuration) <= 0.02,
      `reduced motion must disable animation and transition on ${selector}: animation ${durations.animationDuration}, transition ${durations.transitionDuration}`);
  }
}

async function verifyMaterial3Screen(page: Page, evidence: Material3ScreenEvidence): Promise<{ contrast: readonly number[]; focusStops: number }> {
  for (const check of evidence.tokenChecks) {
    await expectMaterial3Token(page, check);
  }
  const textContrast = await measureContrast(page, evidence.primaryText);
  const textRatio = textContrast.ok ? textContrast.ratio : 0;
  assert.ok(textContrast.ok && textContrast.ratio >= 4.5,
    `${evidence.label}: primary text contrast must be at least 4.5:1, got ${textContrast.ok ? textContrast.ratio.toFixed(2) : textContrast.reason}`);
  const buttonContrast = await measureContrast(page, evidence.primaryButton);
  const buttonRatio = buttonContrast.ok ? buttonContrast.ratio : 0;
  assert.ok(buttonContrast.ok && buttonContrast.ratio >= 4.5,
    `${evidence.label}: primary button contrast must be at least 4.5:1, got ${buttonContrast.ok ? buttonContrast.ratio.toFixed(2) : buttonContrast.reason}`);
  const focusStops = await checkKeyboardFocusOrder(page, evidence.focusContainer);
  await checkReducedMotionPath(page, evidence.root, evidence.reducedMotionSelectors);
  return { contrast: [textRatio, buttonRatio], focusStops };
}

async function runHomeAndTopicJourney({ name, viewport, mobile = false }: { name: string; viewport: { width: number; height: number }; mobile?: boolean }) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed: { ...storageSeed, "bsme.themeMode": mobile ? "dark" : "light" },
    seed: 32120
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);

    await page.locator("#view-study .study-launcher-title").waitFor({ state: "visible", timeout: 15000 });
    assert.equal((await page.locator("#view-study .study-launcher-title").innerText()).trim(), "Home");
    await page.locator("#view-study .study-home-target").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-study .study-home-target-title").waitFor({ state: "visible", timeout: 15000 });
    assert.ok((await page.locator("#view-study .study-home-target-title").innerText()).trim().length > 0,
      "home must name the current study target");
    await page.locator("#view-study .study-home-mastery-section").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-study .study-home-mastery").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-study .study-launcher-session-controls").waitFor({ state: "visible", timeout: 15000 });
    const start = page.locator("#view-study .study-launcher-start");
    await start.waitFor({ state: "visible", timeout: 15000 });
    assert.equal(await start.isEnabled(), true, "home primary study action must be usable");
    await page.locator("#study-surfaces .study-secondary-surfaces").waitFor({ state: "attached", timeout: 15000 });
    const home = await verifyMaterial3Screen(page, {
      label: "Study home",
      root: "#view-study",
      primaryText: "#view-study .study-home-target-title",
      primaryButton: "#view-study .study-launcher-start",
      focusContainer: "#view-study",
      tokenChecks: [
        { selector: "#view-study", property: "background-color", token: "--md-sys-color-surface" },
        { selector: "#view-study .study-home-target", property: "background-color", token: "--md-sys-color-surface-container" },
        { selector: "#view-study .study-home-target-title", property: "color", token: "--md-sys-color-on-surface" },
        { selector: "#view-study .study-launcher-start", property: "background-color", token: "--md-sys-color-primary" },
        { selector: "#view-study .study-launcher-start", property: "color", token: "--md-sys-color-on-primary" }
      ],
      reducedMotionSelectors: ["#view-study", "#view-study .study-launcher-start", "#view-study .study-home-secondary summary"]
    });

    await openCurriculumOnMobile(page);
    await page.locator("#view-curriculum .curriculum-page-title").waitFor({ state: "visible", timeout: 30000 });
    assert.equal((await page.locator("#view-curriculum .curriculum-page-title").innerText()).trim(), "Curriculum");
    await page.locator("#view-curriculum .curriculum-page-description").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum .curriculum-back").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum .curriculum-open-topics").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum .curriculum-metrics").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum .curriculum-filters").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum #curriculum-search").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum #curriculum-filter").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#view-curriculum .curriculum-course-groups .curriculum-course-group").first()
      .waitFor({ state: "visible", timeout: 15000 });
    const topic = await verifyMaterial3Screen(page, {
      label: "Curriculum topic",
      root: "#view-curriculum",
      primaryText: "#view-curriculum .curriculum-page-title",
      primaryButton: "#view-curriculum .curriculum-open-topics",
      focusContainer: "#view-curriculum",
      tokenChecks: [
        { selector: "#view-curriculum", property: "background-color", token: "--md-sys-color-surface" },
        { selector: "#view-curriculum .curriculum-page-title", property: "color", token: "--md-sys-color-on-surface" },
        { selector: "#view-curriculum .curriculum-open-topics", property: "background-color", token: "--md-sys-color-primary" },
        { selector: "#view-curriculum .curriculum-open-topics", property: "color", token: "--md-sys-color-on-primary" },
        { selector: "#view-curriculum #curriculum-search", property: "background-color", token: "--md-sys-color-surface-container" }
      ],
      reducedMotionSelectors: ["#view-curriculum", "#view-curriculum .curriculum-open-topics", "#view-curriculum .curriculum-back"]
    });

    await page.locator("#view-curriculum .curriculum-back").click();
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
    return { theme: mobile ? "dark" : "light", home, topic };
  });
}

async function runSpatialViewsJourney({ name, viewport, mobile = false }: { name: string; viewport: { width: number; height: number }; mobile?: boolean }) {
  return withBrowserCase({
    name,
    viewport,
    mobile,
    storageSeed: {
      ...storageSeed,
      "bsme.themeMode": mobile ? "dark" : "light",
      "bsme.selectedTopicIds": JSON.stringify(["powerplant_design_open_feedwater_heater"]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.studyLaunchMode.v1": "study",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
    },
    seed: mobile ? 32123 : 32122
  }, async ({ page }: { page: Page }) => {
    await waitForApp(page);
    await chooseActivity(page, "problem");
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
    const figure = page.locator("#p-spatial-diagram .spatial-svg-figure").first();
    await figure.waitFor({ state: "visible", timeout: 60000 });
    const scene = figure.locator(".spatial-svg-scene");
    await scene.waitFor({ state: "visible", timeout: 15000 });
    assert.equal(await scene.getAttribute("role"), "img", "spatial view must expose the diagram as an image");
    const sceneLabel = await scene.getAttribute("aria-label");
    const sceneLabelledBy = await scene.getAttribute("aria-labelledby");
    assert.ok((sceneLabel && sceneLabel.trim().length > 0) || (sceneLabelledBy && sceneLabelledBy.trim().length > 0),
      "spatial view must have an accessible name");
    const labels = figure.locator(".spatial-svg-label");
    assert.ok(await labels.count() > 0, "spatial view must render its labels");
    assert.ok(((await labels.first().textContent()) ?? "").trim().length > 0, "spatial labels must not be empty");
    const caption = figure.locator(".spatial-svg-caption");
    const captionCount = await caption.count();
    if (captionCount > 0) {
      await caption.first().waitFor({ state: "visible", timeout: 15000 });
      assert.ok(((await caption.first().textContent()) ?? "").trim().length > 0, "spatial caption must not be empty");
    }
    await page.locator("#p-solution-flow .structured-assessment-submit").waitFor({ state: "visible", timeout: 30000 });
    const spatialTokenChecks: Material3TokenCheck[] = [
      { selector: "#p-spatial-diagram .spatial-svg-figure", property: "background-color", token: "--md-sys-color-surface-container" },
      { selector: "#p-spatial-diagram .spatial-svg-scene", property: "color", token: "--md-sys-color-on-surface" },
      { selector: "#p-spatial-diagram .spatial-svg-label", property: "fill", token: "--md-sys-color-on-surface-variant" }
    ];
    if (captionCount > 0) {
      spatialTokenChecks.push({ selector: "#p-spatial-diagram .spatial-svg-caption", property: "color", token: "--md-sys-color-on-surface-variant" });
    }
    const material3 = await verifyMaterial3Screen(page, {
      label: "Spatial view",
      root: "#view-problem",
      primaryText: "#view-problem #p-title",
      primaryButton: "#p-solution-flow .structured-assessment-submit",
      focusContainer: "#view-problem",
      tokenChecks: spatialTokenChecks,
      reducedMotionSelectors: ["#view-problem", "#p-spatial-diagram .spatial-svg-figure", "#p-solution-flow .structured-assessment-submit"]
    });
    const labelContrast = await measureContrast(page, "#p-spatial-diagram .spatial-svg-label", "fill");
    assert.ok(labelContrast.ok && labelContrast.ratio >= 4.5,
      `spatial diagram label contrast must be at least 4.5:1, got ${labelContrast.ok ? labelContrast.ratio.toFixed(2) : labelContrast.reason}`);
    const firstValue = page.locator("#p-solution-flow .structured-assessment-value").first();
    await firstValue.waitFor({ state: "visible", timeout: 15000 });
    await firstValue.fill("1");
    assert.equal(await firstValue.inputValue(), "1");
    return { theme: mobile ? "dark" : "light", caption: captionCount > 0, material3 };
  });
}

const results = [];
results.push(await runMeslReferenceJourney());
results.push(await runMeslVectorAssessmentJourney());
results.push(await runMeslVectorAssessmentTestJourney());
results.push(await runMeslTrigonometricProjectionAssessmentJourney());
results.push(await runCorrectProblemGradingJourney());
results.push(await runPartialProblemGradingJourney());
results.push(await runRatioPercentagePartialFeedbackJourney("light"));
results.push(await runRatioPercentagePartialFeedbackJourney("dark"));
results.push(await runProductionStudyDispatcherJourney());
results.push(await runProductionMcqDispatcherJourney());
results.push(await runSubmittedMcqTimeoutJourney());
results.push(await runUnansweredMcqTimeoutJourney());
results.push(await runMixedScopeFallbackJourney());
results.push(await runActivityStartCollapsesSidebarJourney());
results.push(await runEmptyStudyLauncherActivitySelectionJourney());
results.push(await runTestModeEligibilityJourney());
results.push(await runUntouchedSkipJourney());
results.push(await runReviewLaterJourney({ name: "journey-review-later-desktop", viewport: { width: 1365, height: 900 } }));
results.push(await runReviewLaterJourney({ name: "journey-review-later-narrow-phone", viewport: { width: 320, height: 740 } }));
results.push(await runReviewLaterJourney({ name: "journey-review-later-seeded-desktop", viewport: { width: 1365, height: 900 }, seeded: true }));
results.push(await runMasteryJourney({ name: "journey-mastery-desktop", viewport: { width: 1365, height: 900 } }));
results.push(await runMasteryJourney({ name: "journey-mastery-narrow-phone", viewport: { width: 320, height: 740 } }));
results.push(await runMasteryJourney({ name: "journey-mastery-seeded-desktop", viewport: { width: 1365, height: 900 }, seeded: true }));
results.push(await runMasteryJourney({ name: "journey-mastery-seeded-narrow-phone", viewport: { width: 320, height: 740 }, seeded: true }));
results.push(await runAtlasJourney({ name: "journey-atlas-desktop", viewport: { width: 1365, height: 900 } }));
results.push(await runAtlasJourney({ name: "journey-atlas-narrow-phone", viewport: { width: 320, height: 740 } }));
results.push(await runAtlasJourney({ name: "journey-atlas-seeded-desktop", viewport: { width: 1365, height: 900 }, seeded: true }));
results.push(await runAtlasJourney({ name: "journey-atlas-seeded-narrow-phone", viewport: { width: 320, height: 740 }, seeded: true }));
results.push(await runHomeAndTopicJourney({ name: "journey-material3-home-and-topic-desktop", viewport: { width: 1365, height: 900 } }));
results.push(await runHomeAndTopicJourney({ name: "journey-material3-home-and-topic-phone", viewport: { width: 320, height: 740 }, mobile: true }));
results.push(await runSpatialViewsJourney({ name: "journey-material3-spatial-views-desktop", viewport: { width: 1365, height: 900 } }));
results.push(await runSpatialViewsJourney({ name: "journey-material3-spatial-views-phone", viewport: { width: 320, height: 740 }, mobile: true }));
results.push(await runProblemSkipJourney({
  name: "journey-problem-skip-narrow-phone-keyboard-shortcut",
  viewport: { width: 320, height: 740 },
  mobile: true,
  useShortcut: true
}));
results.push(await runProblemSkipJourney({
  name: "journey-problem-skip-desktop-keyboard-button",
  viewport: { width: 1365, height: 900 },
  mobile: false,
  useShortcut: false
}));
results.push(await runPhoneKeyboardA11yJourney());
results.push(await runEarlyEndJourney());
results.push(await runProblemPreparationRecoveryJourney());
results.push(await runProblemJourney());
results.push(await runStructuredDecisionSubmissionJourney());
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
results.push(await runGeneratedMcqJourney());
results.push(await runMcqMasterySelectionJourney());
results.push(await runMcqStoredContentSecurityJourney());

async function runLessonsJourney() {
  return withBrowserCase({
    name: "journey-lessons-cantilever-deflection",
    viewport: { width: 1365, height: 900 },
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify(["mesl-som-cantilever-end-load-deflection"]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.studyLaunchMode.v1": "study",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
    },
    seed: 32099
  }, async ({ page }) => {
    await waitForApp(page);
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 30000 });
    await page.locator("#view-study .study-launcher-start").click();
    await page.locator("#view-study.study-lesson").waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Skip lesson", exact: true }).waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    await page.locator(".study-lesson-interactive-input").fill("2000");
    await page.waitForFunction(() => (document.querySelector(".study-lesson-interactive-result")?.textContent ?? "").includes("16.7 mm"));
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    const firstCheck = page.locator(".study-lesson-check").first();
    await firstCheck.locator(".study-lesson-check-option").first().click();
    await page.waitForFunction(() => (document.querySelector(".study-lesson-check-feedback")?.textContent ?? "").startsWith("Try again."));
    await firstCheck.locator(".study-lesson-check-option").nth(2).click();
    await page.waitForFunction(() => (document.querySelector(".study-lesson-check-feedback")?.textContent ?? "").startsWith("Correct."));
    await page.getByRole("button", { name: "Finish lesson", exact: true }).click();
    await page.locator("#view-problem.active").waitFor({ state: "visible", timeout: 60000 });
    return { lessonOpened: true, practiceOpened: true };
  });
}

results.push(await runLessonsJourney());
async function runStressLessonsJourney() {
  return withBrowserCase({
    name: "journey-lessons-stress-axial-members",
    viewport: { width: 1365, height: 900 },
    storageSeed: {
      "bsme.selectedTopicIds": JSON.stringify(["stress_axial_members"]),
      "bsme.selectedMcqIds": "[]",
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.studyLaunchMode.v1": "study",
      "bsme.studySessionSettings.v1": JSON.stringify({ questionCount: 1, testTimerSeconds: 0 })
    },
    seed: 32100
  }, async ({ page }) => {
    await waitForApp(page);
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 30000 });
    await page.locator("#view-study .study-launcher-start").click();
    await page.locator("#view-study.study-lesson").waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Skip lesson", exact: true }).waitFor({ state: "visible", timeout: 30000 });
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    await page.getByRole("button", { name: "Next part", exact: true }).click();
    await page.getByRole("button", { name: "Finish lesson", exact: true }).click();
    await page.locator("#view-problem.active").waitFor({ state: "visible", timeout: 60000 });
    return { lessonOpened: true, practiceOpened: true };
  });
}
results.push(await runStressLessonsJourney());
async function runMeleReadinessJourney() {
  return withBrowserCase({
    name: "journey-mele-readiness",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32099
  }, async ({ page }) => {
    await waitForApp(page);
    await clickSecondarySurface(page, "Mastery");
    await page.locator(".mastery-view").waitFor({ state: "visible", timeout: 15000 });
    await page.locator(".mastery-mele-readiness-section").waitFor({ state: "visible", timeout: 15000 });
    const text = (await page.locator(".mastery-mele-readiness-section").innerText()).trim();
    assert.match(text, /Readiness:/);
    return { readinessShown: true };
  });
}

results.push(await runMeleReadinessJourney());
async function runMeleMockExamJourney() {
  return withBrowserCase({
    name: "journey-mele-mock-exam",
    viewport: { width: 1365, height: 900 },
    storageSeed,
    seed: 32100
  }, async ({ page }) => {
    await waitForApp(page);
    await clickSecondarySurface(page, "Mock exam");
    await page.locator(".mele-exam-view").waitFor({ state: "visible", timeout: 15000 });
    await page.locator(".mele-exam-report").waitFor({ state: "visible", timeout: 15000 });
    await page.getByRole("button", { name: "Submit exam" }).click();
    await page.waitForFunction(() => {
      const text = document.querySelector(".mele-exam-report")?.textContent ?? "";
      return /Readiness predicted/.test(text);
    }, null, { timeout: 15000 });
    const reportText = (await page.locator(".mele-exam-report").innerText()).trim();
    assert.match(reportText, /Readiness predicted/);
    return { examShown: true, readinessCompared: true };
  });
}

results.push(await runMeleMockExamJourney());
results.push(await runSecondarySurfacesJourney());

console.log(JSON.stringify({ check: "real-learner-journeys", cases: results.length, results }));


// Execute the real-browser shared Study queue and standalone MCQ acceptance suite.
await import("./verify_shared_study_queue_browser.js");
