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
  const browser = await chromium.launch({ args: ["--disable-gpu", "--no-sandbox"] });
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

it("progress view shows done and left", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator(".study-progress-summary").waitFor({ state: "visible", timeout: 10000 });
    const text = await page.locator(".study-progress-summary").textContent();
    assert.match(text ?? "", /done/i);
    assert.match(text ?? "", /left/i);
  } finally {
    await browser.close();
  }
});

it("mastery view shows the mastered definition and weak spots", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator(".study-mastery-definition").waitFor({ state: "visible", timeout: 10000 });
    const text = await page.locator(".study-mastery-definition").textContent();
    assert.match(text ?? "", /Mastered/i);
    await page.locator(".study-mastery-weak-spots").waitFor({ state: "visible", timeout: 10000 });
  } finally {
    await browser.close();
  }
});

it("spatial view has a text alternative", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator("#btn-hamburger").click();
    await page.waitForTimeout(500);
    await page.locator('[data-sidebar-nav="curriculum"]').click();
    await page.waitForTimeout(3000);
    await page.locator(".curriculum-text-alternative").waitFor({ state: "visible", timeout: 30000 });
  } finally {
    await browser.close();
  }
});

it("text alternative carries the same facts as the graphic", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator("#btn-hamburger").click();
    await page.waitForTimeout(500);
    await page.locator('[data-sidebar-nav="curriculum"]').click();
    await page.waitForTimeout(3000);
    const graphicCount = await page.locator(".curriculum-course-row").count();
    const textCount = await page.locator(".curriculum-text-alternative-item").count();
    const groupCount = await page.locator(".curriculum-course-group").count();
    assert.equal(textCount, graphicCount);
  } finally {
    await browser.close();
  }
});
