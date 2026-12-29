import os from "node:os";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
import { STUDY_MCQ_SETTINGS_STORAGE_KEY, STUDY_SESSION_SETTINGS_STORAGE_KEY } from "../../src/core/study/study_preferences.js";
const PORT = Number(process.env.BROWSER_BENCH_PORT || 4173);
const URL = `http://127.0.0.1:${PORT}/`;
const REPETITIONS = Math.max(3, Number(process.env.BROWSER_BENCH_REPETITIONS || 5));
const INTERACTION_REPETITIONS = Math.max(10, Number(process.env.BROWSER_INTERACTION_REPETITIONS || 10));
const CPU_THROTTLE = Math.max(1, Number(process.env.BROWSER_BENCH_CPU_THROTTLE || 4));
function percentile(values, p) {
    if (!values.length)
        return null;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)];
}
function summarize(values) {
    if (!values.length) {
        return {
            samples: 0, median: null, p90: null, p95: null,
            mean: null, standard_deviation: null, median_absolute_deviation: null,
            min: null, max: null
        };
    }
    const median = percentile(values, 0.5);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length;
    const deviations = values.map(value => Math.abs(value - median));
    return {
        samples: values.length,
        median: Number(median.toFixed(2)),
        p90: Number(percentile(values, 0.9).toFixed(2)),
        p95: Number(percentile(values, 0.95).toFixed(2)),
        mean: Number(mean.toFixed(2)),
        standard_deviation: Number(Math.sqrt(variance).toFixed(2)),
        median_absolute_deviation: Number(percentile(deviations, 0.5).toFixed(2)),
        min: Number(Math.min(...values).toFixed(2)),
        max: Number(Math.max(...values).toFixed(2))
    };
}
async function waitForServer(server) {
    for (let attempt = 0; attempt < 80; attempt++) {
        if (server.exitCode !== null)
            throw new Error(`Static server exited with code ${server.exitCode}`);
        try {
            const response = await fetch(URL);
            if (response.ok)
                return;
        }
        catch { }
        await delay(100);
    }
    throw new Error("Static server did not become ready.");
}
async function measureViewport(browser, device) {
    const runs = [];
    for (let iteration = 0; iteration < REPETITIONS; iteration++) {
        const context = await browser.newContext({
            viewport: device.viewport,
            deviceScaleFactor: device.deviceScaleFactor,
            isMobile: device.isMobile,
            hasTouch: device.hasTouch
        });
        const page = await context.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        const failedRequests = [];
        const httpErrors = [];
        page.on("pageerror", error => pageErrors.push(error.stack || error.message));
        page.on("console", message => {
            if (message.type() === "error")
                consoleErrors.push(message.text());
        });
        page.on("requestfailed", request => {
            failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" });
        });
        page.on("response", response => {
            if (response.status() >= 400)
                httpErrors.push({ url: response.url(), status: response.status() });
        });
        const client = await context.newCDPSession(page);
        await client.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
        await page.addInitScript(() => {
            window.__bsmeLongTasks = [];
            window.__bsmeLcp = 0;
            try {
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries())
                        window.__bsmeLongTasks.push(entry.duration);
                }).observe({ type: "longtask", buffered: true });
            }
            catch { }
            try {
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries())
                        window.__bsmeLcp = entry.startTime;
                }).observe({ type: "largest-contentful-paint", buffered: true });
            }
            catch { }
        });
        await page.goto(URL, { waitUntil: "load", timeout: 60000 });
        try {
            await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
        }
        catch (error) {
            let pageState = null;
            try {
                pageState = await page.evaluate(() => ({
                    readyState: document.readyState,
                    title: document.title,
                    marks: performance.getEntriesByType("mark").map(entry => entry.name),
                    navigation: (() => {
                        const nav = performance.getEntriesByType("navigation")[0];
                        return nav ? {
                            domContentLoadedEventEnd: nav.domContentLoadedEventEnd,
                            loadEventEnd: nav.loadEventEnd
                        } : null;
                    })(),
                    scripts: [...document.scripts].map(script => script.src || script.type || "inline")
                }));
            }
            catch (diagnosticError) {
                pageState = { diagnosticError: diagnosticError.message };
            }
            throw new Error([
                `Timed out waiting for bsme:app-ready on ${device.name}, iteration ${iteration + 1}: ${error.message}`,
                `pageState=${JSON.stringify(pageState)}`,
                `pageErrors=${JSON.stringify(pageErrors)}`,
                `consoleErrors=${JSON.stringify(consoleErrors)}`,
                `failedRequests=${JSON.stringify(failedRequests)}`,
                `httpErrors=${JSON.stringify(httpErrors)}`
            ].join("\\n"));
        }
        const navigation = await page.evaluate(() => {
            const nav = performance.getEntriesByType("navigation")[0];
            const mark = name => performance.getEntriesByName(`bsme:${name}`).at(-1)?.startTime ?? null;
            const paint = name => performance.getEntriesByName(name).at(-1)?.startTime ?? null;
            return {
                dom_content_loaded_ms: nav?.domContentLoadedEventEnd ?? null,
                load_event_ms: nav?.loadEventEnd ?? null,
                app_ready_ms: mark("app-ready"),
                custom_mcq_manifests_ready_ms: mark("custom-mcq-manifests-ready"),
                topic_tree_initialized_ms: mark("topic-tree-initialized"),
                first_contentful_paint_ms: paint("first-contentful-paint"),
                largest_contentful_paint_ms: window.__bsmeLcp || null,
                js_heap_used_bytes: performance.memory?.usedJSHeapSize ?? null
            };
        });
        const sidebarDrawer = page.locator("#sidebar-drawer");
        if (await sidebarDrawer.getAttribute("aria-hidden") !== "true") {
            await page.locator("#btn-close-sidebar").click();
        }
        await page.waitForFunction(() => document.querySelector("#sidebar-drawer")?.getAttribute("aria-hidden") === "true");
        const previousTreeMarks = await page.evaluate(() => performance.getEntriesByName("bsme:topic-tree-ready").length);
        const sidebarStart = await page.evaluate(() => performance.now());
        await page.locator("#btn-hamburger").click();
        await page.waitForFunction(previous => performance.getEntriesByName("bsme:topic-tree-ready").length > previous, previousTreeMarks, { timeout: 60000 });
        const sidebarTreeReadyMs = await page.evaluate(start => {
            const mark = performance.getEntriesByName("bsme:topic-tree-ready").at(-1);
            return mark ? mark.startTime - start : null;
        }, sidebarStart);
        const longTasks = await page.evaluate(() => window.__bsmeLongTasks || []);
        runs.push({
            iteration: iteration + 1,
            ...navigation,
            sidebar_tree_ready_ms: sidebarTreeReadyMs,
            long_task_count: longTasks.length,
            long_task_total_ms: Number(longTasks.reduce((sum, value) => sum + value, 0).toFixed(2)),
            long_task_max_ms: Number(Math.max(0, ...longTasks).toFixed(2))
        });
        await context.close();
    }
    const metricKeys = [
        "dom_content_loaded_ms",
        "load_event_ms",
        "app_ready_ms",
        "custom_mcq_manifests_ready_ms",
        "topic_tree_initialized_ms",
        "first_contentful_paint_ms",
        "largest_contentful_paint_ms",
        "sidebar_tree_ready_ms",
        "long_task_total_ms",
        "long_task_max_ms"
    ];
    const summary = {};
    for (const key of metricKeys) {
        const values = runs.map(run => run[key]).filter(Number.isFinite);
        summary[key] = summarize(values);
    }
    summary.long_task_count = summarize(runs.map(run => run.long_task_count));
    summary.js_heap_used_mb = summarize(runs.map(run => run.js_heap_used_bytes).filter(Number.isFinite).map(value => value / (1024 * 1024)));
    return { device: device.name, repetitions: REPETITIONS, cpu_throttle: CPU_THROTTLE, summary, runs };
}
async function measureInteractions(browser, device) {
    const runs = [];
    for (let iteration = 0; iteration < INTERACTION_REPETITIONS; iteration++) {
        const context = await browser.newContext({
            viewport: device.viewport,
            deviceScaleFactor: device.deviceScaleFactor,
            isMobile: device.isMobile,
            hasTouch: device.hasTouch
        });
        const page = await context.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        const failedRequests = [];
        const httpErrors = [];
        page.on("pageerror", error => pageErrors.push(error.stack || error.message));
        page.on("console", message => {
            if (message.type() === "error")
                consoleErrors.push(message.text());
        });
        page.on("requestfailed", request => {
            failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" });
        });
        page.on("response", response => {
            if (response.status() >= 400)
                httpErrors.push({ url: response.url(), status: response.status() });
        });
        const client = await context.newCDPSession(page);
        await client.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
        await page.addInitScript(settingsStorageKey => {
            localStorage.setItem("bsme.selectedTopicIds", JSON.stringify(["shafting_rigidity_deflection"]));
            localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["problem"]));
            localStorage.setItem(settingsStorageKey, JSON.stringify({ questionCount: 1, testTimerSeconds: 0 }));
        }, STUDY_MCQ_SETTINGS_STORAGE_KEY);
        await page.goto(URL, { waitUntil: "load", timeout: 60000 });
        await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
        const sessionSettings = await page.evaluate(key => {
            try {
                return JSON.parse(localStorage.getItem(key));
            }
            catch {
                return null;
            }
        }, STUDY_SESSION_SETTINGS_STORAGE_KEY);
        if (sessionSettings?.questionCount !== 1) {
            throw new Error(`Browser benchmark fixture failed to apply its one-question session quota: ${JSON.stringify(sessionSettings)}`);
        }
        await page.evaluate(() => {
            window.__bsmeInteractionLongTasks = [];
            try {
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries())
                        window.__bsmeInteractionLongTasks.push(entry.duration);
                }).observe({ type: "longtask" });
            }
            catch { }
        });
        const measure = async (action, ready) => {
            const start = await page.evaluate(() => performance.now());
            await action();
            await ready();
            return Number((await page.evaluate(startTime => performance.now() - startTime, start)).toFixed(2));
        };
        const sidebarIsOpen = await page.locator("#sidebar-drawer").evaluate(drawer => {
            if (!drawer)
                return false;
            return window.matchMedia("(min-width: 769px)").matches
                ? !drawer.classList.contains("collapsed")
                : drawer.classList.contains("open");
        });
        if (sidebarIsOpen)
            await page.locator("#btn-close-sidebar").click();
        await page.waitForFunction(() => {
            const drawer = document.getElementById("sidebar-drawer");
            if (!drawer)
                return true;
            if (window.matchMedia("(min-width: 769px)").matches) {
                return drawer.classList.contains("collapsed");
            }
            return !drawer.classList.contains("open");
        }, null, { timeout: 5000 });
        await page.waitForTimeout(250);
        const waitForInteractionState = async (label, predicate, arg = null) => {
            try {
                await page.waitForFunction(predicate, arg, { timeout: 60000 });
            }
            catch (error) {
                let pageState = null;
                try {
                    pageState = await page.evaluate(() => ({
                        title: document.querySelector("#p-title")?.textContent?.trim() ?? null,
                        studyViewClass: document.querySelector("#view-study")?.className ?? null,
                        problemViewClass: document.querySelector("#view-problem")?.className ?? null,
                        sessionBarHidden: document.querySelector("#study-session-bar")?.hidden ?? null,
                        sessionBarText: document.querySelector("#study-session-bar")?.innerText?.slice(0, 500) ?? null,
                        solutionFlowText: document.querySelector("#p-solution-flow")?.innerText?.slice(0, 1200) ?? null,
                        structuredFormCount: document.querySelectorAll("#p-solution-flow .structured-assessment-form").length,
                        structuredFieldCount: document.querySelectorAll("#p-solution-flow .structured-assessment-field").length,
                        numericInputCount: document.querySelectorAll("#p-solution-flow .structured-assessment-value").length,
                        feedbackCount: document.querySelectorAll("#p-solution-flow .structured-assessment-summary").length
                    }));
                }
                catch (diagnosticError) {
                    pageState = { diagnosticError: diagnosticError.message };
                }
                throw new Error([
                    `Interaction benchmark ${label} timed out on ${device.name}, iteration ${iteration + 1}: ${error.message}`,
                    `pageState=${JSON.stringify(pageState)}`,
                    `pageErrors=${JSON.stringify(pageErrors)}`,
                    `consoleErrors=${JSON.stringify(consoleErrors)}`,
                    `failedRequests=${JSON.stringify(failedRequests)}`,
                    `httpErrors=${JSON.stringify(httpErrors)}`
                ].join("\n"));
            }
        };
        const problemStart = page.locator("#view-study .study-launcher-start");
        await problemStart.waitFor({ state: "visible", timeout: 60000 });
        const problemModeGenerationMs = await measure(() => problemStart.click(), () => waitForInteractionState("structured problem form", () => Boolean(document.querySelector("#p-solution-flow .structured-assessment-form")) &&
            document.querySelectorAll("#p-solution-flow .structured-assessment-field").length > 0 &&
            Boolean(document.querySelector("#p-title")?.textContent.trim()) &&
            document.querySelector("#study-session-bar")?.hidden === false));
        const form = page.locator("#p-solution-flow .structured-assessment-form");
        const activityId = await form.getAttribute("data-activity-id");
        const questionId = await form.getAttribute("data-question-id");
        if (!activityId || !questionId) {
            throw new Error(`Structured assessment benchmark form is missing its question/activity identity: ${JSON.stringify({ activityId, questionId, device: device.name, iteration: iteration + 1 })}`);
        }
        const answerInput = form.locator(".structured-assessment-value").first();
        const numericInputCount = await form.locator(".structured-assessment-value").count();
        if (numericInputCount === 0) {
            throw new Error(`Structured assessment benchmark topic produced no numeric response field: ${JSON.stringify({ questionId, activityId, device: device.name, iteration: iteration + 1 })}`);
        }
        await answerInput.waitFor({ state: "visible", timeout: 60000 });
        const draftCheckpointMs = await measure(() => answerInput.fill("999999999"), () => waitForInteractionState("structured assessment draft checkpoint", expectedActivityId => {
            const currentForm = document.querySelector("#p-solution-flow .structured-assessment-form");
            if (!currentForm || currentForm.dataset.activityId !== expectedActivityId)
                return false;
            let drafts;
            try {
                drafts = JSON.parse(localStorage.getItem("bsme.assessmentDraft.v1") || "[]");
            }
            catch {
                return false;
            }
            return Array.isArray(drafts) && drafts.some(draft => draft?.activityId === expectedActivityId &&
                draft?.questionId === currentForm.dataset.questionId &&
                draft?.submission?.kind === "structured");
        }, activityId));
        const submitButton = form.locator(".structured-assessment-submit");
        const answerSubmissionMs = await measure(() => submitButton.click(), () => waitForInteractionState("structured assessment feedback", () => {
            const summary = document.querySelector("#p-solution-flow .structured-assessment-summary");
            const results = document.querySelectorAll("#p-solution-flow .structured-assessment-result[data-status]");
            return Boolean(summary?.textContent?.trim()) && results.length > 0;
        }));
        const studySkipTransitionMs = await measure(() => page.locator("#study-session-bar button").filter({ hasText: "Skip" }).click(), () => waitForInteractionState("study summary after skip", () => document.querySelector("#view-study")?.classList.contains("study-summary")));
        const longTasks = await page.evaluate(() => window.__bsmeInteractionLongTasks || []);
        if (pageErrors.length || consoleErrors.length || failedRequests.length || httpErrors.length) {
            throw new Error(`Interaction benchmark browser errors on ${device.name}, iteration ${iteration + 1}: ${JSON.stringify({ pageErrors, consoleErrors, failedRequests, httpErrors })}`);
        }
        runs.push({
            iteration: iteration + 1,
            study_problem_activity_start_ms: problemModeGenerationMs,
            structured_draft_checkpoint_ms: draftCheckpointMs,
            answer_submission_feedback_ms: answerSubmissionMs,
            study_skip_transition_ms: studySkipTransitionMs,
            long_task_count: longTasks.length,
            long_task_total_ms: Number(longTasks.reduce((sum, value) => sum + value, 0).toFixed(2)),
            long_task_max_ms: Number(Math.max(0, ...longTasks).toFixed(2))
        });
        await context.close();
    }
    const metricKeys = [
        "study_problem_activity_start_ms",
        "structured_draft_checkpoint_ms",
        "answer_submission_feedback_ms",
        "study_skip_transition_ms",
        "long_task_total_ms",
        "long_task_max_ms"
    ];
    const summary = Object.fromEntries(metricKeys.map(key => [
        key,
        summarize(runs.map(run => run[key]).filter(Number.isFinite))
    ]));
    summary.long_task_count = summarize(runs.map(run => run.long_task_count));
    return {
        device: device.name,
        repetitions: INTERACTION_REPETITIONS,
        cpu_throttle: CPU_THROTTLE,
        topic_id: "shafting_rigidity_deflection",
        summary,
        runs
    };
}
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    stdio: "ignore"
});
let browser;
try {
    await waitForServer(server);
    browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-precise-memory-info"]
    });
    const devices = [
        {
            name: "desktop-1365x900",
            viewport: { width: 1365, height: 900 },
            deviceScaleFactor: 1,
            isMobile: false,
            hasTouch: false
        },
        {
            name: "mobile-390x844",
            viewport: { width: 390, height: 844 },
            deviceScaleFactor: 1,
            isMobile: true,
            hasTouch: true
        }
    ];
    const startupDevices = await Promise.all(devices.map(device => measureViewport(browser, device)));
    const interactionDevices = [];
    for (const device of devices)
        interactionDevices.push(await measureInteractions(browser, device));
    const report = {
        generated_at: new Date().toISOString(),
        url: URL,
        environment: {
            platform: process.platform,
            os_release: os.release(),
            architecture: os.arch(),
            node: process.version,
            chromium: browser.version(),
            cpu_model: os.cpus()[0]?.model || null,
            logical_cpu_count: os.availableParallelism?.() || os.cpus().length,
            total_memory_bytes: os.totalmem(),
            cpu_throttle: CPU_THROTTLE,
            startup_repetitions: REPETITIONS,
            interaction_repetitions: INTERACTION_REPETITIONS
        },
        devices: startupDevices,
        interaction_devices: interactionDevices
    };
    process.stdout.write(`${JSON.stringify(report, null, 2)}\\n`);
    await import("node:fs/promises").then(fs => fs.writeFile("browser-performance.json", JSON.stringify(report, null, 2)));
}
finally {
    await browser?.close();
    server.kill("SIGTERM");
}
