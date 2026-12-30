import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const types: Record<string, string> = { ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  const requestUrl = req.url ?? "/";
  let f = path.join(process.cwd(), requestUrl.split("?")[0] ?? "/");
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch {}
  fs.readFile(f, (err, data) => {
    if (err) { res.statusCode = 404; res.end("not found"); return; }
    res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream");
    res.end(data);
  });
});
server.listen(0);
server.unref();

const browserAvailable = fs.existsSync(chromium.executablePath());
const it = browserAvailable ? test : test.skip;

async function openHome() {
  let browser: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { browser = await chromium.launch({ args: ["--disable-gpu", "--no-sandbox"] }); break; }
    catch (error) { if (attempt === 2) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify(["shafting_rigidity_deflection"]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify(["mcq_pipe_cns_01_psychrometrics"]));
    localStorage.setItem("bsme.themeMode", "light");
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify([]));
  });
  const port = (server.address() as { port: number }).port;
  await new Promise(resolve => setTimeout(resolve, 100));
  await page.goto("http://127.0.0.1:" + port + "/");
  await page.waitForTimeout(1000);
  return { browser, page };
}

it("home screen shows the next action and mastery", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator(".study-home-next-action").waitFor({ state: "visible", timeout: 10000 });
    const text = await page.locator(".study-home-next-action").textContent();
    assert.match(text ?? "", /Next/i);
    await page.locator(".study-home-mastery").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".study-launcher-start").waitFor({ state: "visible", timeout: 10000 });
  } finally {
    await browser.close();
  }
});

it("topic screen lists topics with a way back", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator("#btn-hamburger").click();
    await page.waitForTimeout(500);
    await page.locator('[data-sidebar-nav="curriculum"]').click();
    await page.waitForTimeout(3000);
    await page.locator(".curriculum-back").waitFor({ state: "visible", timeout: 30000 });
    await page.locator(".curriculum-course-row").first().waitFor({ state: "attached", timeout: 30000 });
  } finally {
    await browser.close();
  }
});

it("topic opens and returns to home", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator("#btn-hamburger").click();
    await page.waitForTimeout(500);
    await page.locator('[data-sidebar-nav="curriculum"]').click();
    await page.waitForTimeout(3000);
    const first = page.locator(".curriculum-course-summary").first();
    await first.waitFor({ state: "visible", timeout: 30000 });
    await first.click();
    await page.locator(".curriculum-course-details").first().waitFor({ state: "visible", timeout: 10000 });
    const back = page.locator(".curriculum-back").first();
    await back.click();
    await page.waitForTimeout(500);
    const hash = await page.evaluate(() => window.location.hash);
    assert.equal(hash, "#view-study");
  } finally {
    await browser.close();
  }
});
