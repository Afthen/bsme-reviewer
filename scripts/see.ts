import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { buildDemoSeed, DEMO_SCREENS, filterVisibleTapTargets } from "./see_seed.js";
import { STUDY_ACTIVITY_STORAGE_KEY } from "@core/study/study_preferences.js";
import { SELECTED_TOPICS_KEY } from "@core/study/selection_storage.js";
import { LESSON_SEEN_STORAGE_KEY } from "@core/study/lesson_storage.js";

const ROOT = process.cwd();
const PORT = 4173;
const SCREEN = process.argv[2] ?? "study";

if (SCREEN !== "all" && !(DEMO_SCREENS as readonly string[]).includes(SCREEN)) {
  console.error(`Unknown screen "${SCREEN}". Screens: ${DEMO_SCREENS.join(", ")}, all.`);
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
const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
const seed = await buildDemoSeed();
seed[STUDY_ACTIVITY_STORAGE_KEY] = JSON.stringify(["problem"]);
try {
} catch {
  // Keep the generated seed if optional lesson-seed adjustment fails.
}
await context.addInitScript(({ storage }: { storage: Record<string, string> }) => {
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
}, { storage: seed });

const pageErrors: string[] = [];
const runOne = async (screen: string): Promise<void> => {
  const runSeed = { ...seed };
  if (screen === "lessons") runSeed[LESSON_SEEN_STORAGE_KEY] = JSON.stringify({});
  const runContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  await runContext.addInitScript(({ storage }: { storage: Record<string, string> }) => {
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, { storage: runSeed });
  const pageForRun = await runContext.newPage();
  const localErrors: string[] = [];
  pageForRun.on("pageerror", error => localErrors.push(error.message));
  await pageForRun.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: "domcontentloaded" });
  await pageForRun.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 120000 });

  const click = async (selector: string) => {
    await pageForRun.locator(selector).first().click({ force: true, timeout: 15000 });
  };
  const waitText = async (selector: string, pattern: RegExp, timeout = 15000) => {
    await pageForRun.waitForFunction(
      ({ selector, source, flags }) => {
        const node = document.querySelector(selector);
        return new RegExp(source, flags).test(node?.textContent ?? "");
      },
      { selector, source: pattern.source, flags: pattern.flags },
      { timeout }
    );
  };

  switch (screen) {
    case "home":
    case "study":
      await pageForRun.locator("#view-study").waitFor({ state: "visible", timeout: 15000 });
      await pageForRun.waitForFunction(() => (document.querySelector("#view-study")?.textContent ?? "").trim().length > 0, null, { timeout: 15000 });
      break;
    case "curriculum":
      await click('[data-sidebar-nav="curriculum"]');
      await pageForRun.locator("#view-curriculum").waitFor({ state: "visible", timeout: 15000 });
      await pageForRun.waitForFunction(() => (document.querySelector("#view-curriculum")?.textContent ?? "").trim().length > 0, null, { timeout: 15000 });
      break;
    case "topic":
      await click('[data-sidebar-nav="curriculum"]');
      await pageForRun.locator("#view-curriculum").waitFor({ state: "visible", timeout: 15000 });
      await pageForRun.waitForFunction(() => (document.querySelector("#view-curriculum, #weight-bars-el")?.textContent ?? "").trim().length > 0, null, { timeout: 15000 });
      break;
    case "problem":
      await pageForRun.evaluate(() => (document.querySelector(".study-launcher-start") as HTMLButtonElement | null)?.click());
      await pageForRun.locator("#view-problem").waitFor({ state: "visible", timeout: 60000 });
      await pageForRun.waitForFunction(() => (document.querySelector("#p-statement")?.textContent ?? "").trim().length > 0, null, { timeout: 30000 });
      break;
    case "mcq":
      await click('[data-sidebar-nav="mcq"]');
      await pageForRun.locator("#view-mcq").waitFor({ state: "visible", timeout: 15000 });
      await pageForRun.waitForFunction(() => (document.querySelector("#view-mcq")?.textContent ?? "").trim().length > 0, null, { timeout: 15000 });
      break;
    case "session-end":
      await pageForRun.getByRole("button", { name: "Start Study session" }).click({ timeout: 15000 });
      await pageForRun.getByRole("button", { name: "End session" }).click({ timeout: 30000 });
      await pageForRun.locator(".study-summary").waitFor({ state: "visible", timeout: 30000 });
      break;
    case "lessons":
      await pageForRun.getByRole("button", { name: "Start Study session" }).click({ timeout: 15000 });
      await pageForRun.locator(".study-lesson").waitFor({ state: "visible", timeout: 30000 });
      break;
    case "atlas":
      await pageForRun.locator("#study-open-atlas").click({ timeout: 15000 });
      await pageForRun.locator(".atlas-view .atlas-topics .atlas-topic").first().waitFor({ state: "visible", timeout: 15000 });
      break;
    case "mastery":
      await pageForRun.locator("#study-open-mastery").click({ timeout: 15000 });
      await pageForRun.locator(".mastery-view .mastery-entries .mastery-entry").first().waitFor({ state: "visible", timeout: 15000 });
      break;
    case "mock-exam":
      await pageForRun.locator("#study-open-mock-exam").click({ timeout: 15000 });
      await pageForRun.locator(".mele-exam-view .mele-exam-item p").first().waitFor({ state: "visible", timeout: 30000 });
      break;
    case "data":
      await click('[data-sidebar-nav="data"]');
      await pageForRun.locator("#sidebar-footer-actions").waitFor({ state: "visible", timeout: 15000 });
      break;
    default:
      throw new Error(`Unhandled screen: ${screen}`);
  }

  const tapTargetCandidates = await pageForRun.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea, [role=\"button\"]")].map(element => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      hidden: (element as HTMLElement).hidden || style.display === "none" || style.visibility === "hidden" || rect.width === 0 || rect.height === 0,
      display: style.display,
      visibility: style.visibility,
      width: rect.width,
      height: rect.height
    };
  }));
  const visibleTapTargets = filterVisibleTapTargets(tapTargetCandidates);
  console.log(`${screen}: ${visibleTapTargets.length} visible tap targets`);

  const outDir = path.join(ROOT, "screenshots");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${screen}.png`);
  await pageForRun.screenshot({ path: outPath, fullPage: true });
  console.log(`screenshot saved: ${outPath}`);

  await pageForRun.close();
  await runContext.close();
  if (localErrors.length > 0) {
    throw new Error(`${screen}: uncaught page error: ${localErrors.join("; ")}`);
  }
};

const targets = SCREEN === "all" ? [...DEMO_SCREENS] : [SCREEN];
let failed = 0;
for (const screen of targets) {
  try {
    console.log(`\n=== ${screen} ===`);
    await runOne(screen);
  } catch (error) {
    failed += 1;
    console.error(`${screen}: ${(error as Error).message}`);
  }
}

await context.close();
await browser.close();
server.close();

if (failed > 0) {
  console.error(`\n${failed} of ${targets.length} see targets failed.`);
  process.exit(1);
}
console.log(`\nAll ${targets.length} see targets passed.`);

export { filterVisibleTapTargets, type SeeTapTarget } from "./see_seed.js";
