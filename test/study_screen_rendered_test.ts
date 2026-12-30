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

async function startProblemSession() {
  let browser: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { browser = await chromium.launch(); break; }
    catch (error) { if (attempt === 2) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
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
