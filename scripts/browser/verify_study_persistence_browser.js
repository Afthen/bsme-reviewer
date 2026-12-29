import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
import { loadTopic } from "../../src/topics/index.js";
import { buildProblemStatement } from "../../src/core/problem/problem_statement.js";
const port = 4175;
const url = `http://127.0.0.1:${port}/`;
const topicId = "shafting_rigidity_deflection";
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
    throw new Error("Study persistence browser fixture server did not start.");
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
        const overlay = document.getElementById("sidebar-overlay");
        const mobile = window.matchMedia("(max-width: 768px)").matches;
        return drawer?.getAttribute("aria-hidden") === "false" &&
            drawer.inert === false &&
            (!mobile || (drawer.getAttribute("aria-modal") === "true" && overlay?.classList.contains("active")));
    }, null, { timeout: 5000 });
}
async function closeStudySidebar(page) {
    await page.locator("#btn-close-sidebar").click();
    await page.waitForFunction(() => {
        const drawer = document.getElementById("sidebar-drawer");
        const overlay = document.getElementById("sidebar-overlay");
        return drawer?.getAttribute("aria-hidden") === "true" &&
            drawer.inert === true &&
            !drawer.classList.contains("open") &&
            !overlay?.classList.contains("active");
    }, null, { timeout: 5000 });
    await page.waitForTimeout(250);
}
async function createStudyPage({ mobile = false, selectedTopicId = topicId, width = null } = {}) {
    const context = await browser.newContext({
        viewport: {
            width: Number.isSafeInteger(width) ? width : (mobile ? 390 : 1365),
            height: mobile ? 844 : 900
        },
        ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    // Keep generated scenarios reproducible across CI runs so equation-path
    // regressions are not confused with random fixture changes.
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
    // Seed once after the first boot. An init script would run on every reload
    // and overwrite the very preference/session state this suite is verifying.
    await page.evaluate(({ topicId: topic, bankId: bank }) => {
        localStorage.clear();
        localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topic]));
        localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([bank]));
    }, { topicId: selectedTopicId, bankId: mcqBankId });
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await openStudySidebar(page);
    return { context, page, errors };
}
async function startRecipe(page, recipe) {
    await openStudySidebar(page);
    const activityMap = {
        "problem-focus": "problem",
        "mcq-focus": "mcq",
        "equation-selection": "equation-selection",
        "unit-conversion": "unit-conversion"
    };
    const type = activityMap[recipe] || recipe;
    const actions = page.locator("#study-activity-selector .study-modes-actions button");
    await actions.filter({ hasText: "Clear" }).click();
    await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
    await closeStudySidebar(page);
    await page.locator("#view-study .study-launcher-start").click();
}
async function resumeAfterRefresh(page) {
    await page.reload({ waitUntil: "load", timeout: 60000 });
    await waitForApp(page);
    await page.waitForFunction(() => {
        let session = null;
        try {
            session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
        }
        catch { }
        const bar = document.querySelector("#study-session-bar");
        return session?.status === "active" && Boolean(bar && !bar.hidden) &&
            !document.querySelector("#view-study .study-resume-button");
    }, null, { timeout: 30000 });
}
try {
    await waitForServer();
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    // Study Modes are independent persistent toggles; selected modes appear as direct launch options.
    {
        const { context, page, errors } = await createStudyPage();
        const headerTabs = await page.locator("#app-mode-switch").count();
        const modeNames = await page.locator("#study-activity-selector [data-activity-type]").evaluateAll(buttons => buttons.map(button => button.dataset.activityType));
        if (headerTabs !== 0 ||
            modeNames.join(",") !== "problem,mcq,equation-selection,unit-conversion") {
            throw new Error("Study Modes did not replace the top-level tabs: " + JSON.stringify({ headerTabs, modeNames }));
        }
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["problem", "mcq"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await openStudySidebar(page);
        for (let depth = 0; depth < 100; depth++) {
            const collapsed = page.locator('#weight-bars-el .topic-mastery-disclosure[aria-expanded="false"]');
            if (!(await collapsed.count()))
                break;
            await collapsed.first().click();
        }
        const curriculumLeaves = await page.evaluate(({ topic, bank }) => {
            const tree = document.getElementById("weight-bars-el");
            const nodes = [...(tree?.querySelectorAll(".topic-mastery-node") || [])];
            const topicLeaf = nodes.find(node => node.dataset.topicId === topic);
            const mcqLeaf = nodes.find(node => node.dataset.mcqId === bank);
            return {
                treeExists: Boolean(tree),
                nodeCount: nodes.length,
                topicIds: nodes.filter(node => node.dataset.nodeType === "topic").map(node => node.dataset.topicId).slice(0, 15),
                mcqIds: nodes.filter(node => node.dataset.nodeType === "mcq-set").map(node => node.dataset.mcqId).slice(0, 15),
                storedTopics: JSON.parse(localStorage.getItem("bsme.selectedTopicIds") || "[]"),
                storedMcqs: JSON.parse(localStorage.getItem("bsme.selectedMcqIds") || "[]"),
                oneTree: Boolean(topicLeaf && mcqLeaf),
                topicSelected: topicLeaf?.querySelector(".topic-mastery-checkbox")?.checked ?? false,
                mcqSelected: mcqLeaf?.querySelector(".topic-mastery-checkbox")?.checked ?? false
            };
        }, { topic: topicId, bank: mcqBankId });
        if (!curriculumLeaves.oneTree || !curriculumLeaves.topicSelected || !curriculumLeaves.mcqSelected) {
            throw new Error("Generated topics and MCQ banks did not restore inside one selected curriculum tree: " + JSON.stringify(curriculumLeaves));
        }
        const uiContract = await page.evaluate(() => {
            const selector = document.getElementById("study-activity-selector");
            const labels = [...(selector?.querySelectorAll(".study-mode-choice-label") || [])].map(label => ({
                whiteSpace: getComputedStyle(label).whiteSpace,
                height: label.clientHeight,
                scrollHeight: label.scrollHeight,
                lineHeight: Number.parseFloat(getComputedStyle(label).lineHeight) || 0
            }));
            const details = [...(selector?.querySelectorAll(".study-mode-choice-detail") || [])].map(detail => ({
                whiteSpace: getComputedStyle(detail).whiteSpace,
                height: detail.clientHeight,
                scrollHeight: detail.scrollHeight
            }));
            const firstChip = selector?.querySelector(".study-mode-choice");
            const selectorRect = selector?.getBoundingClientRect();
            const chipRect = firstChip?.getBoundingClientRect();
            const disclosure = document.querySelector("#weight-bars-el .topic-mastery-disclosure");
            const customBankActions = [...document.querySelectorAll("button,[role=button]")].filter(element => /^(?:add|import)\b.*(?:question|custom)\s*bank/i.test((element.getAttribute("aria-label") || element.textContent || "").trim()));
            const fileInputIds = [...document.querySelectorAll('input[type="file"]')].map(input => input.id);
            return {
                labels,
                details,
                paddingTop: Number.parseFloat(getComputedStyle(selector).paddingTop) || 0,
                paddingLeft: Number.parseFloat(getComputedStyle(selector).paddingLeft) || 0,
                chipInsetTop: selectorRect && chipRect ? chipRect.top - selectorRect.top : 0,
                chipInsetLeft: selectorRect && chipRect ? chipRect.left - selectorRect.left : 0,
                disclosureIconCount: disclosure?.querySelectorAll("svg.octicon").length ?? 0,
                disclosureBefore: disclosure ? getComputedStyle(disclosure, "::before").content : "missing",
                customBankActions: customBankActions.map(element => element.textContent.trim()),
                fileInputIds,
                masteryImportLabel: document.getElementById("btn-import")?.textContent.trim() || null
            };
        });
        if (uiContract.labels.length !== 4 ||
            uiContract.labels.some(label => label.whiteSpace !== "normal" || label.scrollHeight > label.height + 1) ||
            uiContract.details.length !== 4 || uiContract.details.some(detail => detail.whiteSpace !== "normal" || detail.scrollHeight > detail.height + 1) ||
            uiContract.paddingTop < 12 || uiContract.paddingLeft < 12 ||
            uiContract.chipInsetTop < 12 || uiContract.chipInsetLeft < 12 ||
            uiContract.disclosureIconCount !== 1 || uiContract.disclosureBefore !== "none" ||
            uiContract.customBankActions.length || uiContract.fileInputIds.some(id => id !== "mastery-file-input") ||
            uiContract.masteryImportLabel !== "Import data") {
            throw new Error("Study UI spacing, wrapping activity descriptions, icon uniqueness, or question-bank import boundary failed: " + JSON.stringify(uiContract));
        }
        const selected = await page.evaluate(() => ({
            problem: document.querySelector('#study-activity-selector [data-activity-type="problem"]')?.getAttribute("aria-checked"),
            mcq: document.querySelector('#study-activity-selector [data-activity-type="mcq"]')?.getAttribute("aria-checked"),
            equation: document.querySelector('#study-activity-selector [data-activity-type="equation-selection"]')?.getAttribute("aria-checked"),
            launcherTypes: [...document.querySelectorAll("#view-study .study-launcher-item")]
                .map(item => item.dataset.activityType)
        }));
        if (selected.problem !== "true" || selected.mcq !== "true" ||
            selected.equation !== "false" ||
            !selected.launcherTypes.includes("problem") ||
            !selected.launcherTypes.includes("mcq") || errors.length) {
            throw new Error("Study Modes or direct activity availability did not survive refresh: " + JSON.stringify({ selected, errors }));
        }
        console.log(JSON.stringify({ check: "study-modes-and-unified-curriculum-refresh", selected, curriculumLeaves }));
        await context.close();
    }
    // Study/Test is a persisted launch preference, independent of the selected
    // activity set. Test hides only unsupported rows and preserves those choices.
    for (const viewport of [
        { name: "desktop", mobile: false, width: 1365 },
        { name: "mobile", mobile: true, width: 390 },
        { name: "narrow-mobile", mobile: true, width: 320 }
    ]) {
        const { context, page, errors } = await createStudyPage({
            mobile: viewport.mobile,
            width: viewport.width
        });
        await openStudySidebar(page);
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["problem", "mcq", "equation-selection", "unit-conversion"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await closeStudySidebar(page);
        const selectorBeforeList = await page.evaluate(() => {
            const selector = document.querySelector("#view-study .study-launcher-mode-section");
            const list = document.querySelector("#view-study .study-launcher-list");
            return Boolean(selector && list &&
                (selector.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING));
        });
        if (!selectorBeforeList)
            throw new Error(`${viewport.name}: Study/Test selector must precede the activity list.`);
        const testMode = page.locator('#view-study .study-launcher-mode-choice[data-launch-mode="test"]');
        await testMode.focus();
        await testMode.press("Enter");
        await page.waitForFunction(() => localStorage.getItem("bsme.studyLaunchMode.v1") === "test");
        const testState = await page.evaluate(() => ({
            launchMode: localStorage.getItem("bsme.studyLaunchMode.v1"),
            selected: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
            visible: [...document.querySelectorAll("#view-study .study-launcher-item")]
                .map(item => item.dataset.activityType),
            pressed: document.querySelector('#view-study .study-launcher-mode-choice[data-launch-mode="test"]')
                ?.getAttribute("aria-pressed")
        }));
        if (testState.launchMode !== "test" ||
            testState.selected.join(",") !== "problem,mcq,equation-selection,unit-conversion" ||
            testState.visible.join(",") !== "problem,mcq" ||
            testState.pressed !== "true" || errors.length) {
            throw new Error(`${viewport.name}: Test filtering changed the selected activity set or exposed an unsupported row: ${JSON.stringify({ testState, errors })}`);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        if (overflow)
            throw new Error(`${viewport.name}: Study/Test launcher introduces horizontal page overflow.`);
        fs.mkdirSync("browser-artifacts", { recursive: true });
        await page.screenshot({
            path: `browser-artifacts/study-test-launcher-${viewport.name}-test.png`,
            fullPage: true
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        const restoredTest = await page.evaluate(() => ({
            launchMode: localStorage.getItem("bsme.studyLaunchMode.v1"),
            selected: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
            visible: [...document.querySelectorAll("#view-study .study-launcher-item")]
                .map(item => item.dataset.activityType)
        }));
        if (restoredTest.launchMode !== "test" ||
            restoredTest.selected.join(",") !== "problem,mcq,equation-selection,unit-conversion" ||
            restoredTest.visible.join(",") !== "problem,mcq") {
            throw new Error(`${viewport.name}: Test launch preference or hidden Study selections did not survive refresh: ${JSON.stringify(restoredTest)}`);
        }
        await page.locator('#view-study .study-launcher-mode-choice[data-launch-mode="study"]').click();
        await page.waitForFunction(() => localStorage.getItem("bsme.studyLaunchMode.v1") === "study");
        const restoredStudy = await page.locator("#view-study .study-launcher-item").evaluateAll(items => items.map(item => item.dataset.activityType));
        if (restoredStudy.join(",") !== "problem,mcq,equation-selection,unit-conversion" || errors.length) {
            throw new Error(`${viewport.name}: switching back to Study did not restore all selected activity rows: ${JSON.stringify(restoredStudy)}`);
        }
        await page.screenshot({
            path: `browser-artifacts/study-test-launcher-${viewport.name}-study.png`,
            fullPage: true
        });
        console.log(JSON.stringify({
            check: "study-test-launcher-responsive-persistence",
            viewport: viewport.name,
            selectorBeforeList,
            testRows: testState.visible,
            studyRowsAfterSwitch: restoredStudy,
            selectionsPreserved: true
        }));
        await context.close();
    }
    // One session-wide quota and Test-only whole-session timer persist independently of activity selection.
    {
        const { context, page, errors } = await createStudyPage();
        await page.evaluate(() => localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([
            "mcq_pipe_cns_01_psychrometrics",
            "mcq_pipe_cns_01_steam_thermo"
        ])));
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await openStudySidebar(page);
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["problem", "mcq", "equation-selection", "unit-conversion"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await closeStudySidebar(page);
        const questionCount = page.locator("#view-study .study-launcher-question-setting input");
        if (await questionCount.getAttribute("max") !== "10000") {
            throw new Error("Session question quota must be independent of MCQ bank size.");
        }
        await questionCount.fill("58");
        await questionCount.press("Tab");
        await page.waitForFunction(() => {
            try {
                return JSON.parse(localStorage.getItem("bsme.studySessionSettings.v1") || "null")?.questionCount === 58;
            }
            catch {
                return false;
            }
        });
        await page.locator('#view-study .study-launcher-mode-choice[data-launch-mode="study"]').click();
        if (await page.locator("#view-study .study-launcher-timer-setting").count() !== 0) {
            throw new Error("Study must not expose a timer control.");
        }
        await page.locator('#view-study .study-launcher-mode-choice[data-launch-mode="test"]').click();
        const timer = page.locator("#view-study .study-launcher-timer-setting .mcq-timer-input");
        await timer.focus();
        await timer.pressSequentially("000010");
        await timer.press("Tab");
        await page.waitForFunction(() => {
            try {
                const settings = JSON.parse(localStorage.getItem("bsme.studySessionSettings.v1") || "null");
                return settings?.testTimerSeconds === 10 && settings?.questionCount === 58;
            }
            catch {
                return false;
            }
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        const restoredSettings = await page.evaluate(() => ({
            mode: localStorage.getItem("bsme.studyLaunchMode.v1"),
            activityTypes: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
            settings: JSON.parse(localStorage.getItem("bsme.studySessionSettings.v1") || "null"),
            questionMax: document.querySelector("#view-study .study-launcher-question-setting input")?.max,
            timerLabel: document.querySelector("#view-study .study-launcher-timer-setting .study-launcher-setting-label")?.textContent
        }));
        if (restoredSettings.mode !== "test" ||
            restoredSettings.activityTypes.join(",") !== "problem,mcq,equation-selection,unit-conversion" ||
            restoredSettings.settings?.questionCount !== 58 ||
            restoredSettings.settings?.testTimerSeconds !== 10 ||
            restoredSettings.questionMax !== "10000" ||
            restoredSettings.timerLabel !== "Total Test time limit") {
            throw new Error("Session-level settings or independent activity preferences did not restore: " + JSON.stringify(restoredSettings));
        }
        const selectedBeforeTest = await page.evaluate(() => JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"));
        if (selectedBeforeTest.join(",") !== "problem,mcq,equation-selection,unit-conversion") {
            throw new Error("The Test fixture must retain all four selected modes before eligibility filtering: " + JSON.stringify(selectedBeforeTest));
        }
        await page.locator("#view-study .study-launcher-start").click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        await page.getByRole("button", { name: "Skip", exact: true }).click();
        await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 60000 });
        const firstQuestion = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            const mcq = session?.currentActivityState?.mcq;
            return {
                queueLength: session?.queue?.length ?? null,
                quota: session?.plan?.questionQuota ?? null,
                selectedActivityTypes: session?.plan?.selectedActivityTypes ?? null,
                eligibleActivityTypes: session?.plan?.eligibleActivityTypes ?? null,
                selectedBankScope: session?.plan?.scope?.mcqBankIds ?? null,
                cursor: session?.cursor ?? null,
                type: session?.queue?.[session?.cursor]?.type ?? null,
                bankId: session?.queue?.[session?.cursor]?.bankId ?? null,
                questionId: session?.queue?.[session?.cursor]?.questionId ?? null,
                mcqCount: mcq?.sessionItems?.length ?? null,
                presentedActivityId: session?.presentedActivityId ?? null,
                currentActivityId: session?.queue?.[session?.cursor]?.activityId ?? null,
                mcqTimer: document.getElementById("mcq-timer-pill")?.textContent || null,
                sessionTimer: document.querySelector("#study-session-bar .study-session-timer")?.textContent || null,
                mcqExamTimerSeconds: mcq?.examTimerSeconds ?? null
            };
        });
        if (firstQuestion.queueLength !== 58 || firstQuestion.quota !== 58 ||
            firstQuestion.selectedActivityTypes?.join(",") !== "problem,mcq,equation-selection,unit-conversion" ||
            firstQuestion.eligibleActivityTypes?.join(",") !== "problem,mcq" ||
            firstQuestion.selectedBankScope?.includes(mcqBankId) !== true ||
            firstQuestion.cursor !== 1 || firstQuestion.type !== "mcq" ||
            !firstQuestion.bankId || !firstQuestion.questionId ||
            firstQuestion.mcqCount !== 1 || firstQuestion.presentedActivityId !== firstQuestion.currentActivityId || firstQuestion.mcqTimer !== null ||
            firstQuestion.mcqExamTimerSeconds !== 0 || !firstQuestion.sessionTimer) {
            throw new Error("Test session did not expose one identified MCQ question under the whole-session deadline: " + JSON.stringify(firstQuestion));
        }
        await page.waitForFunction(() => document.querySelector("#view-study h1")?.textContent === "Test session ended — time expired", null, { timeout: 20000 });
        const timedOut = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                status: session?.status ?? null,
                reason: session?.endReason ?? null,
                cursor: session?.cursor ?? null,
                outcomes: session?.outcomes?.length ?? null,
                timedOutActivityId: session?.timedOutActivityId ?? null,
                mcqSubmitted: session?.currentActivityState?.mcq?.examSubmitted ?? null,
                summary: document.querySelector("#view-study .study-summary-context")?.textContent || ""
            };
        });
        if (timedOut.status !== "ended" || timedOut.reason !== "test-timeout" ||
            timedOut.cursor !== 1 || timedOut.outcomes !== 1 ||
            timedOut.timedOutActivityId !== firstQuestion.currentActivityId || timedOut.mcqSubmitted !== false ||
            !timedOut.summary.includes("Unanswered work was not graded as incorrect") || errors.length) {
            throw new Error("Whole-session Test timeout incorrectly graded or advanced unanswered MCQ work: " + JSON.stringify({ timedOut, errors }));
        }
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        const restoredTimeout = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return { status: session?.status, reason: session?.endReason, title: document.querySelector("#view-study h1")?.textContent };
        });
        if (restoredTimeout.status !== "ended" || restoredTimeout.reason !== "test-timeout" ||
            restoredTimeout.title !== "Test session ended — time expired" || errors.length) {
            throw new Error("Timed-out Test session did not restore its terminal summary: " + JSON.stringify({ restoredTimeout, errors }));
        }
        console.log(JSON.stringify({ check: "study-test-session-quota-and-whole-timer", restoredSettings, firstQuestion, timedOut, restoredTimeout }));
        await context.close();
    }
    // Mixed Test sessions redistribute MCQ exhaustion to Problem Generation.
    {
        const { context, page, errors } = await createStudyPage();
        await page.evaluate(() => {
            localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["problem", "mcq"]));
            localStorage.setItem("bsme.studyLaunchMode.v1", "test");
            localStorage.setItem("bsme.studySessionSettings.v1", JSON.stringify({ questionCount: 100, testTimerSeconds: 0 }));
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await page.locator("#view-study .study-launcher-start").click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const mixed = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                requested: session?.plan?.questionQuota,
                realizable: session?.plan?.realizableQuestionQuota,
                queueLength: session?.queue?.length,
                mcqCount: session?.queue?.filter(item => item.type === "mcq").length,
                problemCount: session?.queue?.filter(item => item.type === "problem").length
            };
        });
        if (mixed.requested !== 100 || mixed.realizable !== 100 || mixed.queueLength !== 100 ||
            mixed.mcqCount <= 0 || mixed.mcqCount >= 100 || mixed.problemCount !== 100 - mixed.mcqCount || errors.length) {
            throw new Error("Mixed Test did not redistribute exhausted MCQ capacity across Problem Generation: " + JSON.stringify({ mixed, errors }));
        }
        console.log(JSON.stringify({ check: "mixed-test-mcq-exhaustion-redistribution", mixed }));
        await context.close();
    }
    // MCQ-only Test sessions cap the realized queue to the unique available pool.
    {
        const { context, page, errors } = await createStudyPage();
        await page.evaluate(() => {
            localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["mcq"]));
            localStorage.setItem("bsme.studyLaunchMode.v1", "test");
            localStorage.setItem("bsme.studySessionSettings.v1", JSON.stringify({ questionCount: 1000, testTimerSeconds: 0 }));
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        const notice = await page.locator("#view-study .study-launcher-session-summary").innerText();
        if (!/unique available questions/.test(notice) || !/capped at/.test(notice)) {
            throw new Error("MCQ-only launcher did not disclose its exact realizable cap: " + notice);
        }
        await page.locator("#view-study .study-launcher-start").click();
        await page.locator("#mcq-stage .mcq-exam-list .mcq-exam-item").first().waitFor({ state: "visible", timeout: 60000 });
        const capped = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                requested: session?.plan?.questionQuota,
                realizable: session?.plan?.realizableQuestionQuota,
                selectedUnique: session?.plan?.mcqQuestions?.length,
                queueLength: session?.queue?.length,
                queueUnique: new Set((session?.queue || []).map(item => item.bankId + "::" + item.questionId)).size
            };
        });
        if (capped.requested !== 1000 || capped.realizable !== capped.selectedUnique ||
            capped.queueLength !== capped.realizable || capped.queueUnique !== capped.realizable ||
            capped.realizable <= 0 || capped.realizable >= capped.requested || errors.length) {
            throw new Error("MCQ-only queue did not cap to unique available questions: " + JSON.stringify({ capped, errors }));
        }
        console.log(JSON.stringify({ check: "mcq-only-realizable-quota-cap", notice, capped }));
        await context.close();
    }
    // Test's one absolute deadline also governs generated problems and survives refresh.
    {
        const { context, page, errors } = await createStudyPage();
        await page.evaluate(() => {
            localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["problem"]));
            localStorage.setItem("bsme.studyLaunchMode.v1", "test");
            localStorage.setItem("bsme.studySessionSettings.v1", JSON.stringify({ questionCount: 5, testTimerSeconds: 12 }));
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        if (await page.locator("#view-study .study-launcher-start").innerText() !== "Start Test session") {
            throw new Error("Test launcher CTA does not identify the Test session.");
        }
        await page.locator("#view-study .study-launcher-start").click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const beforeRefresh = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                deadline: session?.testDeadlineAt,
                quota: session?.plan?.questionQuota,
                realizable: session?.plan?.realizableQuestionQuota,
                queue: session?.queue,
                cursor: session?.cursor,
                presented: session?.presentedActivityId,
                current: session?.queue?.[session?.cursor]?.activityId,
                checkpoint: session?.currentActivityState?.activityId
            };
        });
        if (!beforeRefresh.deadline || beforeRefresh.quota !== 5 || beforeRefresh.realizable !== 5 ||
            beforeRefresh.cursor !== 0 || beforeRefresh.presented !== beforeRefresh.current ||
            beforeRefresh.checkpoint !== beforeRefresh.current) {
            throw new Error("Problem Test did not expose and checkpoint its first question: " + JSON.stringify(beforeRefresh));
        }
        await page.waitForTimeout(1000);
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const afterRefresh = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                deadline: session?.testDeadlineAt,
                queue: session?.queue,
                cursor: session?.cursor,
                presented: session?.presentedActivityId,
                checkpoint: session?.currentActivityState?.activityId
            };
        });
        if (afterRefresh.deadline !== beforeRefresh.deadline ||
            JSON.stringify(afterRefresh.queue) !== JSON.stringify(beforeRefresh.queue) ||
            afterRefresh.cursor !== beforeRefresh.cursor ||
            afterRefresh.presented !== beforeRefresh.presented ||
            afterRefresh.checkpoint !== beforeRefresh.checkpoint || errors.length) {
            throw new Error("Problem Test refresh changed the queue, checkpoint, or absolute deadline: " + JSON.stringify({ beforeRefresh, afterRefresh, errors }));
        }
        await page.waitForFunction(() => document.querySelector("#view-study h1")?.textContent === "Test session ended — time expired", null, { timeout: 20000 });
        const expired = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                status: session?.status,
                reason: session?.endReason,
                cursor: session?.cursor,
                outcomes: session?.outcomes?.length,
                timedOut: session?.timedOutActivityId,
                presented: session?.presentedActivityId,
                checkpoint: session?.currentActivityState?.activityId,
                summary: document.querySelector("#view-study .study-summary-context")?.textContent || ""
            };
        });
        if (expired.status !== "ended" || expired.reason !== "test-timeout" ||
            expired.cursor !== 0 || expired.outcomes !== 0 ||
            expired.timedOut !== expired.presented || expired.timedOut !== expired.checkpoint ||
            !expired.summary.includes("Unanswered work was not graded as incorrect") || errors.length) {
            throw new Error("Problem Test timeout fabricated an outcome or lost its active checkpoint: " + JSON.stringify({ expired, errors }));
        }
        console.log(JSON.stringify({ check: "problem-test-deadline-refresh-recovery", beforeRefresh, afterRefresh, expired }));
        await context.close();
    }
    // Study remains one-question-at-a-time and learner-paced; legacy per-question timer data is ignored.
    {
        const { context, page, errors } = await createStudyPage();
        await page.evaluate(() => {
            localStorage.setItem("bsme.selectedMcqIds", JSON.stringify([
                "mcq_pipe_cns_01_psychrometrics",
                "mcq_pipe_cns_01_steam_thermo"
            ]));
            localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["mcq"]));
            localStorage.setItem("bsme.studyLaunchMode.v1", "study");
            localStorage.setItem("bsme.studyMcqSettings.v1", JSON.stringify({
                questionCount: 3,
                studyTimerSeconds: 5,
                testTimerSeconds: 3
            }));
        });
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await page.locator('#view-study .study-launcher-start').click();
        await page.locator("#mcq-stage .mcq-instant-card").waitFor({ state: "visible", timeout: 60000 });
        const firstCard = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                cards: document.querySelectorAll("#mcq-stage .mcq-instant-card").length,
                options: document.querySelectorAll("#mcq-stage .mcq-option-btn").length,
                progress: document.getElementById("mcq-toolbar-progress")?.textContent || "",
                timer: document.getElementById("mcq-timer-pill")?.textContent || null,
                sessionTimer: document.querySelector("#study-session-bar .study-session-timer")?.textContent || null,
                mode: document.querySelector(".mcq-mode-badge")?.textContent || "",
                cursor: session?.cursor ?? null,
                queue: session?.queue?.length ?? null,
                bankId: session?.queue?.[0]?.bankId ?? null,
                questionId: session?.queue?.[0]?.questionId ?? null
            };
        });
        const selectedBanks = [
            "mcq_pipe_cns_01_psychrometrics",
            "mcq_pipe_cns_01_steam_thermo"
        ];
        if (firstCard.cards !== 1 || firstCard.options < 2 ||
            firstCard.progress !== "1 / 1" || firstCard.timer !== null ||
            firstCard.sessionTimer !== null || !firstCard.mode.includes("Study") ||
            firstCard.cursor !== 0 || firstCard.queue !== 3 ||
            !selectedBanks.includes(firstCard.bankId) ||
            firstCard.questionId === null || firstCard.questionId === undefined ||
            String(firstCard.questionId).length === 0 || errors.length) {
            throw new Error("Study did not remain untimed with one MCQ question per queue slot: " + JSON.stringify({ firstCard, errors }));
        }
        await page.locator("#mcq-stage .mcq-nav-row .btn-generate-next").click();
        await page.getByRole("button", { name: "Continue Study", exact: true }).waitFor({ state: "visible", timeout: 30000 });
        await page.getByRole("button", { name: "Continue Study", exact: true }).click();
        await page.waitForFunction(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return session?.cursor === 1 && session?.currentActivityState?.mcq?.sessionItems?.length === 1;
        }, null, { timeout: 30000 });
        const secondCard = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                cursor: session?.cursor ?? null,
                bankId: session?.queue?.[1]?.bankId ?? null,
                questionId: session?.queue?.[1]?.questionId ?? null,
                timer: document.getElementById("mcq-timer-pill")?.textContent || null,
                sessionTimer: document.querySelector("#study-session-bar .study-session-timer")?.textContent || null
            };
        });
        // MCQ question IDs are local to a bank; compare the bank-scoped identity.
        if (secondCard.cursor !== 1 || !selectedBanks.includes(secondCard.bankId) ||
            secondCard.questionId === null || secondCard.questionId === undefined ||
            String(secondCard.questionId).length === 0 ||
            (secondCard.bankId === firstCard.bankId && secondCard.questionId === firstCard.questionId) ||
            secondCard.timer !== null || secondCard.sessionTimer !== null || errors.length) {
            throw new Error("Advancing Study did not move to a distinct untimed MCQ question: " + JSON.stringify({ firstCard, secondCard, errors }));
        }
        console.log(JSON.stringify({ check: "study-mcq-one-question-per-slot-untimed", firstCard, secondCard }));
        await context.close();
    }
    // Problem Generation remains an independent activity that is directly launchable in Test mode.
    {
        const { context, page, errors } = await createStudyPage();
        await openStudySidebar(page);
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["problem", "mcq", "equation-selection", "unit-conversion"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await closeStudySidebar(page);
        await page.locator('#view-study .study-launcher-mode-choice[data-launch-mode="test"]').click();
        const quotaInput = page.getByRole("spinbutton", { name: "Questions per session" });
        await quotaInput.fill("2");
        await page.locator('#view-study .study-launcher-start').click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const problemTest = await page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                title: document.querySelector("#p-title")?.textContent || "",
                queueTypes: (session?.queue || []).map(item => item.type),
                selected: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
                mode: localStorage.getItem("bsme.studyLaunchMode.v1")
            };
        });
        if (!problemTest.title.trim() || problemTest.queueTypes.join(",") !== "problem,mcq" ||
            problemTest.mode !== "test" ||
            problemTest.selected.join(",") !== "problem,mcq,equation-selection,unit-conversion" ||
            errors.length) {
            throw new Error("Problem Generation did not remain independently launchable in Test mode: " + JSON.stringify({ problemTest, errors }));
        }
        console.log(JSON.stringify({ check: "study-test-problem-generation-independent", problemTest }));
        await context.close();
    }
    // Topic application references are visible in generated problems and remain
    // informational: changing the inspected row must not mutate the problem.
    for (const mobile of [false, true]) {
        const { context, page, errors } = await createStudyPage({
            mobile,
            selectedTopicId: "shafting_rigidity_torsion"
        });
        await startRecipe(page, "problem-focus");
        await page.waitForFunction(() => Boolean(document.querySelector("#p-topic-reference .topic-reference-panel")) &&
            Boolean(document.querySelector("#p-title")?.textContent.trim()), null, { timeout: 60000 });
        const panel = page.locator("#p-topic-reference .topic-reference-panel");
        await panel.locator("summary").click();
        const currentBefore = await panel.locator(".topic-reference-current").textContent();
        const titleBefore = await page.locator("#p-title").textContent();
        const statementBefore = await page.locator("#p-statement").textContent();
        if (!currentBefore?.includes("Main")) {
            throw new Error("Generated torsion problem did not identify its Main application reference: " + currentBefore);
        }
        const lineButton = panel.locator('.topic-reference-select[data-application-id="line"]');
        await lineButton.click();
        const selectedText = await panel.locator(".topic-reference-selection").textContent();
        const currentAfter = await panel.locator(".topic-reference-current").textContent();
        const linePressed = await lineButton.getAttribute("aria-pressed");
        const titleAfter = await page.locator("#p-title").textContent();
        const statementAfter = await page.locator("#p-statement").textContent();
        const tableOverflow = await panel.locator(".topic-reference-table-wrap").evaluate(el => el.scrollWidth > el.clientWidth);
        if (!selectedText?.includes("Selected reference: Line") ||
            currentAfter !== currentBefore || linePressed !== "true" ||
            titleAfter !== titleBefore || statementAfter !== statementBefore ||
            (mobile && !tableOverflow) || errors.length) {
            throw new Error("Shaft application reference interaction/layout failed: " + JSON.stringify({
                mobile, currentBefore, currentAfter, selectedText, linePressed,
                titleBefore, titleAfter, tableOverflow, errors
            }));
        }
        fs.mkdirSync("browser-artifacts", { recursive: true });
        await page.screenshot({
            path: `browser-artifacts/shaft-reference-${mobile ? "mobile" : "desktop"}.png`,
            fullPage: true
        });
        console.log(JSON.stringify({
            check: "shaft-application-reference-panel",
            viewport: mobile ? "mobile" : "desktop",
            currentApplication: currentAfter,
            inspectedApplication: "Line",
            problemUnchanged: true,
            horizontalTableScroll: tableOverflow
        }));
        await context.close();
    }
    // Multiple selected modes retain user order and are all launchable after refresh.
    {
        const { context, page, errors } = await createStudyPage();
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["mcq", "unit-conversion", "equation-selection"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await page.reload({ waitUntil: "load", timeout: 60000 });
        await waitForApp(page);
        await openStudySidebar(page);
        const state = await page.evaluate(() => ({
            modes: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]"),
            selectedButtons: [...document.querySelectorAll("#study-activity-selector [data-activity-type][aria-checked='true']")]
                .map(button => button.dataset.activityType),
            launcherTypes: [...document.querySelectorAll("#view-study .study-launcher-item")]
                .map(item => item.dataset.activityType)
        }));
        if (state.modes.join(",") !== "mcq,unit-conversion,equation-selection" ||
            !["mcq", "unit-conversion", "equation-selection"].every(type => state.selectedButtons.includes(type) && state.launcherTypes.includes(type)) || errors.length) {
            throw new Error("Study Mode order or direct launch availability did not persist: " + JSON.stringify({ state, errors }));
        }
        console.log(JSON.stringify({ check: "study-mode-order-refresh", state }));
        await context.close();
    }
    // Structured problem solving: preserve a draft separately from submitted learner evidence.
    {
        const { context, page, errors } = await createStudyPage();
        await startRecipe(page, "problem-focus");
        await page.waitForFunction(() => document.querySelector("#study-session-bar")?.textContent.includes("Problem solving") &&
            Boolean(document.querySelector("#p-title")?.textContent.trim()) &&
            Boolean(document.querySelector(".structured-assessment-form .structured-assessment-value")), null, { timeout: 60000 });
        const unitControl = page.locator("#view-problem .interactive-unit").first();
        await unitControl.waitFor({ state: "visible", timeout: 30000 });
        await unitControl.click();
        const converter = page.locator("#view-unit-card");
        await converter.waitFor({ state: "visible", timeout: 30000 });
        const converterValue = await converter.locator(".uc-value").inputValue();
        const converterResult = await converter.locator(".uc-result").textContent();
        if (converterValue !== "1" || !["1", "#"].includes(converterResult?.trim() || "")) {
            throw new Error(`Unit converter did not open with neutral input/result: ${JSON.stringify({ converterValue, converterResult })}`);
        }
        await converter.locator(".uc-back").click();
        await converter.waitFor({ state: "detached", timeout: 30000 });
        const answer = page.locator(".structured-assessment-form .structured-assessment-value").first();
        await answer.fill("999999999");
        await page.waitForFunction(() => {
            const form = document.querySelector(".structured-assessment-form");
            const drafts = JSON.parse(localStorage.getItem("bsme.assessmentDraft.v1") || "[]");
            return drafts.some(draft => draft.questionId === form?.dataset.questionId &&
                draft.activityId === form?.dataset.activityId);
        }, null, { timeout: 30000 });
        const attemptsBeforeSubmit = await page.evaluate(() => JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]").length);
        await resumeAfterRefresh(page);
        await page.waitForFunction(() => document.querySelector(".structured-assessment-form .structured-assessment-value")?.value === "999999999", null, { timeout: 60000 });
        const draftState = await page.evaluate(() => {
            const form = document.querySelector(".structured-assessment-form");
            const input = form?.querySelector(".structured-assessment-value");
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            const drafts = JSON.parse(localStorage.getItem("bsme.assessmentDraft.v1") || "[]");
            const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
            return {
                value: input?.value ?? null,
                matchingDraft: drafts.some(draft => draft.questionId === form?.dataset.questionId &&
                    draft.activityId === form?.dataset.activityId),
                attemptCount: attempts.length,
                sessionBar: document.querySelector("#study-session-bar")?.textContent,
                session: session && { status: session.status, cursor: session.cursor },
                resumeButtonVisible: Boolean(document.querySelector("#view-study .study-resume-button"))
            };
        });
        if (draftState.value !== "999999999" || !draftState.matchingDraft ||
            draftState.attemptCount !== attemptsBeforeSubmit ||
            !draftState.sessionBar?.includes("Problem solving") ||
            draftState.session?.status !== "active" || draftState.session?.cursor !== 0 ||
            draftState.resumeButtonVisible) {
            throw new Error(`Structured assessment draft did not survive refresh without becoming evidence: ${JSON.stringify({ draftState, attemptsBeforeSubmit })}`);
        }
        await page.locator(".structured-assessment-submit").click();
        await page.waitForFunction(() => document.querySelector(".structured-assessment-form .structured-assessment-value")?.classList.contains("state-wrong"), null, { timeout: 30000 });
        await resumeAfterRefresh(page);
        try {
            await page.waitForFunction(() => document.querySelector(".structured-assessment-form .structured-assessment-value")?.classList.contains("state-wrong"), null, { timeout: 60000 });
        }
        catch (error) {
            const diagnostic = await page.evaluate(() => {
                const form = document.querySelector(".structured-assessment-form");
                const input = form?.querySelector(".structured-assessment-value");
                const parse = key => {
                    try {
                        return JSON.parse(localStorage.getItem(key) || "null");
                    }
                    catch (parseError) {
                        return { parseError: String(parseError) };
                    }
                };
                return {
                    form: form && {
                        questionId: form.dataset.questionId ?? null,
                        activityId: form.dataset.activityId ?? null,
                        fieldId: input?.dataset.fieldId ?? null,
                        value: input?.value ?? null,
                        className: input?.className ?? null
                    },
                    evidence: parse("bsme.assessmentEvidence.v1"),
                    drafts: parse("bsme.assessmentDraft.v1"),
                    session: parse("bsme.studySession.v1")
                };
            });
            throw new Error("Structured assessment evidence was not restored after refresh: " +
                JSON.stringify({ cause: String(error), diagnostic }));
        }
        const restoredState = await page.evaluate(() => {
            const form = document.querySelector(".structured-assessment-form");
            const input = form?.querySelector(".structured-assessment-value");
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            const drafts = JSON.parse(localStorage.getItem("bsme.assessmentDraft.v1") || "[]");
            const attempts = JSON.parse(localStorage.getItem("bsme.assessmentEvidence.v1") || "[]");
            return {
                value: input?.value ?? null,
                stateWrong: input?.classList.contains("state-wrong") ?? false,
                sessionBar: document.querySelector("#study-session-bar")?.textContent,
                session: session && { status: session.status, cursor: session.cursor },
                attemptCount: attempts.length,
                draftCleared: !drafts.some(draft => draft.questionId === form?.dataset.questionId &&
                    draft.activityId === form?.dataset.activityId),
                resumeButtonVisible: Boolean(document.querySelector("#view-study .study-resume-button"))
            };
        });
        if (restoredState.value !== "999999999" || !restoredState.stateWrong ||
            !restoredState.sessionBar?.includes("Problem solving") ||
            restoredState.session?.status !== "active" || restoredState.session?.cursor !== 0 ||
            restoredState.attemptCount !== attemptsBeforeSubmit + 1 ||
            !restoredState.draftCleared || restoredState.resumeButtonVisible || errors.length) {
            throw new Error(`Structured assessment submission did not survive refresh: ${JSON.stringify({ restoredState, errors })}`);
        }
        console.log(JSON.stringify({ check: "structured-problem-draft-and-evidence-refresh", draftState, restoredState }));
        await context.close();
    }
    // Equation identification: restore the accepted equation prefix, not just the session cursor.
    {
        const { context, page, errors } = await createStudyPage();
        await startRecipe(page, "equation-selection");
        await page.locator("#view-study .equation-selection-choice").first().waitFor({ state: "visible", timeout: 60000 });
        const progress = page.locator("#view-study .equation-selection-progress");
        const choices = page.locator("#view-study .equation-selection-choice");
        const choiceCount = await choices.count();
        let selectionResult = { accepted: false, count: choiceCount };
        for (let index = 0; index < choiceCount; index++) {
            await choices.nth(index).click();
            if (/1 equation step selected/.test(await progress.textContent() || "")) {
                selectionResult = { accepted: true, index, count: choiceCount };
                break;
            }
        }
        if (!selectionResult.accepted) {
            throw new Error(`No valid first equation choice found: ${JSON.stringify(selectionResult)}`);
        }
        await resumeAfterRefresh(page);
        await page.waitForFunction(() => document.querySelectorAll("#view-study .equation-selection-step").length === 1, null, { timeout: 60000 });
        if (errors.length)
            throw new Error(`Equation-selection page errors: ${JSON.stringify(errors)}`);
        console.log(JSON.stringify({ check: "equation-selection-refresh", restoredSteps: 1 }));
        await context.close();
    }
    // MCQ: preserve the selected answer and current question index.
    {
        const { context, page, errors } = await createStudyPage();
        await startRecipe(page, "mcq-focus");
        await page.locator("#mcq-stage .mcq-option-btn").first().waitFor({ state: "visible", timeout: 60000 });
        await page.locator("#mcq-stage .mcq-option-btn").first().click();
        await page.waitForFunction(() => [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
            .some(button => button.classList.contains("correct") || button.classList.contains("wrong")), null, { timeout: 30000 });
        const selectedBefore = await page.evaluate(() => {
            const selected = document.querySelector("#mcq-stage .mcq-option-btn.wrong") ||
                document.querySelector("#mcq-stage .mcq-option-btn.correct");
            return selected?.querySelector(".mcq-option-key")?.textContent?.trim() || null;
        });
        await resumeAfterRefresh(page);
        await page.waitForFunction(() => [...document.querySelectorAll("#mcq-stage .mcq-option-btn")]
            .some(button => button.classList.contains("correct") || button.classList.contains("wrong")), null, { timeout: 60000 });
        const selectedAfter = await page.evaluate(() => {
            const selected = document.querySelector("#mcq-stage .mcq-option-btn.wrong") ||
                document.querySelector("#mcq-stage .mcq-option-btn.correct");
            return selected?.querySelector(".mcq-option-key")?.textContent?.trim() || null;
        });
        const disabledOptions = await page.locator("#mcq-stage .mcq-option-btn:disabled").count();
        const totalOptions = await page.locator("#mcq-stage .mcq-option-btn").count();
        const resumeState = await page.evaluate(() => ({
            pausePressed: document.querySelector("#mcq-pause-btn")?.getAttribute("aria-pressed") || null,
            pauseLabel: document.querySelector("#mcq-pause-btn")?.textContent.trim() || null,
            stagePaused: document.querySelector("#mcq-stage")?.classList.contains("is-paused") ?? false
        }));
        if (selectedAfter?.trim() !== selectedBefore?.trim() ||
            disabledOptions !== totalOptions || resumeState.pausePressed !== "false" ||
            resumeState.pauseLabel !== "Pause" || resumeState.stagePaused || errors.length) {
            throw new Error(`MCQ answer checkpoint or automatic resume failed: ${JSON.stringify({ selectedBefore, selectedAfter, disabledOptions, totalOptions, resumeState, errors })}`);
        }
        console.log(JSON.stringify({ check: "mcq-activity-refresh", selectedAnswer: selectedAfter?.trim(), automaticallyResumed: true }));
        await context.close();
    }
    // One continuous queue cycles through all selected modes and all selected topics.
    {
        const { context, page, errors } = await createStudyPage();
        await openStudySidebar(page);
        const actions = page.locator("#study-activity-selector .study-modes-actions button");
        await actions.filter({ hasText: "Clear" }).click();
        for (const type of ["problem", "mcq", "equation-selection"]) {
            await page.locator(`#study-activity-selector [data-activity-type="${type}"]`).click();
        }
        await closeStudySidebar(page);
        const quota = page.locator("#view-study .study-launcher-question-setting input");
        await quota.fill("6");
        await quota.press("Tab");
        await page.waitForFunction(() => JSON.parse(localStorage.getItem("bsme.studySessionSettings.v1") || "null")?.questionCount === 6);
        const available = await page.locator("#view-study .study-launcher-item").evaluateAll(items => items.map(item => item.dataset.activityType));
        if (!["equation-selection", "problem", "mcq"].every(type => available.includes(type))) {
            throw new Error("Selected modes were not all available in the session launcher: " + JSON.stringify(available));
        }
        if (await page.locator("#view-study .study-launcher-start").count() !== 1) {
            throw new Error("Study launcher must expose exactly one primary launch action.");
        }
        await page.locator("#view-study .study-launcher-start").click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const queueSnapshot = () => page.evaluate(() => {
            const session = JSON.parse(localStorage.getItem("bsme.studySession.v1") || "null");
            return {
                cursor: session?.cursor ?? null,
                status: session?.status ?? null,
                currentActivityId: session?.currentActivityState?.activityId ?? null,
                selectedEquationIds: session?.currentActivityState?.selectedEquationIds ?? null,
                questionQuota: session?.plan?.questionQuota ?? null,
                planSelectedModes: session?.plan?.selectedActivityTypes ?? null,
                planEligibleModes: session?.plan?.eligibleActivityTypes ?? null,
                queue: (session?.queue || []).map(item => ({
                    type: item.type,
                    round: item.round,
                    activityId: item.activityId,
                    topicId: item.topicId,
                    bankId: item.bankId,
                    questionId: item.questionId,
                    questionCount: item.questionCount,
                    bundleId: item.bundleId ?? null
                })),
                problemSnapshotKeys: Object.keys(localStorage)
                    .filter(key => key.startsWith("bsme.studyProblemSession:"))
                    .sort(),
                selectedModes: JSON.parse(localStorage.getItem("bsme.studyActivityTypes.v1") || "[]")
            };
        });
        const before = await queueSnapshot();
        const expectedCycle = ["problem", "mcq", "equation-selection"];
        if (before.questionQuota !== 6 || before.queue.length !== 6 ||
            before.planSelectedModes.join(",") !== expectedCycle.join(",") ||
            before.planEligibleModes.join(",") !== expectedCycle.join(",") ||
            before.queue.slice(0, 3).map(item => item.type).join(",") !== expectedCycle.join(",") ||
            before.queue.slice(3, 6).map(item => item.type).join(",") !== expectedCycle.join(",") ||
            before.queue[0].bundleId !== null ||
            !before.queue.every(item => item.questionCount === 1) ||
            !before.queue[1].bankId || !before.queue[1].questionId ||
            !expectedCycle.every(type => before.selectedModes.includes(type))) {
            throw new Error("Session did not freeze the selected modes in canonical round-robin order and six-question quota: " + JSON.stringify(before));
        }
        await resumeAfterRefresh(page);
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const afterResume = await queueSnapshot();
        if (JSON.stringify(afterResume.queue) !== JSON.stringify(before.queue) ||
            afterResume.planSelectedModes.join(",") !== before.planSelectedModes.join(",") ||
            afterResume.planEligibleModes.join(",") !== before.planEligibleModes.join(",") ||
            afterResume.selectedModes.join(",") !== before.selectedModes.join(",") || errors.length) {
            throw new Error("Mixed-mode queue or selected scope changed on refresh: " + JSON.stringify({ before, afterResume, errors }));
        }
        await page.locator("#study-session-bar button").filter({ hasText: "Skip" }).click();
        await page.locator("#mcq-stage .mcq-instant-card").waitFor({ state: "visible", timeout: 60000 });
        const afterMcq = await queueSnapshot();
        if (afterMcq.cursor !== 1 || afterMcq.queue[afterMcq.cursor]?.type !== "mcq" ||
            !afterMcq.queue[afterMcq.cursor]?.bankId || !afterMcq.queue[afterMcq.cursor]?.questionId) {
            throw new Error("Skipping Problem Generation did not advance to its uniquely identified MCQ question: " + JSON.stringify(afterMcq));
        }
        await page.locator("#study-session-bar button").filter({ hasText: "Skip" }).click();
        await page.locator("#view-study .equation-selection-choice").first().waitFor({ state: "visible", timeout: 60000 });
        const afterEquation = await queueSnapshot();
        if (afterEquation.cursor !== 2 || afterEquation.queue[afterEquation.cursor]?.type !== "equation-selection") {
            throw new Error("Skipping MCQ did not advance to Equation Identification: " + JSON.stringify(afterEquation));
        }
        const mixedProgress = page.locator("#view-study .equation-selection-progress");
        const initialProgress = await mixedProgress.textContent() || "";
        const mixedChoices = page.locator("#view-study .equation-selection-choice");
        const mixedChoiceCount = await mixedChoices.count();
        let firstStep = { accepted: false, count: mixedChoiceCount };
        for (let index = 0; index < mixedChoiceCount; index++) {
            await mixedChoices.nth(index).click();
            if ((await mixedProgress.textContent() || "") !== initialProgress) {
                firstStep = { accepted: true, index };
                break;
            }
        }
        if (!firstStep.accepted)
            throw new Error("No valid first equation choice: " + JSON.stringify(firstStep));
        await resumeAfterRefresh(page);
        await page.waitForFunction(() => document.querySelectorAll("#view-study .equation-selection-step").length === 1, null, { timeout: 60000 });
        const afterStepRefresh = await queueSnapshot();
        if (afterStepRefresh.queue.length !== 6 ||
            afterStepRefresh.currentActivityId !== afterStepRefresh.queue[2].activityId ||
            afterStepRefresh.selectedEquationIds?.length !== 1 ||
            !expectedCycle.every(type => afterStepRefresh.selectedModes.includes(type)) || errors.length) {
            throw new Error("Equation checkpoint did not survive within the mixed session: " + JSON.stringify({ afterStepRefresh, errors }));
        }
        await page.locator("#study-session-bar button").filter({ hasText: "Skip" }).click();
        await page.locator("#view-problem #p-title").waitFor({ state: "visible", timeout: 60000 });
        const nextRound = await queueSnapshot();
        if (nextRound.cursor !== 3 || nextRound.queue[nextRound.cursor]?.type !== "problem" ||
            nextRound.queue[nextRound.cursor]?.activityId !== before.queue[3]?.activityId ||
            nextRound.queue[nextRound.cursor]?.questionCount !== 1 || nextRound.problemSnapshotKeys.length < 2) {
            throw new Error("The next round-robin allocation did not retain its independent problem identity and snapshot: " + JSON.stringify(nextRound));
        }
        console.log(JSON.stringify({ check: "mixed-mode-session-allocation-and-refresh", queue: nextRound.queue, selectedModes: nextRound.selectedModes }));
        await context.close();
    }
    // Unit conversion: preserve the learner's typed value and attempt state.
    {
        const { context, page, errors } = await createStudyPage();
        await startRecipe(page, "unit-conversion");
        const answer = page.locator("#view-study .unit-conversion-answer-input");
        await answer.waitFor({ state: "visible", timeout: 60000 });
        await answer.fill("123456789");
        await resumeAfterRefresh(page);
        const restoredAnswer = await page.locator("#view-study .unit-conversion-answer-input").inputValue();
        if (restoredAnswer !== "123456789" || errors.length) {
            throw new Error(`Unit-conversion checkpoint did not survive refresh: ${JSON.stringify({ restoredAnswer, errors })}`);
        }
        console.log(JSON.stringify({ check: "unit-conversion-refresh", restoredAnswer }));
        await context.close();
    }
    // Mobile numeric-keyboard action submits a structured assessment in place.
    {
        const { context, page, errors } = await createStudyPage({ mobile: true });
        await startRecipe(page, "problem-focus");
        await page.waitForFunction(() => document.querySelector(".structured-assessment-form .structured-assessment-value"), null, { timeout: 60000 });
        const answer = page.locator(".structured-assessment-form .structured-assessment-value").first();
        const enterHint = await answer.getAttribute("enterkeyhint");
        if (enterHint !== "done")
            throw new Error(`Structured assessment keyboard hint should be done, received ${enterHint}`);
        await answer.fill("999999999");
        await answer.press("Enter");
        await page.waitForFunction(() => {
            const input = document.querySelector(".structured-assessment-form .structured-assessment-value");
            return input?.classList.contains("state-wrong") || input?.classList.contains("state-partial");
        }, null, { timeout: 30000 });
        const submittedAndFocused = await answer.evaluate(input => document.activeElement === input &&
            (input.classList.contains("state-wrong") || input.classList.contains("state-partial")));
        if (!submittedAndFocused || errors.length) {
            throw new Error(`Mobile Enter did not commit the structured answer in place: ${JSON.stringify({ submittedAndFocused, errors })}`);
        }
        await answer.press("Tab");
        const tabMovedFocus = await answer.evaluate(input => document.activeElement !== input);
        if (!tabMovedFocus)
            throw new Error("Tab must retain its normal focus-navigation behavior after Enter submission.");
        console.log(JSON.stringify({ check: "mobile-structured-assessment-enter-submit", enterHint, tabMovedFocus }));
        await context.close();
    }
    // The unit-conversion form must use the same Done keyboard affordance while preserving Tab.
    {
        const { context, page, errors } = await createStudyPage({ mobile: true });
        await startRecipe(page, "unit-conversion");
        const answer = page.locator("#view-study .unit-conversion-answer-input");
        await answer.waitFor({ state: "visible", timeout: 60000 });
        const enterHint = await answer.getAttribute("enterkeyhint");
        if (enterHint !== "done")
            throw new Error(`Unit-conversion keyboard hint should be done, received ${enterHint}`);
        await answer.fill("123456789");
        await answer.press("Enter");
        await page.waitForFunction(() => document.querySelector("#view-study .unit-conversion-feedback")?.textContent.includes("Not quite"), null, { timeout: 30000 });
        const submittedAndFocused = await answer.evaluate(input => document.activeElement === input);
        if (!submittedAndFocused || errors.length) {
            throw new Error(`Mobile unit-conversion Enter did not submit in place: ${JSON.stringify({ submittedAndFocused, errors })}`);
        }
        await answer.press("Tab");
        const checkFocused = await page.locator("#view-study .unit-conversion-check").evaluate(button => document.activeElement === button);
        if (!checkFocused)
            throw new Error("Tab should move from the unit answer to its Check answer button.");
        console.log(JSON.stringify({ check: "mobile-unit-conversion-enter-submit", enterHint, tabMovesToCheck: checkFocused }));
        await context.close();
    }
    // Solar PV sample collections should emerge as a semantic table in the generated
    // statement; the topic badge belongs in the problem header, not the page margin.
    for (const mobile of [false, true]) {
        const { context, page, errors } = await createStudyPage({
            mobile,
            selectedTopicId: "powerplant_design_solar_photovoltaic"
        });
        await startRecipe(page, "problem-focus");
        await page.waitForFunction(() => Boolean(document.querySelector(".problem-header #topic-badge")) &&
            Boolean(document.querySelector("#p-title")?.textContent.trim()), null, { timeout: 60000 });
        const solarTopic = await loadTopic("powerplant_design_solar_photovoltaic");
        const solarState = solarTopic.createSystem({ sys: "SI" });
        const solarStatement = buildProblemStatement(["G_1", "P_dc_1", "P_ac_unclipped_1", "f_clip_1", "P_ac_1", "G_2", "P_dc_2", "P_ac_unclipped_2", "f_clip_2", "P_ac_2"], ["E_gen"], solarState, solarTopic.varsDb, { noun: "grid-connected photovoltaic array" });
        if (!solarStatement.includes("Solar photovoltaic operating profile")) {
            throw new Error("Solar PV collection metadata did not compose a semantic table.");
        }
        await page.locator("#p-statement").evaluate((element, html) => {
            element.innerHTML = html;
            if (window.renderMathInElement) {
                window.renderMathInElement(element, {
                    delimiters: [
                        { left: "$$", right: "$$", display: true },
                        { left: "[", right: "]", display: true },
                        { left: "$", right: "$", display: false }
                    ],
                    output: "html",
                    strict: false,
                    throwOnError: false
                });
            }
        }, solarStatement);
        const table = page.locator("#p-statement .problem-statement-table");
        await table.scrollIntoViewIfNeeded();
        const tableVisible = await table.isVisible();
        const caption = await table.locator("caption").textContent();
        const rows = await table.locator("tbody tr").count();
        const renderedMath = await table.locator(".katex").count();
        const blockMath = await table.locator(".katex-display").evaluateAll(elements => elements.filter(element => getComputedStyle(element).display === "block").length);
        const badge = page.locator(".problem-header #topic-badge");
        const badgeText = await badge.textContent();
        const badgeBox = await badge.boundingBox();
        const headerBox = await page.locator(".problem-header").boundingBox();
        const badgeCentered = Boolean(badgeBox && headerBox) &&
            Math.abs((badgeBox.x + badgeBox.width / 2) - (headerBox.x + headerBox.width / 2)) <= 3;
        const sessionBar = page.locator("#study-session-bar");
        const sessionBarVisible = await sessionBar.isVisible();
        const tableOverflow = await table.locator(".problem-statement-table-scroll").evaluate(el => el.scrollWidth > el.clientWidth);
        const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        if (caption !== "Solar photovoltaic operating profile" || rows < 1 || renderedMath < 1 || blockMath > 0 ||
            !badgeText?.includes("Solar Photovoltaic Powerplant") || !badgeCentered ||
            !sessionBarVisible || !tableVisible || (mobile && !tableOverflow) || pageOverflow || errors.length) {
            throw new Error("Solar PV semantic statement table/header layout failed: " + JSON.stringify({
                mobile, caption, rows, renderedMath, blockMath, badgeText, badgeCentered, sessionBarVisible, tableVisible, tableOverflow, pageOverflow, errors
            }));
        }
        fs.mkdirSync("browser-artifacts", { recursive: true });
        await page.screenshot({
            path: `browser-artifacts/solar-pv-table-${mobile ? "mobile" : "desktop"}.png`,
            fullPage: true
        });
        console.log(JSON.stringify({
            check: "solar-pv-semantic-statement-table",
            viewport: mobile ? "mobile" : "desktop",
            caption, rows, renderedMath, blockMath, badgeInHeader: true, badgeCentered, sessionBarVisible,
            horizontalTableScroll: tableOverflow, noPageOverflow: !pageOverflow
        }));
        await context.close();
    }
}
finally {
    await browser?.close();
    server.kill("SIGTERM");
}
