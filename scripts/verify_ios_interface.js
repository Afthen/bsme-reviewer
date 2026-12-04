import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { getOklabMasteryColor } from "../src/ui/mastery_colors.js";

const port = 4177;
const url = `http://127.0.0.1:${port}/`;
const topicId = "shafting_rigidity_deflection";
const mcqBankId = "mcq_pipe_cns_01_psychrometrics";
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(`iOS visual server exited with ${server.exitCode}`);
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("iOS visual fixture server did not start.");
}

async function waitForApp(page) {
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );
}

async function openSidebar(page) {
  await page.evaluate(() => {
    const drawer = document.getElementById("sidebar-drawer");
    if (window.matchMedia("(min-width: 769px)").matches) drawer?.classList.remove("collapsed");
    else drawer?.classList.add("open");
  });
  await page.locator("#study-activity-selector").waitFor({ state: "visible", timeout: 10000 });
}

async function closeSidebar(page) {
  await page.evaluate(() => {
    const drawer = document.getElementById("sidebar-drawer");
    const overlay = document.getElementById("sidebar-overlay");
    if (!drawer) return;
    if (window.matchMedia("(min-width: 769px)").matches) {
      drawer.classList.add("collapsed");
      drawer.classList.remove("open");
    } else {
      drawer.classList.remove("open");
      drawer.classList.add("collapsed");
    }
    overlay?.classList.remove("active");
  });
  await page.waitForTimeout(250);
}

async function createPage(viewport, theme = "light", activityTypes = []) {
  const context = await browser.newContext({
    viewport: viewport.isMobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
    ...(viewport.isMobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || error.message));
  await page.addInitScript(({ topic, bank, themeMode, activityTypes }) => {
    localStorage.clear();
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
    localStorage.setItem("bsme.themeMode", themeMode);
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(activityTypes));
  }, { topic: topicId, bank: mcqBankId, themeMode: theme, activityTypes });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openSidebar(page);
  return { context, page, errors };
}

async function assertPlatformStyles(page, viewport, label, errors) {
  const result = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const header = getComputedStyle(document.querySelector("body > header"));
    const card = document.querySelector("#view-problem .problem-header") ||
      document.querySelector("#view-mcq .mcq-container") ||
      document.querySelector(".equation-selection-activity") ||
      document.querySelector(".unit-conversion-activity");
    const themeButton = document.getElementById("theme-toggle");
    const sidebar = document.getElementById("sidebar-drawer");
    const modeGroup = document.querySelector("#study-activity-selector .study-topic-tags");
    const modeRows = [...document.querySelectorAll("#study-activity-selector .study-topic-tag")];
    const selectedRows = modeRows.filter(row => row.getAttribute("aria-pressed") === "true");
    const selectedRow = selectedRows[0];
    return {
      theme: document.documentElement.dataset.theme,
      masteryAccent: root.getPropertyValue("--mastery-accent").trim(),
      font: body.fontFamily,
      background: body.backgroundColor,
      headerMaterial: header.backdropFilter || header.webkitBackdropFilter,
      cardRadius: card ? getComputedStyle(card).borderRadius : null,
      themeToggleFontSize: themeButton ? getComputedStyle(themeButton).fontSize : null,
      themeToggleGlyph: themeButton ? getComputedStyle(themeButton, "::before").content : null,
      modeRowCount: modeRows.length,
      modeGroupDirection: modeGroup ? getComputedStyle(modeGroup).flexDirection : null,
      modeRowMinHeights: modeRows.map(row => Number.parseFloat(getComputedStyle(row).minHeight) || 0),
      modeSwitchCount: modeRows.filter(row => row.getAttribute("role") === "switch").length,
      selectedModeCount: selectedRows.length,
      selectedModeCheckmark: selectedRow ? getComputedStyle(selectedRow, "::after").content : null,
      hasLegacySessionBuilder: Boolean(document.querySelector("#study-session-setup, .study-session-setup, .study-setup-title, .study-rounds-select")) ||
        document.body.textContent.includes("Build your study session"),
      sidebarPosition: sidebar ? getComputedStyle(sidebar).position : null,
      sidebarWidth: sidebar ? Number.parseFloat(getComputedStyle(sidebar).width) : 0,
      viewportWidth: window.innerWidth,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  });
  const expectedAccent = getOklabMasteryColor(1);
  if (result.masteryAccent !== expectedAccent) throw new Error(`${label}: maximum-mastery accent token missing: ${JSON.stringify(result)}`);
  if (!result.font.includes("system-ui")) throw new Error(`${label}: system UI font stack missing: ${result.font}`);
  if (result.theme !== label.split("-").at(-1)) {
    throw new Error(`${label}: expected theme ${label.split("-").at(-1)}, got ${result.theme}`);
  }
  if (result.themeToggleFontSize !== "0px" || !String(result.themeToggleGlyph).includes("◐")) {
    throw new Error(`${label}: theme toolbar utility is not icon-only: ${JSON.stringify(result)}`);
  }
  if (result.modeRowCount < 1 || result.modeGroupDirection !== "column" ||
      result.modeRowMinHeights.some(height => height < 44) || result.modeSwitchCount !== 0) {
    throw new Error(`${label}: Study Modes do not match the grouped multi-select row contract: ${JSON.stringify(result)}`);
  }
  if (result.hasLegacySessionBuilder) {
    throw new Error(`${label}: obsolete session-builder UI is still present.`);
  }
  if (label.startsWith("sidebar-") && result.selectedModeCount !== 1) {
    throw new Error(`${label}: the reference state must retain one independently selected mode: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-") && !String(result.selectedModeCheckmark).includes("✓")) {
    throw new Error(`${label}: selected Study Mode has no trailing checkmark: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-mobile") &&
      (result.sidebarPosition !== "fixed" || result.sidebarWidth < result.viewportWidth - 1)) {
    throw new Error(`${label}: iPhone curriculum navigation is not full-screen: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-desktop") && result.sidebarWidth < 300) {
    throw new Error(`${label}: iPad split-view sidebar width is too narrow: ${JSON.stringify(result)}`);
  }
  if (result.horizontalOverflow) throw new Error(`${label}: page has horizontal overflow.`);
  if (errors.length) throw new Error(`${label}: browser errors ${errors.join("; ")}`);
  return { viewport: viewport.name, ...result };
}

async function capture(viewport, scenario, theme = "light") {
  const { context, page, errors } = await createPage(viewport, theme, scenario === "sidebar" ? ["problem"] : []);
  try {
    if (scenario === "sidebar") {
      await page.waitForTimeout(250);
    } else {
      const clear = page.locator("#study-activity-selector .study-topic-tag-actions button").filter({ hasText: "Clear" });
      await clear.click();
      await page.locator(`#study-activity-selector [data-activity-type="${scenario}"]`).click();
      await closeSidebar(page);
      const start = page.locator(`#view-study .study-launcher-item[data-activity-type="${scenario}"] .study-launcher-start`);
      await start.waitFor({ state: "visible", timeout: 10000 });
      await start.click();
      const readySelectors = {
        problem: "#view-problem #p-title",
        mcq: "#mcq-stage .mcq-option-btn",
        "equation-selection": "#view-study .equation-selection-choice",
        "unit-conversion": "#view-study .unit-conversion-answer-input"
      };
      await page.locator(readySelectors[scenario]).first().waitFor({ state: "visible", timeout: 60000 });
      await page.waitForTimeout(300);
    }
    const label = `${scenario}-${viewport.name}-${theme}`;
    const report = await assertPlatformStyles(page, viewport, label, errors);
    fs.mkdirSync("ios-interface-artifacts", { recursive: true });
    await page.screenshot({
      path: `ios-interface-artifacts/${label}.png`,
      fullPage: true
    });
    console.log(JSON.stringify({ check: "ios-interface-visual", scenario, theme, ...report }));
  } finally {
    await context.close();
  }
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  for (const viewport of [
    { name: "desktop", isMobile: false },
    { name: "mobile", isMobile: true }
  ]) {
    for (const scenario of ["sidebar", "problem", "mcq", "equation-selection", "unit-conversion"]) {
      await capture(viewport, scenario, "light");
    }
    await capture(viewport, "problem", "dark");
  }
  console.log("iOS interface desktop/mobile visual checks passed.");
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
