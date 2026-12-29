import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
import { getOklabMasteryColor } from "../../src/ui/mastery/mastery_colors.js";
const port = 4177;
const url = `http://127.0.0.1:${port}/`;
const topicId = "shafting_rigidity_deflection";
const mcqBankId = "mcq_pipe_cns_01_psychrometrics";
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
let browser;
async function waitForServer() {
    for (let attempt = 0; attempt < 80; attempt++) {
        if (server.exitCode !== null)
            throw new Error(`GitHub visual server exited with ${server.exitCode}`);
        try {
            const response = await fetch(url);
            if (response.ok)
                return;
        }
        catch { }
        await delay(100);
    }
    throw new Error("GitHub visual fixture server did not start.");
}
async function waitForApp(page) {
    await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
}
async function openSidebar(page) {
    const isOpen = await page.evaluate(() => {
        const drawer = document.getElementById("sidebar-drawer");
        return matchMedia("(min-width: 769px)").matches
            ? !drawer?.classList.contains("collapsed")
            : drawer?.classList.contains("open");
    });
    if (!isOpen)
        await page.locator("#btn-hamburger").click();
    await page.locator("#study-activity-selector").waitFor({ state: "visible", timeout: 10000 });
}
async function closeSidebar(page) {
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
async function createPage(viewport, theme = "light", activityTypes = [], selectedTopicId = topicId, randomSeed = null, selectedBankId = mcqBankId) {
    const context = await browser.newContext({
        viewport: { width: viewport.width || (viewport.isMobile ? 390 : 1440), height: viewport.isMobile ? 844 : 960 },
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
    }, { topic: selectedTopicId, bank: selectedBankId, themeMode: theme, activityTypes, randomSeed });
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
        const modeDetails = modeChoices.map(choice => choice.querySelector(".study-mode-choice-detail")).filter(Boolean);
        const selectedChoices = modeChoices.filter(choice => choice.getAttribute("aria-checked") === "true");
        const selectedChoice = selectedChoices[0];
        const selectedCheck = selectedChoice?.querySelector(".study-mode-choice-check-icon");
        const navIconMetrics = [...document.querySelectorAll(".primer-navlist-icon")].map(slot => {
            const slotStyle = getComputedStyle(slot);
            const icon = slot.querySelector(".octicon");
            const iconStyle = icon ? getComputedStyle(icon) : null;
            return {
                hasIcon: Boolean(icon),
                display: slotStyle.display,
                alignItems: slotStyle.alignItems,
                justifyContent: slotStyle.justifyContent,
                width: slotStyle.width,
                height: slotStyle.height,
                iconWidth: iconStyle?.width ?? "",
                iconHeight: iconStyle?.height ?? ""
            };
        });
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
            themeTogglePresent: Boolean(themeButton),
            navIconMetrics,
            modeChoiceCount: modeChoices.length,
            modeGroupDisplay: modeGroup ? getComputedStyle(modeGroup).display : null,
            modeGroupColumns: modeGroup ? getComputedStyle(modeGroup).gridTemplateColumns : null,
            modeChoiceDetailCount: modeDetails.length,
            modeChoiceDescriptionLinks: modeChoices.filter(choice => {
                const detail = choice.querySelector(".study-mode-choice-detail");
                return detail && choice.getAttribute("aria-describedby") === detail.id;
            }).length,
            modeChoiceDetailWhiteSpace: modeDetails[0] ? getComputedStyle(modeDetails[0]).whiteSpace : null,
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
    if (!result.font.includes("Segoe UI"))
        throw new Error(`${label}: GitHub system font stack missing: ${result.font}`);
    if (result.theme !== label.split("-").at(-1)) {
        throw new Error(`${label}: expected theme ${label.split("-").at(-1)}, got ${result.theme}`);
    }
    if (result.headerBackground !== "rgb(37, 41, 46)" || result.headerMaterial !== "none") {
        throw new Error(`${label}: GitHub global header treatment missing: ${JSON.stringify(result)}`);
    }
    if (result.themeTogglePresent) {
        throw new Error(`${label}: the owner-requested global theme-toggle control is still present.`);
    }
    if (result.navIconMetrics.length !== 5 || result.navListCount !== 5 || result.navIconMetrics.some(metric => !metric.hasIcon || metric.display !== "flex" ||
        metric.alignItems !== "center" || metric.justifyContent !== "center" ||
        metric.width !== "16px" || metric.height !== "16px" ||
        metric.iconWidth !== "16px" || metric.iconHeight !== "16px")) {
        throw new Error(`${label}: sidebar navigation icons are not centered in their fixed 16px slots: ${JSON.stringify(result.navIconMetrics)}`);
    }
    if (!result.cardRadius || Number.parseFloat(result.cardRadius) > 8 ||
        !result.buttonRadius || Number.parseFloat(result.buttonRadius) > 8) {
        throw new Error(`${label}: Primer component radius contract missing: ${JSON.stringify(result)}`);
    }
    if (result.modeChoiceCount !== 4 || result.modeGroupDisplay !== "grid" ||
        !result.modeGroupColumns || result.modeChoiceDetailCount !== 4 ||
        result.modeChoiceDescriptionLinks !== 4 || result.modeChoiceDetailWhiteSpace !== "normal" ||
        result.modeChoiceRadius !== "8px" || result.modeCheckboxCount !== 4 ||
        !result.modeActionColor || !result.activeNavColor) {
        throw new Error(`${label}: Study activity choices must be an accessible, descriptive single-column list: ${JSON.stringify(result)}`);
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
    if (!["Civil Service Exam", "Control Engineering", "PIPE-CNS"].every(subject => result.mcqSubjectLabels.includes(subject))) {
        throw new Error(`${label}: repository MCQ subjects are missing from the unified curriculum tree: ${JSON.stringify(result.mcqSubjectLabels)}`);
    }
    if (result.curriculumLabelWhiteSpace !== "normal" ||
        result.curriculumLabelOverflow === "hidden" ||
        result.curriculumLabelTextOverflow !== "clip" ||
        result.curriculumLabelOverflowWrap !== "break-word") {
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
    if (result.horizontalOverflow)
        throw new Error(`${label}: page has horizontal overflow.`);
    if (errors.length)
        throw new Error(`${label}: browser errors ${errors.join("; ")}`);
    return { viewport: viewport.name, ...result };
}
async function capture(viewport, scenario, theme = "light") {
    const { context, page, errors } = await createPage(viewport, theme, scenario === "sidebar" ? ["problem"] : [], topicId, 32011);
    try {
        const launcherActions = await page.locator("#view-study .study-launcher-start").count();
        const perActivityActions = await page.locator("#view-study .study-launcher-item .study-launcher-start").count();
        if (launcherActions !== 1 || perActivityActions !== 0) {
            throw new Error(`${scenario}: expected one bottom-of-list launch action and no per-activity Start buttons (got ${launcherActions} / ${perActivityActions}).`);
        }
        if (scenario === "sidebar" && viewport.name === "desktop" && theme === "light") {
            const collapsed = page.locator(".topic-mastery-node[aria-expanded='false'] > .topic-mastery-row > .topic-mastery-disclosure");
            for (let index = 0; index < 200; index++) {
                if (await collapsed.count() === 0)
                    break;
                await collapsed.first().click();
            }
            const bankProgress = await page.locator(".topic-mastery-mcq-set").evaluateAll(nodes => nodes.map(node => {
                const status = node.querySelector(".topic-mastery-percentage");
                return {
                    id: node.dataset.mcqId || "",
                    text: status?.textContent || node.textContent || "",
                    ariaLabel: status?.getAttribute("aria-label") || "",
                    title: status?.title || ""
                };
            }));
            const requiredBanks = bankProgress.filter(bank => bank.id.startsWith("mcq_cse_") || bank.id.startsWith("mcq_pipe_cns_"));
            if (requiredBanks.length < 56 || requiredBanks.some(bank => !/(?:Presented: \d+\/\d+|Not assessed · (?:Presented: )?0\/\d+|\d+% · \d+\/\d+)/.test(bank.text) ||
                !/Presented count is exposure only/.test(bank.ariaLabel + " " + bank.title))) {
                throw new Error("PIPE-CNS and Civil Service banks must expose their denominator and assessment state before selection: " + JSON.stringify(requiredBanks.slice(0, 8)));
            }
            await page.waitForTimeout(250);
        }
        else if (scenario === "sidebar") {
            await page.waitForTimeout(250);
        }
        else {
            const clear = page.locator("#study-activity-selector .study-modes-actions button").filter({ hasText: "Clear" });
            await clear.click();
            await page.locator(`#study-activity-selector [data-activity-type="${scenario}"]`).click();
            await closeSidebar(page);
            const start = page.locator("#view-study .study-launcher-start");
            await start.waitFor({ state: "visible", timeout: 10000 });
            await start.click();
            const readySelectors = {
                problem: "#view-problem #p-title",
                mcq: "#mcq-stage .mcq-option-btn",
                "equation-selection": "#view-study .equation-selection-choice",
                "unit-conversion": "#view-study .unit-conversion-answer-input"
            };
            await page.locator(readySelectors[scenario]).first().waitFor({ state: "visible", timeout: 60000 });
            if (scenario === "problem") {
                await page.locator("#p-statement .statement-paragraph").first().waitFor({
                    state: "visible",
                    timeout: 10000
                });
                const problemLayout = await page.evaluate(() => {
                    const title = document.getElementById("p-title");
                    const statement = document.getElementById("p-statement");
                    const titleRect = title?.getBoundingClientRect();
                    const statementRect = statement?.getBoundingClientRect();
                    const statementStyle = statement ? getComputedStyle(statement) : null;
                    return {
                        title: title?.textContent?.trim() || "",
                        titleLeft: titleRect?.left ?? null,
                        titleTop: titleRect?.top ?? null,
                        statementLeft: statementRect?.left ?? null,
                        statementTop: statementRect?.top ?? null,
                        statementFontSize: statementStyle ? Number.parseFloat(statementStyle.fontSize) : 0,
                        statementColor: statementStyle?.color || "",
                        expectedColor: getComputedStyle(document.body).color
                    };
                });
                if (!problemLayout.title || problemLayout.statementFontSize < 16 ||
                    problemLayout.statementColor !== problemLayout.expectedColor ||
                    Math.abs(problemLayout.titleLeft - problemLayout.statementLeft) > 1 ||
                    problemLayout.titleTop >= problemLayout.statementTop) {
                    throw new Error(`${viewport.name}: problem title/statement layout is not readable and aligned: ${JSON.stringify(problemLayout)}`);
                }
            }
            await page.waitForTimeout(300);
        }
        const label = `${scenario}-${viewport.name}-${theme}`;
        await page.locator(".primer-navlist-icon > .octicon").first().waitFor({ state: "attached", timeout: 10000 });
        const report = await assertPlatformStyles(page, viewport, label, errors);
        fs.mkdirSync("github-interface-artifacts", { recursive: true });
        await page.screenshot({
            path: `github-interface-artifacts/${label}.png`,
            fullPage: true
        });
        console.log(JSON.stringify({ check: "github-primer-interface", scenario, theme, ...report }));
    }
    finally {
        await context.close();
    }
}
async function verifyControlEngineeringDiagramPresentation(viewport) {
    const { context, page, errors } = await createPage(viewport, "light", ["mcq"], topicId, 0x308f1a1, "mcq_control_engineering_block_diagrams_01");
    try {
        await closeSidebar(page);
        await page.evaluate(async () => {
            const bank = await fetch("/src/mcq/control_engineering/block_diagrams/set.json").then(response => {
                if (!response.ok)
                    throw new Error("Could not load the Control Engineering block-diagram bank");
                return response.json();
            });
            const question = bank.questions.find(item => item.diagramId === "activity-5-block-diagram");
            if (!question)
                throw new Error("Activity 5 diagram question is missing");
            const entry = bank.source.diagramPages.find(item => item.id === question.diagramId);
            const model = await fetch(`/src/mcq/control_engineering/block_diagrams/${entry.model}`).then(response => {
                if (!response.ok)
                    throw new Error("Could not load the recursive block-diagram model");
                return response.json();
            });
            const mediaModuleUrl = new URL("/src/ui/mcq/mcq_question_media.js", window.location.origin);
            const { renderMcqQuestionMedia } = await import(mediaModuleUrl.href);
            const previousStage = document.getElementById("mcq-stage");
            if (previousStage)
                previousStage.id = "mcq-stage-original";
            const harness = document.createElement("main");
            harness.id = "mcq-diagram-surface-visual";
            harness.style.cssText = "display:grid;gap:1rem;margin:1rem 0;padding:1rem;width:100%;max-width:none";
            const sizingStage = document.createElement("div");
            sizingStage.id = "mcq-stage";
            sizingStage.style.cssText = "display:block;width:100%;height:0;visibility:hidden";
            harness.appendChild(sizingStage);
            document.body.appendChild(harness);
            for (const [surface, className] of [
                ["study", "mcq-instant-card"],
                ["exam", "mcq-exam-list"],
                ["summary", "mcq-summary-card"]
            ]) {
                const section = document.createElement("section");
                section.id = `mcq-diagram-surface-${surface}`;
                section.className = className;
                harness.appendChild(section);
                sizingStage.style.width = `${section.clientWidth}px`;
                const heading = document.createElement("h2");
                heading.textContent = surface === "summary" ? "Graded Summary Review" : `${surface[0].toUpperCase()}${surface.slice(1)} Review`;
                const prompt = document.createElement("div");
                prompt.className = "mcq-question-text";
                prompt.textContent = question.q;
                const media = renderMcqQuestionMedia({
                    diagram: model,
                    diagramId: question.diagramId,
                    diagramAlt: question.diagramAlt,
                    item: { id: question.id }
                }, document);
                section.append(heading, prompt, media);
            }
        });
        const surfaces = ["study", "exam", "summary"];
        for (const surface of surfaces) {
            const root = page.locator(`#mcq-diagram-surface-${surface}`);
            const toggle = root.locator(".mcq-diagram-toggle");
            const figure = root.locator("figure.mcq-spatial-diagram");
            await toggle.waitFor({ state: "visible" });
            const compactHeight = await figure.evaluate(node => node.getBoundingClientRect().height);
            const labelSizing = await figure.locator("svg").evaluate(svg => {
                const box = svg.getBoundingClientRect();
                const viewBox = svg.viewBox.baseVal;
                const labels = [...svg.querySelectorAll("text")];
                const renderedSizes = labels.map(label => {
                    const declaredSize = Number.parseFloat(label.getAttribute("font-size") || getComputedStyle(label).fontSize);
                    return declaredSize * box.width / viewBox.width;
                });
                return {
                    svgWidth: box.width,
                    viewBoxWidth: viewBox.width,
                    labelCount: labels.length,
                    renderedSizes
                };
            });
            if (!labelSizing.labelCount || labelSizing.renderedSizes.some(size => !Number.isFinite(size) || size < 14 || size > 18)) {
                throw new Error(`${surface}: diagram labels do not match the 16px MCQ body-text scale (${JSON.stringify(labelSizing)})`);
            }
            if (viewport.isMobile)
                await toggle.tap();
            else {
                await toggle.focus();
                await page.keyboard.press("Enter");
            }
            await page.waitForFunction(element => element?.getAttribute("aria-expanded") === "true", await toggle.elementHandle());
            const expandedHeight = await figure.evaluate(node => node.getBoundingClientRect().height);
            if (expandedHeight < compactHeight || await toggle.getAttribute("aria-controls") !== await figure.getAttribute("id")) {
                throw new Error(`${surface}: diagram expansion or accessible control relationship failed`);
            }
            await page.screenshot({
                path: `github-interface-artifacts/mcq-diagram-${surface}-${viewport.name}.png`,
                fullPage: true
            });
            await toggle.click();
            if (await toggle.getAttribute("aria-expanded") !== "false") {
                throw new Error(`${surface}: diagram did not collapse`);
            }
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        if (overflow)
            throw new Error(`${viewport.name}: expandable Control Engineering diagrams cause horizontal page overflow`);
        if (errors.length)
            throw new Error(`Control Engineering diagram page errors: ${errors.join("\\n")}`);
        console.log(JSON.stringify({ check: "control-engineering-expandable-diagrams", viewport: viewport.name, surfaces }));
    }
    finally {
        await context.close();
    }
}
async function verifyPrincipleApplicationInstance(viewport) {
    const { context, page, errors } = await createPage(viewport, "light", [], "powerplant_design_brayton_ideal", 0x5eed250);
    try {
        await closeSidebar(page);
        const setup = await page.evaluate(async () => {
            const topicModuleUrl = new URL("/src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/index.js", window.location.origin).href;
            const problemViewModuleUrl = new URL("/src/ui/problem/problem_view.js", window.location.origin).href;
            const { idealBraytonTopic } = await import(topicModuleUrl);
            const { renderProblemView } = await import(problemViewModuleUrl);
            const system = idealBraytonTopic.createSystem({ sys: "SI" });
            const relation = idealBraytonTopic.equations.find(equation => equation.id === "eq_brayton_ideal_wnet");
            if (!relation)
                throw new Error("Canonical Brayton net-work relation is missing.");
            const step = {
                ...relation,
                id: relation.id,
                eqId: relation.id,
                targetVar: "w_net",
                expectedVal: system.w_net,
                tolerance: 1e-6,
                stepIdx: 0,
                parentIndices: [],
                isFaded: false,
                isAnswered: false
            };
            const givens = ["c_p", "T_1", "T_2", "T_3", "T_4"];
            const problem = {
                title: "Ideal Brayton Cycle — Net Specific Work",
                statement: "<p>Given turbine and compressor work, specific heat capacity, and the four cycle temperatures.</p>",
                system,
                varsDb: idealBraytonTopic.varsDb,
                solution: [step],
                allSteps: [step],
                givens,
                equations: idealBraytonTopic.equations,
                solverRelations: idealBraytonTopic.equations,
                sciVars: new Set()
            };
            renderProblemView(problem, idealBraytonTopic.equations, idealBraytonTopic.id, idealBraytonTopic.equations, null);
            // renderProblemView owns the real problem panel content; this isolated
            // browser harness activates that panel exactly as the application router does.
            document.querySelectorAll("main > .panel-view").forEach(view => view.classList.remove("active"));
            document.getElementById("view-problem")?.classList.add("active");
            const sessionBar = document.getElementById("study-session-bar");
            if (sessionBar)
                sessionBar.hidden = true;
            return {
                title: document.getElementById("p-title")?.textContent.trim() || "",
                stepCount: document.querySelectorAll("#p-solution-flow .solution-item").length,
                relationId: relation.id,
                activeProblem: document.getElementById("view-problem")?.className
            };
        });
        if (setup.title !== "Ideal Brayton Cycle — Net Specific Work" || setup.stepCount !== 1) {
            throw new Error("Canonical Brayton problem did not mount in the application renderer: " + JSON.stringify(setup));
        }
        // The real application keeps solution bodies collapsed initially.
        // Expand only the presentation container: a summary click on an unanswered
        // row intentionally reveals its answer, which this check must not do.
        await page.evaluate(() => {
            document.getElementById("step-item-0")?.classList.add("open");
        });
        await page.waitForFunction(() => {
            const section = document.querySelector(".solution-derivation-layers");
            const rect = section?.getBoundingClientRect();
            const style = section ? getComputedStyle(section) : null;
            const instanceLabel = document.querySelector(".solution-derivation-instance-label");
            const instanceRect = instanceLabel?.getBoundingClientRect();
            const answerInput = document.querySelector("#step-item-0 .step-ans-input");
            return Boolean(section &&
                rect && rect.width > 0 && rect.height > 0 &&
                instanceRect && instanceRect.width > 0 && instanceRect.height > 0 &&
                style?.display !== "none" &&
                style?.visibility !== "hidden" &&
                section.querySelectorAll(".katex").length >= 2 &&
                instanceLabel?.textContent.trim() === "Instance" &&
                answerInput && !answerInput.disabled && !answerInput.value);
        }, null, { timeout: 15000 });
        const sample = await page.evaluate(() => {
            const section = document.querySelector(".solution-derivation-layers");
            const layers = [...(section?.querySelectorAll(".solution-derivation-layer") || [])];
            const labels = layers.map(layer => layer.querySelector(".solution-derivation-layer-label")?.textContent.trim());
            const equations = layers.map(layer => layer.querySelector(".solution-derivation-layer-equation")?.textContent.trim());
            const instanceLabelElement = document.querySelector(".solution-derivation-instance-label");
            const instanceLabel = instanceLabelElement?.textContent.trim() || null;
            const instanceElement = instanceLabelElement?.nextElementSibling;
            const instanceMath = instanceElement?.textContent.trim() || "";
            const instanceScroll = instanceElement?.classList.contains("solution-math-display")
                ? instanceElement
                : instanceElement?.closest(".solution-math-display");
            const rect = section?.getBoundingClientRect();
            return {
                labels,
                equations,
                renderedMath: section?.querySelectorAll(".katex").length || 0,
                visible: Boolean(rect && rect.width > 0 && rect.height > 0),
                instanceLabel,
                instanceMath,
                answerInput: document.querySelector("#step-item-0 .step-ans-input")?.value ?? null,
                instanceViewportWidth: instanceScroll?.clientWidth || 0,
                instanceContentWidth: instanceScroll?.scrollWidth || 0,
                instanceScrollMaximum: instanceScroll
                    ? Math.max(0, instanceScroll.scrollWidth - instanceScroll.clientWidth)
                    : 0,
                pageHasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
            };
        });
        if (sample.labels.join("|") !== "Principle|Application" ||
            !sample.equations[0] || !sample.equations[1] ||
            sample.equations[0] === sample.equations[1] ||
            sample.renderedMath < 2 ||
            sample.instanceLabel !== "Instance" ||
            !sample.instanceMath ||
            sample.answerInput !== "" ||
            sample.instanceMath.includes("385.622") ||
            sample.pageHasHorizontalOverflow ||
            (viewport.isMobile && sample.instanceScrollMaximum <= 0)) {
            throw new Error("Principle/Application/Instance browser output is incomplete: " + JSON.stringify(sample));
        }
        if (errors.length)
            throw new Error("Derivation layer browser errors: " + errors.join("; "));
        fs.mkdirSync("github-interface-artifacts", { recursive: true });
        await page.screenshot({
            path: "github-interface-artifacts/derivation-layers-" + viewport.name + ".png",
            fullPage: true
        });
        await page.locator(".solution-derivation-instance-label").scrollIntoViewIfNeeded();
        await page.screenshot({
            path: "github-interface-artifacts/derivation-instance-" + viewport.name + ".png",
            fullPage: true
        });
        if (viewport.isMobile) {
            await page.evaluate(() => {
                const label = document.querySelector(".solution-derivation-instance-label");
                const next = label?.nextElementSibling;
                const scroller = next?.classList.contains("solution-math-display")
                    ? next
                    : next?.closest(".solution-math-display");
                if (!scroller)
                    throw new Error("Mobile Instance has no bounded horizontal scroll container.");
                scroller.scrollLeft = scroller.scrollWidth;
            });
            await page.waitForFunction(() => {
                const label = document.querySelector(".solution-derivation-instance-label");
                const next = label?.nextElementSibling;
                const scroller = next?.classList.contains("solution-math-display")
                    ? next
                    : next?.closest(".solution-math-display");
                return Boolean(scroller && scroller.scrollLeft > 0);
            }, null, { timeout: 3000 });
            await page.screenshot({
                path: "github-interface-artifacts/derivation-instance-mobile-end.png",
                fullPage: true
            });
        }
        console.log(JSON.stringify({
            check: "principle-application-instance",
            viewport: viewport.name,
            relation: setup.relationId,
            ...sample
        }));
    }
    finally {
        await context.close();
    }
}
async function verifyCurriculumExplorer(viewport) {
    const { context, page, errors } = await createPage(viewport, "light");
    try {
        await page.locator('[data-sidebar-nav="curriculum"]').click();
        await page.locator("#curriculum-course-groups").waitFor({ state: "visible", timeout: 15000 });
        const summary = await page.evaluate(() => ({
            units: document.querySelector('[data-metric="units"] .curriculum-metric-value')?.textContent,
            courses: document.querySelector('[data-metric="courses"] .curriculum-metric-value')?.textContent,
            foundations: document.querySelector('[data-metric="foundations"] .curriculum-metric-value')?.textContent,
            prcWeights: [...document.querySelectorAll("#curriculum-prc-groups .curriculum-prc-weight")].map(node => node.textContent.trim()),
            drawerOpen: document.getElementById("sidebar-drawer")?.classList.contains("open"),
            horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
        }));
        if (summary.units !== "172" || summary.courses !== "67" || summary.foundations !== "18") {
            throw new Error("Curriculum summary does not match the CHED catalog: " + JSON.stringify(summary));
        }
        if (summary.prcWeights.join("|") !== "35%|30%|35%") {
            throw new Error("PRC examination weights are not rendered correctly: " + JSON.stringify(summary.prcWeights));
        }
        if (viewport.isMobile && summary.drawerOpen) {
            throw new Error("Curriculum navigation did not close the mobile sidebar.");
        }
        if (summary.horizontalOverflow) {
            throw new Error("Curriculum explorer overflows the viewport horizontally.");
        }
        const search = page.locator("#curriculum-search");
        await search.fill("thermodynamics");
        const searchIds = await page.locator("#curriculum-course-groups [data-course-id]:not([hidden])")
            .evaluateAll(nodes => nodes.map(node => node.dataset.courseId));
        if (!searchIds.includes("thermodynamics-1") || !searchIds.includes("thermodynamics-2") || searchIds.includes("calculus-1")) {
            throw new Error("Curriculum search returned an incorrect course set: " + JSON.stringify(searchIds));
        }
        await search.fill("");
        const filter = page.locator("#curriculum-filter");
        await filter.selectOption("mesl");
        const meslRows = await page.locator("#curriculum-course-groups [data-course-id]:not([hidden])")
            .evaluateAll(nodes => nodes.map(node => Boolean(node.querySelector(".curriculum-tag-mesl"))));
        if (!meslRows.length || meslRows.some(value => !value)) {
            throw new Error("MESL filter returned a non-MESL course.");
        }
        await filter.selectOption("mele-direct");
        const directRows = await page.locator("#curriculum-course-groups [data-course-id]:not([hidden])")
            .evaluateAll(nodes => nodes.map(node => node.dataset.prcStatus));
        if (!directRows.length || directRows.some(value => value !== "direct")) {
            throw new Error("Direct MELE filter returned an incorrectly classified course.");
        }
        await filter.selectOption("content-available");
        const availableRows = await page.locator("#curriculum-course-groups [data-course-id]:not([hidden])")
            .evaluateAll(nodes => nodes.map(node => Boolean(node.querySelector(".curriculum-tag-available"))));
        if (!availableRows.length || availableRows.some(value => !value)) {
            throw new Error("Content-available filter returned a course without mapped content.");
        }
        await filter.selectOption("content-planned");
        const plannedRows = await page.locator("#curriculum-course-groups [data-course-id]:not([hidden])")
            .evaluateAll(nodes => nodes.map(node => Boolean(node.querySelector(".curriculum-tag-planned"))));
        if (!plannedRows.length || plannedRows.some(value => !value)) {
            throw new Error("Content-planned filter returned a course with mapped content.");
        }
        await filter.selectOption("all");
        await page.screenshot({
            path: "github-interface-artifacts/curriculum-explorer-" + viewport.name + ".png",
            fullPage: true
        });
        await page.locator(".curriculum-open-topics").click();
        await page.locator("#study-activity-selector").waitFor({ state: "visible", timeout: 10000 });
        if (errors.length)
            throw new Error("Curriculum explorer browser errors: " + errors.join("; "));
        console.log(JSON.stringify({
            check: "curriculum-explorer",
            viewport: viewport.name,
            ...summary,
            searchResults: searchIds.length,
            meslCourses: meslRows.length,
            directPrcCourses: directRows.length,
            availableCourses: availableRows.length,
            plannedCourses: plannedRows.length
        }));
    }
    finally {
        await context.close();
    }
}
try {
    await waitForServer();
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const viewport of [
        { name: "desktop", isMobile: false },
        { name: "mobile", isMobile: true },
        { name: "narrow-mobile", isMobile: true, width: 320 }
    ]) {
        for (const scenario of ["sidebar", "problem", "mcq", "equation-selection", "unit-conversion"]) {
            await capture(viewport, scenario, "light");
        }
        await capture(viewport, "problem", "dark");
        await verifyPrincipleApplicationInstance(viewport);
        await verifyControlEngineeringDiagramPresentation(viewport);
    }
    console.log("GitHub Primer, Curriculum Explorer, and Principle/Application/Instance desktop/mobile browser checks passed.");
}
finally {
    await browser?.close();
    server.kill("SIGTERM");
}
