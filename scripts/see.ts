import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { buildDemoSeed, DEMO_SCREENS, filterVisibleTapTargets, findControlProblems, formatSeeDump } from "./see_seed.js";
import { STUDY_ACTIVITY_STORAGE_KEY } from "@core/study/study_preferences.js";

const ROOT = process.cwd();
const PORT = 4173;
const SCREEN = (process.argv.slice(2).filter(a => a !== "--")[0]) ?? "study";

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
await context.addInitScript(() => {
  const original = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type: string, listener: any, options?: any) {
    if (type === "click" && this instanceof Element) (this as Element).setAttribute("data-bsme-click", "1");
    return original.call(this, type, listener, options);
  };
});

const pageErrors: string[] = [];
const runOne = async (screen: string): Promise<void> => {
  const runSeed = { ...seed };
  const runContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  await runContext.addInitScript(({ storage }: { storage: Record<string, string> }) => {
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, { storage: runSeed });
  await runContext.addInitScript(() => {
    const original = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type: string, listener: any, options?: any) {
      if (type === "click" && this instanceof Element) (this as Element).setAttribute("data-bsme-click", "1");
      return original.call(this, type, listener, options);
    };
  });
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
      await pageForRun.getByRole("button", { name: "Start Review session" }).click({ timeout: 15000 });
      await pageForRun.getByRole("button", { name: "End session" }).click({ timeout: 30000 });
      await pageForRun.locator(".study-summary").waitFor({ state: "visible", timeout: 30000 });
      break;
    case "lessons":
      await click('[data-sidebar-nav="curriculum"]');
      await pageForRun.locator("#view-curriculum").waitFor({ state: "visible", timeout: 15000 });
      await pageForRun.locator(".curriculum-study-module").first().waitFor({ state: "attached", timeout: 30000 });
      await pageForRun.evaluate(() => {
        document.querySelectorAll("#view-curriculum details").forEach(details => { (details as HTMLDetailsElement).open = true; });
      });
      await pageForRun.locator(".curriculum-study-module").first().click({ timeout: 15000 });
      await pageForRun.locator(".study-lesson").waitFor({ state: "visible", timeout: 30000 });
      await pageForRun.getByRole("button", { name: "Next part" }).click({ timeout: 15000 });
      await pageForRun.getByRole("button", { name: "Next part" }).click({ timeout: 15000 });
      await pageForRun.locator(".study-lesson-interactive").waitFor({ state: "visible", timeout: 15000 });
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

  const controlCandidates = await pageForRun.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea, [role=\"button\"]")].map(element => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const hidden = (element as HTMLElement).hidden || style.display === "none" || style.visibility === "hidden" || rect.width === 0 || rect.height === 0;
    const label = ((element.textContent ?? "").trim() || element.getAttribute("aria-label") || element.getAttribute("title") || (element as HTMLInputElement).value || element.getAttribute("placeholder") || "").trim();
    const enabled = !(element as HTMLButtonElement).disabled && element.getAttribute("aria-disabled") !== "true";
    const hasHandler = element.hasAttribute("data-bsme-click") || typeof (element as any).onclick === "function" || element.getAttribute("onclick") !== null || element.getAttribute("type") === "submit" || !!element.closest("form");
    const navigationTarget = element.getAttribute("href") || element.getAttribute("data-sidebar-nav") || element.getAttribute("data-nav") || element.getAttribute("data-view") || element.getAttribute("data-route") || null;
    const clickable = element.matches("button, [role=\"button\"]");
    return {
      hidden,
      display: style.display,
      visibility: style.visibility,
      width: rect.width,
      height: rect.height,
      label,
      enabled,
      hasHandler,
      navigationTarget,
      clickable
    };
  }));
  const visibleControls = filterVisibleTapTargets(controlCandidates).map(control => ({
    label: control.label,
    enabled: control.enabled,
    hasHandler: control.hasHandler,
    navigationTarget: control.navigationTarget,
    clickable: control.clickable
  }));
  const controlProblems = findControlProblems(visibleControls);
  for (const problem of controlProblems) {
    console.error(`${screen}: ${problem.kind} control: ${problem.label}`);
  }
  if (controlProblems.length > 0) {
    throw new Error(`${screen}: control problems: ${controlProblems.map(problem => problem.kind + " \"" + problem.label + "\"").join(", ")}`);
  }

  const dumpEntries = await pageForRun.evaluate(() => {
    const regions = ["header", "nav", "main", "aside", "footer"] as const;
    const regionOf = (el: Element): string => {
      for (const r of regions) {
        if (el.closest(r)) return r;
      }
      return "other";
    };
    const roleOf = (el: Element): string => {
      const r = el.getAttribute("role");
      if (r) return r;
      const tag = el.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) return "heading";
      if (tag === "button") return "button";
      if (tag === "a") return "link";
      if (tag === "input") return "textbox";
      if (tag === "select") return "combobox";
      if (tag === "textarea") return "textbox";
      if (tag === "nav") return "navigation";
      if (tag === "main") return "main";
      if (tag === "header") return "banner";
      if (tag === "footer") return "contentinfo";
      if (tag === "aside") return "complementary";
      return tag;
    };
    const nameOf = (el: Element): string => {
      const aria = el.getAttribute("aria-label");
      if (aria) return aria;
      const title = el.getAttribute("title");
      if (title) return title;
      const placeholder = el.getAttribute("placeholder");
      if (placeholder) return placeholder;
      if (el instanceof HTMLInputElement && el.value) return el.value;
      return (el.textContent ?? "").trim();
    };
    const headingLevel = (el: Element): number | null => {
      const m = el.tagName.toLowerCase().match(/^h([1-6])$/);
      if (m) return Number(m[1]);
      const ariaLevel = el.getAttribute("aria-level");
      if (ariaLevel) return Number(ariaLevel);
      return null;
    };
    const candidates = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6,button,a,input,select,textarea,[role]"));
    return candidates.map(el => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const hidden = (el as HTMLElement).hidden || style.display === "none" || style.visibility === "hidden" || rect.width === 0 || rect.height === 0;
      if (hidden) return null;
      const disabled = (el as HTMLButtonElement).disabled === true || el.getAttribute("aria-disabled") === "true";
      const hasHandler = el.hasAttribute("data-bsme-click") || typeof (el as any).onclick === "function" || el.getAttribute("onclick") !== null;
      const navigationTarget = el.getAttribute("href") || el.getAttribute("data-sidebar-nav") || el.getAttribute("data-nav") || el.getAttribute("data-view") || el.getAttribute("data-route");
      const inert = !disabled && !hasHandler && !navigationTarget && el.matches("button, [role=\"button\"]");
      return {
        region: regionOf(el),
        role: roleOf(el),
        name: nameOf(el),
        bbox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        fontSize: parseFloat(style.fontSize) || 0,
        headingLevel: headingLevel(el),
        disabled,
        inert,
        href: el.getAttribute("href")
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  });
  const dumpText = formatSeeDump(dumpEntries as any);
  const outDir = path.join(ROOT, "screenshots");
  fs.mkdirSync(outDir, { recursive: true });
  const dumpPath = path.join(outDir, `${screen}.txt`);
  fs.writeFileSync(dumpPath, dumpText);
  console.log(`dump saved: ${dumpPath}`);
  console.log(dumpText);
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

