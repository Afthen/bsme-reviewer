import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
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
            if (response.ok)
                return;
        }
        catch { }
        await delay(100);
    }
    throw new Error("Pressure-unit browser fixture server did not start.");
}
async function waitForApp(page) {
    await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
}
async function openStudySidebar(page) {
    const isOpen = await page.evaluate(() => {
        const drawer = document.getElementById("sidebar-drawer");
        return matchMedia("(min-width: 769px)").matches
            ? !drawer?.classList.contains("collapsed")
            : drawer?.classList.contains("open");
    });
    if (!isOpen)
        await page.locator("#btn-hamburger").click();
    await page.waitForFunction(() => {
        const drawer = document.getElementById("sidebar-drawer");
        const mobile = matchMedia("(max-width: 768px)").matches;
        return drawer?.getAttribute("aria-hidden") === "false" &&
            drawer.inert === false &&
            (!mobile || drawer.getAttribute("aria-modal") === "true");
    }, null, { timeout: 5000 });
}
async function closeStudySidebar(page) {
    const isOpen = await page.evaluate(() => {
        const drawer = document.getElementById("sidebar-drawer");
        return matchMedia("(min-width: 769px)").matches
            ? !drawer?.classList.contains("collapsed")
            : drawer?.classList.contains("open");
    });
    if (isOpen)
        await page.locator("#btn-close-sidebar").click();
    await page.waitForFunction(() => {
        const drawer = document.getElementById("sidebar-drawer");
        return drawer?.getAttribute("aria-hidden") === "true" && drawer.inert === true;
    }, null, { timeout: 5000 });
    await page.waitForTimeout(250);
}
async function createStudyPage(viewport, randomSeed = 0x6d2b79f5) {
    const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        ...(viewport.isMobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    await page.addInitScript(seed => {
        let state = seed >>> 0;
        Math.random = () => {
            state = (state * 1664525 + 1013904223) >>> 0;
            return state / 4294967296;
        };
    }, randomSeed);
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
    const actions = page.locator("#study-activity-selector .study-modes-actions button");
    await actions.filter({ hasText: "Clear" }).click();
    await page.locator('#study-activity-selector [data-activity-type="problem"]').click();
    await closeStudySidebar(page);
    const start = page.locator("#view-study .study-launcher-start");
    await start.waitFor({ state: "visible", timeout: 10000 });
    await start.click();
    await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
}
async function createStudyProblemWithPressureGiven(viewport) {
    const attempts = 32;
    const rejected = [];
    for (let attempt = 0; attempt < attempts; attempt++) {
        const seed = (0x6d2b79f5 + Math.imul(attempt, 0x9e3779b9)) >>> 0;
        const { context, page, errors } = await createStudyPage(viewport, seed);
        await startProblemSession(page);
        const pressureUnit = page.locator('.interactive-unit[data-var="p_i"]').first();
        if (await pressureUnit.isVisible().catch(() => false)) {
            const problemTitle = (await page.locator("#view-problem #p-title").textContent() || "").trim();
            return { context, page, errors, pressureUnit, seed, problemTitle };
        }
        const problemTitle = (await page.locator("#view-problem #p-title").textContent().catch(() => null) || "(unknown)").trim();
        rejected.push({ seed, problemTitle });
        await context.close();
    }
    throw new Error(`Could not generate a thick-wall problem with p_i as a visible given after ${attempts} deterministic seeds: ${JSON.stringify(rejected)}`);
}
const pressurePaPerUnit = Object.freeze({
    pa: 1, "n/m2": 1, "kn/m2": 1000, kpa: 1000, mpa: 1e6, bar: 100000,
    atm: 101325, at: 98066.5, torr: 101325 / 760, mmhg: 133.3224,
    "cmhg(0°c)": 1333.22, cmhg: 1333.224, fthg: 40636.66,
    "inhg(32°f)": 3386.38, "inhg(60°f)": 3376.85, inhg: 3386.389,
    "mmh2o(4°c)": 9.80638, mmh2o: 9.80665,
    "cmh2o(4°c)": 98.0638, cmh2o: 98.0665,
    "inh2o(4°c)": 249.082, "inh2o(60°f)": 248.84, inh2o: 249.0889,
    "fth2o(4°c)": 2988.98, fth2o: 2989.067, mh2o: 9806.65,
    "dyn/cm2": 0.1, "pdl/ft2": 1.48816394357, "kgf/cm2": 98066.5,
    psi: 6894.757293168, "lbf/in2": 6894.757293168, lbfin2: 6894.757293168, klbfin2: 6894757.293168, psf: 47.8802589803,
    "lbf/ft2": 47.8802589803
});
function normalizedPressureUnit(value) {
    return value.replace(/\s/g, "").replaceAll("²", "2").replaceAll("^", "").replaceAll("_", "").toLowerCase();
}
try {
    await waitForServer();
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const viewport of [
        { width: 1365, height: 900, isMobile: false },
        { width: 390, height: 844, isMobile: true }
    ]) {
        const { context, page, errors, pressureUnit, seed, problemTitle } = await createStudyProblemWithPressureGiven(viewport);
        await pressureUnit.click();
        const converter = page.locator("#view-unit-card");
        await converter.waitFor({ state: "visible", timeout: 30000 });
        const value = await converter.locator(".uc-value").inputValue();
        if (value !== "1")
            throw new Error(`Converter did not start neutral at ${viewport.width}px: ${value}`);
        const clickedUnitText = (await pressureUnit.textContent()).trim();
        const originalSource = (await converter.locator(".uc-frac").first().innerText()).trim();
        const originalTarget = (await converter.locator(".uc-frac").nth(1).innerText()).trim();
        if (!/(Pa|psi|bar|atm|Torr|klbf)/i.test(originalSource)) {
            throw new Error(`Expected a pressure-unit converter for p_i, received ${JSON.stringify({ clickedUnitText, originalSource, originalTarget })}`);
        }
        const sourceSlot = converter.locator(".uc-frac").first().locator(".uc-slot").first();
        await sourceSlot.click();
        const dial = page.locator("#view-unit-dial");
        await dial.waitFor({ state: "visible", timeout: 30000 });
        const focusedOptions = dial.locator(".ud-slot.ud-focus .ud-opt");
        const optionLabels = (await focusedOptions.allTextContents()).map(value => value.trim());
        // The focused chip is the pressure numerator (force), so its horizontal
        // variants must be force units. Pressure presets belong to whole-side forms,
        // not to a dimensionally different numerator slot.
        const expected = ["lbf", "klbf"];
        const missing = expected.filter(label => !optionLabels.some(option => option.replace(/\s+/g, "") === label));
        if (missing.length) {
            throw new Error(`Pressure numerator dial is missing registered force forms at ${viewport.width}px: ${JSON.stringify({ missing, optionLabels, clickedUnitText, originalSource, originalTarget })}`);
        }
        const targetIndex = optionLabels.findIndex(label => label.replace(/\s+/g, "") === "lbf");
        if (targetIndex < 0)
            throw new Error("lbf is not selectable in the pressure numerator dial.");
        const normalizeOption = value => value.replace(/\s+/g, "");
        const readSelectedIndex = async () => focusedOptions.evaluateAll(options => {
            const slot = options[0]?.parentElement;
            if (!slot)
                return -1;
            const slotRect = slot.getBoundingClientRect();
            const centerX = slotRect.left + slotRect.width / 2;
            let selected = -1;
            let nearest = Infinity;
            options.forEach((option, index) => {
                if (getComputedStyle(option).display === "none")
                    return;
                const rect = option.getBoundingClientRect();
                const distance = Math.abs(rect.left + rect.width / 2 - centerX);
                if (distance < nearest) {
                    nearest = distance;
                    selected = index;
                }
            });
            return selected;
        });
        let selectedIndex = await readSelectedIndex();
        if (selectedIndex < 0)
            throw new Error("Could not identify the selected pressure unit.");
        const dialBounds = await dial.boundingBox();
        if (!dialBounds)
            throw new Error("Pressure unit dial has no visible bounds.");
        await page.mouse.move(dialBounds.x + dialBounds.width / 2, dialBounds.y + dialBounds.height / 2);
        for (let attempt = 0; attempt < optionLabels.length + 2 && selectedIndex !== targetIndex; attempt++) {
            await page.mouse.wheel(selectedIndex > targetIndex ? -90 : 90, 0);
            await page.waitForTimeout(320);
            const nextIndex = await readSelectedIndex();
            if (nextIndex >= 0)
                selectedIndex = nextIndex;
        }
        const finalSelectedText = optionLabels[selectedIndex] || "";
        if (normalizeOption(finalSelectedText) !== normalizeOption(optionLabels[targetIndex])) {
            throw new Error(`Could not navigate the pressure numerator dial to lbf: ${JSON.stringify({ finalSelectedText, selectedIndex, targetIndex, optionLabels })}`);
        }
        await page.keyboard.press("Enter");
        await dial.waitFor({ state: "detached", timeout: 30000 });
        const selectedSource = (await converter.locator(".uc-frac").first().innerText()).replace(/\s+/g, "");
        const result = Number((await converter.locator(".uc-result").textContent()).trim());
        const sourceUnitKey = normalizedPressureUnit(selectedSource);
        const targetUnitKey = normalizedPressureUnit(originalTarget);
        if (sourceUnitKey !== "lbfin2" || !Number.isFinite(result) || result <= 0 || result === 1) {
            throw new Error(`Pressure conversion did not commit the expected lbf/in² numerator conversion at ${viewport.width}px: ${JSON.stringify({ sourceUnitKey, targetUnitKey, selectedSource, originalTarget, result })}`);
        }
        const sourcePaPerUnit = pressurePaPerUnit[sourceUnitKey];
        const targetPaPerUnit = pressurePaPerUnit[targetUnitKey];
        if (!Number.isFinite(sourcePaPerUnit) || !Number.isFinite(targetPaPerUnit)) {
            throw new Error(`Independent pressure oracle has no published factor for source/target units [${sourceUnitKey}] / [${targetUnitKey}]`);
        }
        const expectedResult = sourcePaPerUnit / targetPaPerUnit;
        const relativeError = Math.abs(result - expectedResult) / Math.max(Math.abs(expectedResult), Number.MIN_VALUE);
        if (relativeError > 1e-4) {
            throw new Error(`Pressure conversion disagrees with independent NIST-style factor oracle: ${JSON.stringify({ source: selectedSource, target: originalTarget, result, expectedResult, relativeError })}`);
        }
        if (errors.length)
            throw new Error(`Browser page errors at ${viewport.width}px: ${JSON.stringify(errors)}`);
        console.log(JSON.stringify({
            check: "pressure-unit-dial-click-and-convert",
            viewport: viewport.width,
            seed,
            problemTitle,
            variable: await pressureUnit.getAttribute("data-var"),
            source: selectedSource,
            target: originalTarget,
            result,
            independentExpectedResult: expectedResult,
            relativeError,
            options: optionLabels.length
        }));
        await context.close();
    }
}
finally {
    await browser?.close();
    server.kill("SIGTERM");
}
