import test from "node:test";
const browserAvailable = fs.existsSync(chromium.executablePath());
const it = browserAvailable ? test : test.skip;
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const baseUrl = "http://127.0.0.1:0";
const root = process.cwd();
const types: Record<string,string> = {".js":"application/javascript",".mjs":"application/javascript",".css":"text/css",".html":"text/html",".json":"application/json",".svg":"image/svg+xml"};
const server = http.createServer((req,res) => {
  const requestUrl = req.url ?? "/";
  let f = path.join(root, requestUrl.split("?")[0] ?? "/");
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch {}
  fs.readFile(f, (err, data) => {
    if (err) { res.statusCode = 404; res.end("not found"); return; }
    res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream");
    res.end(data);
  });
});
server.listen(0);
server.unref();

async function startProblemSession(viewport: { width: number; height: number } = { width: 1365, height: 900 }) {
  let browser: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { browser = await chromium.launch(); break; }
    catch (error) { if (attempt === 2) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  const page = await browser.newPage({ viewport });
  await page.addInitScript(() => {
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify(["shafting_rigidity_deflection"]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify(["mcq_pipe_cns_01_psychrometrics"]));
    localStorage.setItem("bsme.themeMode", "light");
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify([]));
  });
  await new Promise(resolve => setTimeout(resolve, 100));
  const port = (server.address() as { port: number }).port;
  await page.goto("http://127.0.0.1:" + port + "/");
  await page.waitForTimeout(1000);
  await page.locator("#study-activity-selector .study-modes-actions button").filter({ hasText: "Clear" }).click();
  await page.locator('#study-activity-selector [data-activity-type="problem"]').click();
  await page.locator("#btn-close-sidebar").click();
  await page.locator("#view-study .study-launcher-start").click();
  await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
  return { browser, page };
}

it("study screen shows formative feedback after an incorrect answer", async () => {
  const { browser, page } = await startProblemSession();
  try {
    const input = page.locator("#view-problem .structured-assessment-value").first();
    await input.fill("123456");
    await page.locator("#view-problem .structured-assessment-submit").click();
    const feedback = page.locator("#view-problem .structured-assessment-feedback");
    await feedback.waitFor({ state: "visible", timeout: 10000 });
    const text = await feedback.textContent();
    assert.match(text ?? "", /%/);
  } finally {
    await browser.close();
  }
});

it("study screen shows a hint only after the learner asks for one", async () => {
  const { browser, page } = await startProblemSession();
  try {
    const feedback = page.locator("#study-feedback");
    await page.locator("#btn-hint").click();
    await feedback.waitFor({ state: "visible", timeout: 10000 });
    const text = await feedback.textContent();
    assert.match(text ?? "", /Hint/i);
  } finally {
    await browser.close();
  }
});

it("study screen shows a worked example and self-explanation on request", async () => {
  const { browser, page } = await startProblemSession();
  try {
    await page.locator("#btn-worked-example").click();
    const feedback = page.locator("#study-feedback");
    await feedback.waitFor({ state: "visible", timeout: 10000 });
    const text = await feedback.textContent();
    assert.match(text ?? "", /Worked example/i);
    const details = page.locator(".study-self-explanation");
    assert.equal(await details.evaluate((element: HTMLDetailsElement) => element.open), true);
    await page.locator("#self-explanation-input").waitFor({ state: "visible", timeout: 10000 });
  } finally {
    await browser.close();
  }
});

async function submitWrongNumbers(page: any) {
  const values = page.locator(".structured-assessment-form .structured-assessment-value");
  const count = await values.count();
  for (let index = 0; index < count; index += 1) {
    await values.nth(index).fill("123456");
  }
  await page.locator(".structured-assessment-submit").click();
  const panel = page.locator(".wrong-answer-feedback");
  await panel.waitFor({ state: "visible", timeout: 10000 });
  return panel;
}

it("wrong-answer feedback names the principle, offers three controls with one primary, and has no dead end", async () => {
  const { browser, page } = await startProblemSession();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    const panel = await submitWrongNumbers(page);
    const text = await panel.textContent();
    assert.match(text ?? "", /Principle or assumption:/i);
    assert.match(text ?? "", /does not match/i);
    assert.equal(await panel.getAttribute("role"), "status");
    assert.equal(await panel.getAttribute("aria-live"), "polite");
    assert.equal(await panel.evaluate((node: Element) => node === document.activeElement), true,
      "focus must move to the wrong-answer feedback");
    const buttons = page.locator(".wrong-answer-feedback .wrong-answer-action");
    assert.equal(await buttons.count(), 3);
    assert.deepEqual(await buttons.allTextContents(), [
      "Retry problem",
      "Show a worked example",
      "Move on to next problem"
    ]);
    const primaries = page.locator(".wrong-answer-feedback .wrong-answer-primary");
    assert.equal(await primaries.count(), 1);
    assert.equal(await primaries.textContent(), "Retry problem");

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await page.evaluate(() => {
        const actions = [...document.querySelectorAll<HTMLElement>(".wrong-answer-feedback .wrong-answer-action")];
        const rects = actions.map(action => action.getBoundingClientRect());
        return {
          heights: rects.map(rect => rect.height),
          lefts: rects.map(rect => rect.left),
          tops: rects.map(rect => rect.top),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          labels: actions.map(action => action.getAttribute("aria-label") ?? action.textContent?.trim() ?? "")
        };
      });
      assert.equal(layout.overflow, false, `no horizontal overflow at ${width}px`);
      assert.ok(layout.heights.every((height: number) => height >= 44), `touch targets stay at least 44px at ${width}px`);
      assert.ok(layout.lefts.every((left: number) => Math.abs(left - (layout.lefts[0] ?? 0)) < 1), `actions stack in one column at ${width}px`);
      assert.ok((layout.tops[1] ?? 0) > (layout.tops[0] ?? 0) && (layout.tops[2] ?? 0) > (layout.tops[1] ?? 0),
        `actions follow visual order at ${width}px`);
      assert.ok(layout.labels.every((label: string) => label.length > 0));
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    const motion = await page.locator(".wrong-answer-feedback .wrong-answer-action").first().evaluate((node: Element) => {
      const style = getComputedStyle(node);
      return { transition: style.transitionDuration, animation: style.animationDuration };
    });
    assert.ok(parseFloat(motion.transition) <= 0.01, "reduced motion suppresses action transitions");
    assert.ok(parseFloat(motion.animation) <= 0.01, "reduced motion suppresses feedback animation");

    await page.getByRole("button", { name: "Retry problem", exact: true }).click();
    await page.waitForFunction(() => !document.querySelector(".wrong-answer-feedback"), null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("structured-assessment-value") ||
      document.activeElement?.classList.contains("structured-assessment-selection")), true,
      "retry returns focus to the same problem");

    await page.locator(".structured-assessment-submit").click();
    await page.waitForFunction(() => Boolean(document.querySelector(".wrong-answer-feedback")), null, { timeout: 10000 });
    assert.equal(await page.locator(".wrong-answer-feedback .wrong-answer-primary").textContent(), "Show a worked example",
      "a repeated wrong answer promotes the worked example");

    await page.getByRole("button", { name: "Show a worked example", exact: true }).click();
    await page.locator(".wrong-answer-worked-example").waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await page.locator(".wrong-answer-feedback .wrong-answer-primary").textContent(), "Move on to next problem",
      "after the worked example, move on is the primary action");
    assert.equal(await page.locator(".study-self-explanation").evaluate((element: HTMLDetailsElement) => element.open), true);

    await page.getByRole("button", { name: "Move on to next problem", exact: true }).click();
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      return Array.isArray(session?.outcomes) && session.outcomes.some((outcome: { status?: string }) => outcome.status === "skipped");
    }, null, { timeout: 15000 });
  } finally {
    await browser.close();
  }
});

async function startTestSession(viewport: { width: number; height: number } = { width: 1365, height: 900 }) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport });
  await page.addInitScript(() => {
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify(["shafting_rigidity_deflection"]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([]));
    localStorage.setItem("bsme.themeMode", "light");
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["problem"]));
    localStorage.setItem("bsme.studyLaunchMode.v1", "study");
  });
  const port = (server.address() as { port: number }).port;
  await page.goto("http://127.0.0.1:" + port + "/");
  await page.waitForTimeout(1000);
  await page.locator('[data-sidebar-nav="test"]').click();
  await page.locator("#view-study .study-launcher-title").waitFor({ state: "visible", timeout: 15000 });
  await page.locator("#view-study .study-launcher-start").click();
  await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
  return { browser, page };
}

it("Test mode hides hints and worked examples, shows no wrong-answer panel, and records the result", async () => {
  const { browser, page } = await startTestSession();
  try {
    const started = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
      const support = document.querySelector(".study-support-panel");
      return {
        learningMode: document.body.dataset.learningMode,
        launchMode: session?.plan?.launchMode,
        timer: session?.testDeadlineAt ?? null,
        supportDisplay: support ? getComputedStyle(support).display : "missing",
        hintDisabled: document.querySelector("#btn-hint")?.disabled,
        workedDisabled: document.querySelector("#btn-worked-example")?.disabled,
        queueLength: session?.queue?.length
      };
    });
    assert.equal(started.learningMode, "test");
    assert.equal(started.launchMode, "test");
    assert.equal(started.timer, null);
    assert.equal(started.supportDisplay, "none");
    assert.equal(started.hintDisabled, true);
    assert.equal(started.workedDisabled, true);
    assert.ok((started.queueLength ?? 0) >= 10);

    const values = page.locator(".structured-assessment-form .structured-assessment-value");
    const count = await values.count();
    for (let index = 0; index < count; index += 1) await values.nth(index).fill("123456");
    await page.locator(".structured-assessment-submit").click();
    await page.locator(".structured-assessment-test-note").waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await page.locator(".wrong-answer-feedback").count(), 0);

    await page.getByRole("button", { name: "End session", exact: true }).click();
    await page.locator(".study-summary-test-result").waitFor({ state: "visible", timeout: 15000 });
    const result = await page.evaluate(() => {
      const stored = JSON.parse(localStorage.getItem("bsme.testRecords.v1") || "null");
      return {
        scoreText: document.querySelector(".study-summary-test-score")?.textContent ?? "",
        records: Array.isArray(stored?.records) ? stored.records : []
      };
    });
    assert.match(result.scoreText, /Not passed/);
    assert.equal(result.records.length, 1);
    assert.equal(result.records[0].passed, false);
    assert.ok(result.records[0].total >= 10);
  } finally {
    await browser.close();
  }
});
