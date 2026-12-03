import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const port = 4176;
const url = `http://127.0.0.1:${port}/`;
const topicId = "pv_thick_walled_cylinders";
const mcqBankId = "mcq_pipe_cns_01_psychrometrics";
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Pressure-unit browser fixture server did not start.");
}

async function waitForApp(page) {
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );
}

async function openStudySidebar(page) {
  await page.evaluate(() => {
    const drawer = document.getElementById("sidebar-drawer");
    if (window.matchMedia("(min-width: 769px)").matches) drawer?.classList.remove("collapsed");
    else drawer?.classList.add("open");
  });
}

async function closeStudySidebar(page) {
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
  await page.waitForFunction(() => {
    const drawer = document.getElementById("sidebar-drawer");
    return !drawer || (drawer.classList.contains("collapsed") && !drawer.classList.contains("open"));
  }, null, { timeout: 5000 });
  await page.waitForTimeout(250);
}

async function createStudyPage(viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    ...(viewport.isMobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || error.message));
  await page.addInitScript(() => {
    let state = 0x6d2b79f5;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openStudySidebar(page);
  await page.evaluate(({ topic, bank }) => {
    localStorage.clear();
    localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
    localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
  }, { topic: topicId, bank: mcqBankId });
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await waitForApp(page);
  await openStudySidebar(page);
  return { context, page, errors };
}

async function startProblemSession(page) {
  await openStudySidebar(page);
  const actions = page.locator("#study-activity-selector .study-topic-tag-actions button");
  await actions.filter({ hasText: "Clear" }).click();
  await page.locator('#study-activity-selector [data-activity-type="problem"]').click();
  await page.locator("#study-session-setup .study-rounds-select").selectOption("1");
  await page.locator("#study-session-setup .study-start").click();
  await closeStudySidebar(page);
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  for (const viewport of [
    { width: 1365, height: 900, isMobile: false },
    { width: 390, height: 844, isMobile: true }
  ]) {
    const { context, page, errors } = await createStudyPage(viewport);
    await startProblemSession(page);

    const pressureUnit = page.locator('.interactive-unit[data-var="p_i"]').first();
    await pressureUnit.waitFor({ state: "visible", timeout: 60000 });
    await pressureUnit.click();

    const converter = page.locator("#view-unit-card");
    await converter.waitFor({ state: "visible", timeout: 30000 });
    const value = await converter.locator(".uc-value").inputValue();
    if (value !== "1") throw new Error(`Converter did not start neutral at ${viewport.width}px: ${value}`);

    const clickedUnitText = (await pressureUnit.textContent()).trim();
    const originalSource = (await converter.locator(".uc-frac").first().innerText()).trim();
    const originalTarget = (await converter.locator(".uc-frac").nth(1).innerText()).trim();
    if (!/(Pa|psi|bar|atm|Torr)/i.test(originalSource)) {
      throw new Error(`Expected a pressure-unit converter for p_i, received ${JSON.stringify({ clickedUnitText, originalSource, originalTarget })}`);
    }
    const sourceSlot = converter.locator(".uc-frac").first().locator(".uc-slot").first();
    await sourceSlot.click();
    const dial = page.locator("#view-unit-dial");
    await dial.waitFor({ state: "visible", timeout: 30000 });

    const focusedOptions = dial.locator(".ud-slot.ud-focus .ud-opt");
    const optionLabels = (await focusedOptions.allTextContents()).map(value => value.trim());
    const expected = [
      "atm", "at", "Torr", "mmHg", "cmHg(0°C)", "cmHg", "ftHg",
      "inHg(32°F)", "inHg(60°F)", "inHg",
      "mmH2O(4°C)", "mmH2O", "cmH2O(4°C)", "cmH2O",
      "inH2O(4°C)", "inH2O(60°F)", "inH2O",
      "ftH2O(4°C)", "ftH2O", "mH2O",
      "dyn/cm^2", "pdl/ft^2", "kgf/cm^2"
    ];
    const missing = expected.filter(label => !optionLabels.some(option => option.replace(/\s+/g, "") === label.replace(/\s+/g, "")));
    if (missing.length) {
      throw new Error(`Pressure dial is missing registered forms at ${viewport.width}px: ${JSON.stringify({ missing, optionLabels, clickedUnitText, originalSource, originalTarget })}`);
    }

    const targetIndex = optionLabels.findIndex(label => label.replace(/\s+/g, "") === "inH2O");
    if (targetIndex < 0) throw new Error("inH2O is not selectable in the pressure unit dial.");
    const normalizeOption = value => value.replace(/\\s+/g, "");
    const focusedSlot = dial.locator(".ud-slot.ud-focus").first();
    const selectedText = (await focusedSlot.locator(".ud-sizer").textContent()).trim();
    let selectedIndex = optionLabels.findIndex(label => normalizeOption(label) === normalizeOption(selectedText));
    if (selectedIndex < 0) {
      const offsets = await focusedOptions.evaluateAll(options => options.map(option => {
        const match = option.style.transform.match(/translateX\\(([-0-9.]+)px\\)/);
        return match ? Math.abs(Number(match[1])) : Number.POSITIVE_INFINITY;
      }));
      selectedIndex = offsets.indexOf(Math.min(...offsets));
    }
    if (selectedIndex < 0) throw new Error(`Could not identify the selected pressure unit: ${JSON.stringify({ selectedText, optionLabels })}`);
    for (let attempt = 0; attempt < optionLabels.length + 2 && selectedIndex !== targetIndex; attempt++) {
      await page.keyboard.press(selectedIndex < targetIndex ? "ArrowRight" : "ArrowLeft");
      await page.waitForTimeout(100);
      const currentText = (await focusedSlot.locator(".ud-sizer").textContent()).trim();
      const currentIndex = optionLabels.findIndex(label => normalizeOption(label) === normalizeOption(currentText));
      if (currentIndex >= 0) selectedIndex = currentIndex;
    }
    const finalSelectedText = (await focusedSlot.locator(".ud-sizer").textContent()).trim();
    if (normalizeOption(finalSelectedText) !== normalizeOption(optionLabels[targetIndex])) {
      throw new Error(`Could not navigate the pressure dial to inH2O: ${JSON.stringify({ selectedText, finalSelectedText, selectedIndex, targetIndex, optionLabels })}`);
    }

    await page.keyboard.press("Enter");
    await dial.waitFor({ state: "detached", timeout: 30000 });
    const selectedSource = (await converter.locator(".uc-frac").first().innerText()).replace(/\s+/g, "");
    const result = Number((await converter.locator(".uc-result").textContent()).trim());
    if (!selectedSource.includes("inH2O") || !Number.isFinite(result) || result <= 0 || result === 1) {
      throw new Error(`Pressure conversion did not commit a valid inH2O conversion at ${viewport.width}px: ${JSON.stringify({ selectedSource, originalTarget, result })}`);
    }
    if (errors.length) throw new Error(`Browser page errors at ${viewport.width}px: ${JSON.stringify(errors)}`);

    console.log(JSON.stringify({
      check: "pressure-unit-dial-click-and-convert",
      viewport: viewport.width,
      source: selectedSource,
      target: originalTarget,
      result,
      options: optionLabels.length
    }));
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
