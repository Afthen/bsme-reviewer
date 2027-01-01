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

async function openHome(
  extraStorage: Record<string, string> = {},
  viewport: { width: number; height: number } = { width: 390, height: 844 },
  reducedMotion: "reduce" | "no-preference" = "no-preference"
) {
  let browser: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { browser = await chromium.launch({ args: ["--disable-gpu", "--no-sandbox"] }); break; }
    catch (error) { if (attempt === 2) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  const context = await browser.newContext({ viewport, reducedMotion, isMobile: viewport.width <= 420, hasTouch: viewport.width <= 420 });
  const page = await context.newPage();
  await page.addInitScript((seed: Record<string, string>) => {
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify(["shafting_rigidity_deflection"]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify(["mcq_pipe_cns_01_psychrometrics"]));
    localStorage.setItem("bsme.themeMode", "light");
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify([]));
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
  }, extraStorage);
  const port = (server.address() as { port: number }).port;
  await new Promise(resolve => setTimeout(resolve, 100));
  await page.goto("http://127.0.0.1:" + port + "/");
  await page.waitForTimeout(1000);
  return { browser, context, page };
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

it("first view shows target, mastery state, one next action, and collapsed secondary panels", async () => {
  const { browser, page } = await openHome();
  try {
    await page.locator(".study-home-target-title").waitFor({ state: "visible", timeout: 10000 });
    assert.match((await page.locator(".study-home-target-title").textContent()) ?? "", /Lateral Rigidity|No study target/);
    await page.locator(".study-home-next-action").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".study-home-mastery").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".study-home-mastery-state").waitFor({ state: "visible", timeout: 10000 });
    await page.locator(".study-launcher-goal").waitFor({ state: "visible", timeout: 10000 });
    const goalText = (await page.locator(".study-launcher-goal").textContent()) ?? "";
    assert.match(goalText, /Study goal:/);
    assert.match(goalText, /Expected length: 10 questions/);
    const detailsState = await page.evaluate(() => ({
      flowOpen: document.querySelector(".study-flow-details")?.hasAttribute("open") ?? true,
      sessionsOpen: document.querySelector(".study-home-sessions-details")?.hasAttribute("open") ?? true
    }));
    assert.deepEqual(detailsState, { flowOpen: false, sessionsOpen: false });
    const enabledPrimaryActions = await page.locator("#view-study .btn-primary:not([disabled])").count();
    assert.equal(enabledPrimaryActions, 1, "the first view must offer one enabled next action");
    await page.locator(".study-launcher-change-scope").click();
    await page.waitForFunction(() => document.getElementById("btn-hamburger")?.getAttribute("aria-expanded") === "true", null, { timeout: 10000 });
    assert.equal(await page.locator('[data-sidebar-nav="topics"]').getAttribute("aria-current"), "page");
  } finally {
    await browser.close();
  }
});

for (const width of [390, 320]) {
  it(`first view stacks vertically and keeps focus order aligned at ${width}px`, async () => {
    const { browser, page } = await openHome({ "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]) }, { width, height: 844 });
    try {
      await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
      const layout = await page.evaluate(() => {
        const visible = (element: Element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
        };
        const selectors = [
          ".study-home-target",
          ".study-home-mastery-section",
          ".study-flow-details",
          ".study-home-sessions-details",
          ".study-launcher-mode-section",
          ".study-launcher-list",
          ".study-launcher-session-controls"
        ];
        const blocks = selectors.map(selector => {
          const element = document.querySelector(`#view-study ${selector}`);
          if (!element) throw new Error(`Missing first-view block ${selector}`);
          const rect = element.getBoundingClientRect();
          return { selector, top: rect.top, left: rect.left };
        });
        const focusables = [...document.querySelectorAll("#view-study button, #view-study input, #view-study select, #view-study textarea, #view-study a[href], #view-study summary")]
          .filter(visible)
          .map(element => {
            const rect = element.getBoundingClientRect();
            const name = (element.getAttribute("aria-label") || element.getAttribute("title") || element.textContent || "").trim();
            const style = getComputedStyle(element);
            return { name, top: rect.top, left: rect.left, tag: element.tagName, fontSize: Number.parseFloat(style.fontSize) };
          });
        const start = document.querySelector("#view-study .study-launcher-start");
        if (!start) throw new Error("Missing start control");
        const startRect = start.getBoundingClientRect();
        const bodyStyle = getComputedStyle(document.body);
        const readable = [".study-home-next-action", ".study-launcher-goal", ".study-launcher-scope-summary", ".study-home-mastery"]
          .map(selector => {
            const element = document.querySelector(`#view-study ${selector}`);
            if (!element) throw new Error(`Missing readable sample ${selector}`);
            return { selector, fontSize: Number.parseFloat(getComputedStyle(element).fontSize) };
          });
        return {
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          blocks,
          focusables,
          start: { width: startRect.width, height: startRect.height },
          viewportWidth: window.innerWidth,
          bodyFontSize: Number.parseFloat(bodyStyle.fontSize),
          readable
        };
      });
      assert.equal(layout.horizontalOverflow, false, "first view must not overflow horizontally");
      for (let index = 1; index < layout.blocks.length; index++) {
        assert.ok(layout.blocks[index].top >= layout.blocks[index - 1].top,
          `${layout.blocks[index].selector} must stack below ${layout.blocks[index - 1].selector}`);
      }
      assert.ok(layout.start.width >= layout.viewportWidth - 96, `start control width ${layout.start.width} is too narrow`);
      assert.ok(layout.start.height >= 44, `start control height ${layout.start.height} is below the 44px touch target`);
      for (const item of layout.readable as Array<{ selector: string; fontSize: number }>) {
        assert.ok(item.fontSize >= 12, `${item.selector} text is too small (${item.fontSize}px)`);
      }
      assert.ok((layout.focusables as Array<{ name: string }>).every(item => item.name.length > 0), "every first-view control needs an accessible name");
      for (let index = 1; index < layout.focusables.length; index++) {
        const previous = layout.focusables[index - 1];
        const current = layout.focusables[index];
        assert.ok(current.top > previous.top || (Math.abs(current.top - previous.top) < 1 && current.left >= previous.left),
          `focus order must follow visual order: ${previous.name} then ${current.name}`);
      }
    } finally {
      await browser.close();
    }
  });
}

for (const theme of ["light", "dark"] as const) {
  it(`first view keeps WCAG AA contrast and reduced motion (${theme})`, async () => {
    const { browser, page } = await openHome({
      "bsme.studyActivityTypes.v1": JSON.stringify(["problem"]),
      "bsme.themeMode": theme
    }, { width: 390, height: 844 }, "reduce");
    try {
      await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
      const result = await page.evaluate(() => {
        const parseRgb = (value: string) => {
          const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (!match) throw new Error("Unsupported color format: " + value);
          return [Number(match[1]), Number(match[2]), Number(match[3])];
        };
        const luminance = (rgb: number[]) => {
          const channels = rgb.map(channel => {
            const scaled = channel / 255;
            return scaled <= 0.03928 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
        };
        const contrast = (foreground: string, background: string) => {
          const first = luminance(parseRgb(foreground));
          const second = luminance(parseRgb(background));
          const lighter = Math.max(first, second);
          const darker = Math.min(first, second);
          return (lighter + 0.05) / (darker + 0.05);
        };
        const styleOf = (selector: string) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error("Missing style sample " + selector);
          return getComputedStyle(element);
        };
        const background = styleOf("#view-study .study-home-target").backgroundColor;
        const samples = [".study-home-target-title", ".study-home-next-action", ".study-home-mastery-state", ".study-launcher-goal", ".study-launcher-scope-summary", ".study-launcher-change-scope"]
          .map(selector => {
            const element = document.querySelector(`#view-study ${selector}`);
            if (!element) throw new Error("Missing contrast sample " + selector);
            return { selector, ratio: contrast(getComputedStyle(element).color, background) };
          });
        const startStyle = styleOf("#view-study .study-launcher-start");
        const panelStyle = styleOf("#view-study");
        const seconds = (value: string) => Number.parseFloat(value) || 0;
        return {
          theme: document.documentElement.dataset.theme,
          samples,
          startTransitionSeconds: Math.max(...startStyle.transitionDuration.split(",").map(seconds)),
          panelAnimationSeconds: Math.max(...panelStyle.animationDuration.split(",").map(seconds))
        };
      });
      assert.equal(result.theme, theme);
      for (const sample of result.samples) {
        assert.ok(sample.ratio >= 4.5, `${sample.selector} contrast ${sample.ratio.toFixed(2)} is below WCAG AA 4.5`);
      }
      assert.ok(result.startTransitionSeconds <= 0.001, `reduced motion left a ${result.startTransitionSeconds}s transition`);
      assert.ok(result.panelAnimationSeconds <= 0.001, `reduced motion left a ${result.panelAnimationSeconds}s animation`);
    } finally {
      await browser.close();
    }
  });
}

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
    await page.locator("#view-study .study-launcher-start").waitFor({ state: "visible", timeout: 15000 });
    const activePanel = await page.evaluate(() =>
      document.getElementById("view-study")?.classList.contains("active")
    );
    assert.equal(activePanel, true, "Back to study must return to the Study panel");
  } finally {
    await browser.close();
  }
});
