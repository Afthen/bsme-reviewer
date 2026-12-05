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
    if (server.exitCode !== null) throw new Error(`GitHub visual server exited with ${server.exitCode}`);
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("GitHub visual fixture server did not start.");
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

async function createPage(viewport, theme = "light", activityTypes = [], selectedTopicId = topicId, randomSeed = null) {
  const context = await browser.newContext({
    viewport: viewport.isMobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
    ...(viewport.isMobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || error.message));
  await page.addInitScript(({ topic, bank, themeMode, activityTypes, randomSeed }) => {
    localStorage.clear();
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
    localStorage.setItem("bsme.themeMode", themeMode);
    localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(activityTypes));
    if (Number.isSafeInteger(randomSeed)) {
      let state = randomSeed >>> 0;
      Math.random = () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      };
    }
  }, { topic: selectedTopicId, bank: mcqBankId, themeMode: theme, activityTypes, randomSeed });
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
    const modeGroup = document.querySelector("#study-activity-selector .study-modes-list");
    const modeChoices = [...document.querySelectorAll("#study-activity-selector .study-mode-choice")];
    const selectedChoices = modeChoices.filter(choice => choice.getAttribute("aria-checked") === "true");
    const selectedChoice = selectedChoices[0];
    const themeIcon = themeButton?.querySelector(".octicon");
    const selectedCheck = selectedChoice?.querySelector(".study-mode-choice-check-icon");
    const navList = document.querySelector(".primer-navlist");
    const breadcrumbs = document.querySelector(".primer-breadcrumbs");
    const tree = document.querySelector("#weight-bars-el [role='tree']");
    const mcqSubjectLabels = [...document.querySelectorAll("#weight-bars-el .topic-mastery-subject > .topic-mastery-row .topic-mastery-label")]
      .map(label => label.textContent.trim());
    const curriculumLabel = document.querySelector("#weight-bars-el .topic-mastery-label");
    const curriculumLabelStyle = curriculumLabel ? getComputedStyle(curriculumLabel) : null;
    const mcqPauseButton = document.getElementById("mcq-pause-btn");
    const mcqPauseIcon = mcqPauseButton?.querySelector(".octicon");
    const primaryButton = document.querySelector(".btn-primary");
    return {
      theme: document.documentElement.dataset.theme,
      masteryAccent: root.getPropertyValue("--mastery-accent").trim(),
      primerAccent: root.getPropertyValue("--fgColor-accent").trim(),
      font: body.fontFamily,
      background: body.backgroundColor,
      headerBackground: header.backgroundColor,
      headerMaterial: header.backdropFilter || header.webkitBackdropFilter,
      cardRadius: card ? getComputedStyle(card).borderRadius : null,
      buttonRadius: primaryButton ? getComputedStyle(primaryButton).borderRadius : null,
      themeToggleIconClass: themeIcon?.getAttribute("class") || null,
      themeToggleIconWidth: themeIcon ? getComputedStyle(themeIcon).width : null,
      themeToggleIconHeight: themeIcon ? getComputedStyle(themeIcon).height : null,
      modeChoiceCount: modeChoices.length,
      modeGroupDisplay: modeGroup ? getComputedStyle(modeGroup).display : null,
      modeGroupDirection: modeGroup ? getComputedStyle(modeGroup).flexDirection : null,
      modeGroupWrap: modeGroup ? getComputedStyle(modeGroup).flexWrap : null,
      modeChoiceRadius: selectedChoice ? getComputedStyle(selectedChoice).borderRadius : null,
      modeActionColor: document.querySelector("#study-activity-selector .study-modes-action")
        ? getComputedStyle(document.querySelector("#study-activity-selector .study-modes-action")).color : null,
      activeNavColor: document.querySelector('.primer-navlist-item[aria-current="page"]')
        ? getComputedStyle(document.querySelector('.primer-navlist-item[aria-current="page"]')).color : null,
      modeCheckboxCount: modeChoices.filter(choice => choice.getAttribute("role") === "checkbox").length,
      selectedModeCount: selectedChoices.length,
      selectedModeCheckmark: selectedCheck ? {
        className: selectedCheck.getAttribute("class"),
        display: getComputedStyle(selectedCheck).display,
        opacity: getComputedStyle(selectedCheck).opacity
      } : null,
      navListCount: navList?.querySelectorAll(".primer-navlist-item").length || 0,
      breadcrumbsCount: document.querySelectorAll(".primer-breadcrumbs").length,
      treeRole: tree?.getAttribute("role") || null,
      treeItemCount: tree?.querySelectorAll('[role="treeitem"]').length || 0,
      mcqSubjectLabels,
      curriculumLabelWhiteSpace: curriculumLabelStyle?.whiteSpace || null,
      curriculumLabelOverflow: curriculumLabelStyle?.overflow || null,
      curriculumLabelTextOverflow: curriculumLabelStyle?.textOverflow || null,
      curriculumLabelOverflowWrap: curriculumLabelStyle?.overflowWrap || null,
      mcqPauseIconClass: mcqPauseIcon?.getAttribute("class") || null,
      mcqPauseLabel: mcqPauseButton?.getAttribute("aria-label") || null,
      mcqPausePressed: mcqPauseButton?.getAttribute("aria-pressed") || null,
      hasLegacySessionBuilder: Boolean(document.querySelector("#study-session-setup, .study-session-setup, .study-setup-title, .study-rounds-select")) ||
        document.body.textContent.includes("Build your study session"),
      sidebarPosition: sidebar ? getComputedStyle(sidebar).position : null,
      sidebarWidth: sidebar ? Number.parseFloat(getComputedStyle(sidebar).width) : 0,
      viewportWidth: window.innerWidth,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  });
  const expectedAccent = getOklabMasteryColor(1);
  if (result.masteryAccent !== expectedAccent || result.primerAccent !== expectedAccent) {
    throw new Error(`${label}: Primer accent is not the canonical maximum-mastery color: ${JSON.stringify(result)}`);
  }
  if (!result.font.includes("Segoe UI")) throw new Error(`${label}: GitHub system font stack missing: ${result.font}`);
  if (result.theme !== label.split("-").at(-1)) {
    throw new Error(`${label}: expected theme ${label.split("-").at(-1)}, got ${result.theme}`);
  }
  if (result.headerBackground !== "rgb(37, 41, 46)" || result.headerMaterial !== "none") {
    throw new Error(`${label}: GitHub global header treatment missing: ${JSON.stringify(result)}`);
  }
  const expectedThemeIcon = result.theme === "dark" ? "octicon-moon" : "octicon-sun";
  if (!String(result.themeToggleIconClass).includes(expectedThemeIcon) ||
      result.themeToggleIconWidth !== "16px" || result.themeToggleIconHeight !== "16px") {
    throw new Error(`${label}: Primer appearance control is missing its local Octicon: ${JSON.stringify(result)}`);
  }
  if (!result.cardRadius || Number.parseFloat(result.cardRadius) > 8 ||
      !result.buttonRadius || Number.parseFloat(result.buttonRadius) > 8) {
    throw new Error(`${label}: Primer component radius contract missing: ${JSON.stringify(result)}`);
  }
  if (result.modeChoiceCount !== 4 || result.modeGroupDisplay !== "flex" ||
      result.modeGroupDirection !== "row" || result.modeGroupWrap !== "wrap" ||
      result.modeChoiceRadius !== "999px" || result.modeCheckboxCount !== 4 ||
      !result.modeActionColor || !result.activeNavColor) {
    throw new Error(`${label}: Study Modes do not use a Primer checkbox ActionList: ${JSON.stringify(result)}`);
  }
  if (result.hasLegacySessionBuilder) {
    throw new Error(`${label}: obsolete session-builder UI is still present.`);
  }
  if (label.startsWith("sidebar-") && result.selectedModeCount !== 1) {
    throw new Error(`${label}: the reference state must retain one independently selected mode: ${JSON.stringify(result)}`);
  }
  if (result.navListCount < 2 || result.breadcrumbsCount < 1 ||
      result.treeRole !== "tree" || result.treeItemCount < 1) {
    throw new Error(`${label}: Primer NavList, Breadcrumbs, or TreeView semantics are missing: ${JSON.stringify(result)}`);
  }
  if (!["Civil Service Exam", "Control Engineering", "PIPE-CNS"].every(subject =>
    result.mcqSubjectLabels.includes(subject))) {
    throw new Error(`${label}: repository MCQ subjects are missing from the unified curriculum tree: ${JSON.stringify(result.mcqSubjectLabels)}`);
  }
  if (result.curriculumLabelWhiteSpace !== "normal" ||
      result.curriculumLabelOverflow === "hidden" ||
      result.curriculumLabelTextOverflow !== "clip" ||
      result.curriculumLabelOverflowWrap !== "anywhere") {
    throw new Error(`${label}: curriculum labels are still clipped instead of wrapping: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-") && (!result.selectedModeCheckmark ||
      !String(result.selectedModeCheckmark.className).includes("octicon-check") ||
      result.selectedModeCheckmark.display === "none" || result.selectedModeCheckmark.opacity === "0")) {
    throw new Error(`${label}: selected Study Mode has no visible Octicon checkmark: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("mcq-") &&
      (!String(result.mcqPauseIconClass).includes("octicon-pause") ||
       result.mcqPauseLabel !== "Pause" || result.mcqPausePressed !== "false")) {
    throw new Error(`${label}: active MCQ pause control is missing its accessible Primer icon state: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-mobile") &&
      (result.sidebarPosition !== "fixed" || result.sidebarWidth < 280 || result.sidebarWidth >= result.viewportWidth - 16)) {
    throw new Error(`${label}: GitHub mobile navigation drawer sizing is incorrect: ${JSON.stringify(result)}`);
  }
  if (label.startsWith("sidebar-desktop") &&
      (result.sidebarPosition !== "relative" || result.sidebarWidth < 340 || result.sidebarWidth > 380)) {
    throw new Error(`${label}: persistent desktop navigation column sizing is incorrect: ${JSON.stringify(result)}`);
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
      const clear = page.locator("#study-activity-selector .study-modes-actions button").filter({ hasText: "Clear" });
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
    fs.mkdirSync("github-interface-artifacts", { recursive: true });
    await page.screenshot({
      path: `github-interface-artifacts/${label}.png`,
      fullPage: true
    });
    console.log(JSON.stringify({ check: "github-primer-interface", scenario, theme, ...report }));
  } finally {
    await context.close();
  }
}


async function verifyPrincipleApplicationInstance(viewport) {
  const { context, page, errors } = await createPage(
    viewport, "light", [], "powerplant_design_brayton_ideal", 0x5eed250
  );
  try {
    await closeSidebar(page);
    await page.waitForFunction(() =>
      Boolean(document.querySelector("#p-title")?.textContent.trim()) &&
      Boolean(document.querySelector("#p-solution-flow .solution-item")),
    null, { timeout: 60000 });

    let rendered = [];
    let attempts = 0;
    for (; attempts < 60; attempts++) {
      rendered = await page.evaluate(() => [...document.querySelectorAll(".solution-derivation-layers")].map(section => {
        const layers = [...section.querySelectorAll(".solution-derivation-layer")];
        const instanceLabel = section.parentElement?.querySelector(".solution-derivation-instance-label");
        return {
          labels: layers.map(layer => layer.querySelector(".solution-derivation-layer-label")?.textContent.trim()),
          equations: layers.map(layer => layer.querySelector(".solution-derivation-layer-equation")?.textContent.trim()),
          renderedMath: section.querySelectorAll(".katex").length,
          instanceLabel: instanceLabel?.textContent.trim() || null,
          instanceMath: section.parentElement?.querySelector(".solution-math-display")?.textContent.trim() || ""
        };
      }));
      if (rendered.length > 0) break;
      const next = page.locator("#btn-generate-next");
      if (await next.count() === 0 || await next.isDisabled()) break;
      await next.click();
      await page.waitForFunction(
        () => Boolean(document.querySelector("#p-solution-flow .solution-item")),
        null,
        { timeout: 10000 }
      );
    }

    if (rendered.length === 0) {
      throw new Error("No eligible Brayton derivation produced Principle/Application/Instance layers after deterministic generation attempts.");
    }
    const sample = rendered[0];
    if (sample.labels.join("|") !== "Principle|Application" ||
        !sample.equations[0] || !sample.equations[1] ||
        sample.equations[0] === sample.equations[1] ||
        sample.renderedMath < 2 ||
        sample.instanceLabel !== "Instance" ||
        !sample.instanceMath) {
      throw new Error("Principle/Application/Instance browser output is incomplete: " + JSON.stringify(sample));
    }
    if (errors.length) throw new Error("Derivation layer browser errors: " + errors.join("; "));

    fs.mkdirSync("github-interface-artifacts", { recursive: true });
    await page.screenshot({
      path: "github-interface-artifacts/derivation-layers-" + viewport.name + ".png",
      fullPage: true
    });
    console.log(JSON.stringify({
      check: "principle-application-instance",
      viewport: viewport.name,
      generationAttempts: attempts + 1,
      ...sample
    }));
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
    await verifyPrincipleApplicationInstance(viewport);
  }
  console.log("GitHub Primer and Principle/Application/Instance desktop/mobile browser checks passed.");
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
