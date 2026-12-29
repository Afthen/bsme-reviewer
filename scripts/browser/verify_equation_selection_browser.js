import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
const port = 4174;
const url = `http://127.0.0.1:${port}/`;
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
    throw new Error("Equation-identification browser fixture server did not start.");
}
try {
    await waitForServer();
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
        const page = await browser.newPage({ viewport });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(url, { waitUntil: "load", timeout: 60000 });
        const mountResult = await page.evaluate(async () => {
            if (!window.katex || typeof window.katex.render !== "function") {
                throw new Error("KaTeX did not load before the equation-identification activity.");
            }
            const viewModulePath = [".", "src", "ui", "equations", "equation_selection_view.js"].join("/");
            const { renderEquationSelectionView } = await import(viewModulePath);
            const root = document.createElement("main");
            root.id = "equation-selection-fixture";
            root.style.width = "100%";
            document.body.appendChild(root);
            const relations = [
                { id: "eq-x", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
                { id: "eq-y", nodes: ["y", "x", "c"], baseFormula: "y = x * c" }
            ];
            const exercise = {
                givens: ["a", "b", "c"],
                targets: ["y"],
                relations,
                varsDb: { a: { symbol: "\\alpha", name: "A" }, b: { symbol: "\\beta", name: "B" }, c: { symbol: "c" } }
            };
            let completeCount = 0;
            const attempts = [];
            const view = renderEquationSelectionView(root, exercise, {
                onAttempt: attempt => attempts.push(attempt),
                onComplete: () => { completeCount += 1; }
            });
            const first = root.querySelector('[data-equation-id="eq-x"][data-output-variable="x"]');
            const second = root.querySelector('[data-equation-id="eq-y"][data-output-variable="y"]');
            window.__equationSelectionFixture = { view, attempts, get completeCount() { return completeCount; } };
            return {
                initiallyEnabled: !second.disabled,
                renderedMath: root.querySelectorAll(".katex").length,
                katexVersion: window.katex.version || "loaded"
            };
        });
        const root = page.locator("#equation-selection-fixture");
        const first = root.locator('[data-equation-id="eq-x"][data-output-variable="x"]');
        const second = root.locator('[data-equation-id="eq-y"][data-output-variable="y"]');
        await second.click();
        const outOfOrderFeedback = await root.locator(".equation-selection-feedback").textContent() || "";
        const selectedAfterOutOfOrder = await page.evaluate(() => window.__equationSelectionFixture.view.getSelectedEquationIds().length);
        const diagnosedOutOfOrderChoice = outOfOrderFeedback.includes("multiple undetermined quantities") &&
            selectedAfterOutOfOrder === 0;
        const noPrerequisiteLeak = !/\bx\b/.test(outOfOrderFeedback);
        const wrongA = root.locator('[data-equation-id="eq-x"][data-output-variable="a"]');
        const wrongB = root.locator('[data-equation-id="eq-x"][data-output-variable="b"]');
        await wrongA.click();
        const mismatchFeedback = await root.locator(".equation-selection-feedback").textContent() || "";
        const noAnswerLeak = !/\bx\b/.test(mismatchFeedback) &&
            mismatchFeedback.includes("already among the known quantities");
        await wrongA.click();
        await wrongB.click();
        const distinctHypothesesCounted = await page.evaluate(() => {
            const attempts = window.__equationSelectionFixture.attempts;
            return attempts.filter(item => !item.success).length === 3 &&
                new Set(attempts.map(item => item.eventId)).size === attempts.length;
        });
        await first.click();
        const downstreamRemainsSelectable = await second.isEnabled();
        await root.locator(".equation-selection-undo").click();
        const undoRestoresChoices = await first.isEnabled() && await second.isEnabled();
        await first.click();
        await second.click();
        const completion = await page.evaluate(() => ({
            complete: window.__equationSelectionFixture.view.isComplete() &&
                window.__equationSelectionFixture.completeCount === 1,
            selected: window.__equationSelectionFixture.view.getSelectedEquationIds()
        }));
        const layout = await root.evaluate(node => ({
            rawDelimiters: [...node.querySelectorAll(".equation-selection-formula")]
                .some(item => item.textContent.includes("$")),
            horizontalOverflow: node.scrollWidth > node.clientWidth + 1
        }));
        const result = {
            ...mountResult,
            diagnosedOutOfOrderChoice,
            noPrerequisiteLeak,
            noAnswerLeak,
            distinctHypothesesCounted,
            downstreamRemainsSelectable,
            undoRestoresChoices,
            complete: completion.complete,
            selected: completion.selected,
            ...layout
        };
        if (errors.length)
            throw new Error(`Browser errors: ${JSON.stringify(errors)}`);
        if (!result.initiallyEnabled || !result.diagnosedOutOfOrderChoice || !result.noPrerequisiteLeak || !result.noAnswerLeak ||
            !result.distinctHypothesesCounted || !result.downstreamRemainsSelectable ||
            !result.undoRestoresChoices || !result.complete) {
            throw new Error(`Learner-choice regression at ${viewport.width}px: ${JSON.stringify(result)}`);
        }
        if (result.renderedMath < 5 || result.rawDelimiters || result.horizontalOverflow) {
            throw new Error(`KaTeX/layout regression at ${viewport.width}px: ${JSON.stringify(result)}`);
        }
        console.log(JSON.stringify({ viewport, ...result }));
        await page.close();
    }
}
finally {
    await browser?.close();
    server.kill("SIGTERM");
}
