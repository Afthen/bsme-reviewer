import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { buildDemoSeed, DEMO_SCREENS } from "./see_seed.js";

const ROOT = process.cwd();
const PORT = 4173;
const SCREEN = process.argv[2] ?? "study";

if (!(DEMO_SCREENS as readonly string[]).includes(SCREEN)) {
  console.error(`Unknown screen "${SCREEN}". Screens: ${DEMO_SCREENS.join(", ")}.`);
  process.exit(1);
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);
  let filePath = path.join(ROOT, decodeURIComponent(url.pathname));
  if (filePath.endsWith("/")) filePath += "index.html";
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    response.statusCode = 404;
    response.end("not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  response.setHeader("Content-Type", MIME[ext] ?? "application/octet-stream");
  fs.createReadStream(filePath).pipe(response);
});

await new Promise<void>(resolve => server.listen(PORT, "127.0.0.1", resolve));

const browser = await chromium.launch({ headless: true });
// A throwaway context: the demo seed stays in this run and never touches a real learner profile.
const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
const seed = await buildDemoSeed();
await context.addInitScript(({ storage }: { storage: Record<string, string> }) => {
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
}, { storage: seed });
const page = await context.newPage();
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });

if (SCREEN === "mastery") {
  await page.locator("#study-open-mastery").click();
  await page.locator(".mastery-view .mastery-entries .mastery-entry").first().waitFor({ state: "visible", timeout: 15000 });
} else if (SCREEN === "atlas") {
  await page.locator("#study-open-atlas").click();
  await page.locator(".atlas-view .atlas-topics .atlas-topic").first().waitFor({ state: "visible", timeout: 15000 });
} else if (SCREEN === "mock-exam") {
  await page.locator("#study-open-mock-exam").click();
  await page.locator(".mele-exam-view .mele-exam-item p").first().waitFor({ state: "visible", timeout: 30000 });
} else {
  await page.waitForFunction(() => {
    const text = document.querySelector("#view-study .study-home-mastery-state")?.textContent ?? "";
    return /[1-9]\d*\/\d+ topics assessed/.test(text);
  }, null, { timeout: 15000 });
}

const outDir = path.join(ROOT, "screenshots");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${SCREEN}.png`);
await page.screenshot({ path: outPath, fullPage: true });
console.log(`screenshot saved: ${outPath}`);

await context.close();
await browser.close();
server.close();
