import fs from "node:fs";
import { mkdir } from "node:fs/promises";
import { withBrowserCase } from "@scripts/browser/browser_test_harness.js";
const axeSource = fs.readFileSync(new URL("../../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const scenarios = [
    { id: "launcher", ready: "#view-study .study-launcher-start" },
    { id: "problem", activity: "problem", ready: "#view-problem #p-title" },
    { id: "mcq", activity: "mcq", ready: "#mcq-stage .mcq-option-btn" },
    { id: "equation-selection", activity: "equation-selection", ready: "#view-study .equation-selection-choice" },
    { id: "unit-conversion", activity: "unit-conversion", ready: "#view-study .unit-conversion-answer-input" }
];
const viewports = [
    { id: "desktop", viewport: { width: 1365, height: 900 }, mobile: false },
    { id: "mobile", viewport: { width: 390, height: 844 }, mobile: true }
];
const storageSeed = {
    "bsme.selectedTopicIds": JSON.stringify(["shafting_rigidity_deflection"]),
    "bsme.selectedMcqIds": JSON.stringify(["mcq_pipe_cns_01_psychrometrics"]),
    "bsme.themeMode": "light",
    "bsme.studyActivityTypes.v1": JSON.stringify([])
};
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const reports = [];
async function scan(page, label) {
    await page.evaluate(async () => {
        const finiteAnimations = document.getAnimations().filter(animation => {
            const timing = animation.effect?.getComputedTiming();
            return Number.isFinite(timing?.endTime) &&
                (animation.playState === "running" || animation.playState === "pending");
        });
        await Promise.all(finiteAnimations.map(animation => animation.finished.catch(() => undefined)));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const result = await page.evaluate(async ({ label, tags }) => {
        const axeResult = await window.axe.run(document, {
            runOnly: { type: "tag", values: tags },
            resultTypes: ["violations", "incomplete"]
        });
        const visibleControls = [...document.querySelectorAll("a[href],button,input,select,textarea,[role='button'],[role='checkbox'],[role='treeitem'],[role='tab']")].filter(element => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 &&
                style.display !== "none" && style.visibility !== "hidden";
        }).map(element => ({
            tag: element.tagName,
            id: element.id || null,
            role: element.getAttribute("role"),
            name: element.getAttribute("aria-label") ||
                element.getAttribute("title") ||
                (element.innerText || element.textContent || "").trim().slice(0, 120),
            tabIndex: element.tabIndex,
            disabled: Boolean(element.disabled),
            inert: Boolean(element.closest("[inert]"))
        }));
        return {
            label,
            title: document.title,
            theme: document.documentElement.dataset.theme || null,
            themeTokens: {
                successEmphasis: getComputedStyle(document.documentElement).getPropertyValue('--success-emphasis').trim(),
                buttonPrimaryBackground: getComputedStyle(document.documentElement).getPropertyValue('--button-primary-bg').trim(),
                buttonPrimaryText: getComputedStyle(document.documentElement).getPropertyValue('--button-primary-text').trim()
            },
            url: location.pathname,
            violations: axeResult.violations.map(item => ({
                id: item.id,
                impact: item.impact,
                help: item.help,
                helpUrl: item.helpUrl,
                description: item.description,
                nodes: item.nodes.map(node => ({
                    target: node.target,
                    html: node.html,
                    failureSummary: node.failureSummary
                }))
            })),
            incomplete: axeResult.incomplete.map(item => ({
                id: item.id,
                impact: item.impact,
                help: item.help,
                nodes: item.nodes.map(node => ({
                    target: node.target,
                    html: node.html,
                    summary: node.failureSummary
                }))
            })),
            visibleControls,
            // These are final computed styles after the complete GitHub theme
            // cascade, not token-only declarations. Transparent backgrounds and
            // focus-only states still require separate manual/interactive review.
            renderedStyleSamples: [...document.querySelectorAll("button,a[href],input,select,textarea,[role='button'],[role='checkbox'],[role='treeitem'],[role='tab'],svg,[data-octicon],.badge,.study-launcher-item,.mcq-progress-label")].filter(element => {
                const style = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0 &&
                    style.display !== "none" && style.visibility !== "hidden";
            }).map(element => {
                const style = getComputedStyle(element);
                return {
                    tag: element.tagName,
                    id: element.id || null,
                    className: typeof element.className === "string" ? element.className : null,
                    role: element.getAttribute("role"),
                    text: (element.innerText || element.textContent || "").trim().slice(0, 100),
                    color: style.color,
                    backgroundColor: style.backgroundColor,
                    borderColor: style.borderColor,
                    outlineColor: style.outlineColor,
                    outlineStyle: style.outlineStyle,
                    outlineWidth: style.outlineWidth,
                    boxShadow: style.boxShadow,
                    opacity: style.opacity,
                    disabled: Boolean(element.disabled),
                    fontSize: style.fontSize,
                    fontWeight: style.fontWeight
                };
            }),
            contrastTargets: [...document.querySelectorAll("#mcq-toolbar-progress, .btn-generate-next > span")].map(element => {
                const ancestors = [];
                for (let current = element; current && ancestors.length < 7; current = current.parentElement) {
                    const style = getComputedStyle(current);
                    ancestors.push({
                        tag: current.tagName,
                        id: current.id || null,
                        className: typeof current.className === "string" ? current.className : null,
                        color: style.color,
                        backgroundColor: style.backgroundColor,
                        opacity: style.opacity,
                        filter: style.filter,
                        mixBlendMode: style.mixBlendMode,
                        backgroundImage: style.backgroundImage,
                        backgroundBlendMode: style.backgroundBlendMode,
                        before: (() => {
                            const pseudo = getComputedStyle(current, "::before");
                            return { content: pseudo.content, backgroundColor: pseudo.backgroundColor, backgroundImage: pseudo.backgroundImage, opacity: pseudo.opacity };
                        })(),
                        after: (() => {
                            const pseudo = getComputedStyle(current, "::after");
                            return { content: pseudo.content, backgroundColor: pseudo.backgroundColor, backgroundImage: pseudo.backgroundImage, opacity: pseudo.opacity };
                        })()
                    });
                }
                return { text: (element.textContent || "").trim(), ancestors };
            })
        };
    }, { label, tags });
    return result;
}
for (const viewport of viewports) {
    for (const scenario of scenarios) {
        const report = await withBrowserCase({
            name: `axe-${viewport.id}-${scenario.id}`,
            viewport: viewport.viewport,
            mobile: viewport.mobile,
            storageSeed,
            artifactsDirectory: "accessibility-artifacts/browser-failures"
        }, async ({ page }) => {
            await page.addScriptTag({ content: axeSource });
            if (scenario.activity) {
                if (viewport.mobile)
                    await page.locator("#btn-hamburger").click();
                await page.locator("#study-activity-selector .study-modes-actions button")
                    .filter({ hasText: "Clear" }).click();
                await page.locator(`#study-activity-selector [data-activity-type="${scenario.activity}"]`).click();
                await page.locator("#btn-close-sidebar").click();
                await page.locator("#view-study .study-launcher-start")
                    .waitFor({ state: "visible", timeout: 15000 });
                await page.locator("#view-study .study-launcher-start").click();
                await page.locator(scenario.ready).first()
                    .waitFor({ state: "visible", timeout: 60000 });
            }
            else {
                await page.locator(scenario.ready).first()
                    .waitFor({ state: "visible", timeout: 15000 });
            }
            const label = `${viewport.id}/${scenario.id}`;
            return scan(page, label);
        });
        reports.push(report);
        const violations = report.violations.reduce((sum, item) => sum + item.nodes.length, 0);
        console.log(JSON.stringify({
            scenario: report.label,
            violationRules: report.violations.length,
            violationNodes: violations,
            incompleteRules: report.incomplete.length
        }));
        if (scenario.id === "mcq") {
            console.log(JSON.stringify({
                scenario: report.label,
                themeTokens: report.themeTokens,
                contrastTargets: report.contrastTargets,
                renderedTargets: report.renderedStyleSamples.filter(item => item.id === "mcq-toolbar-progress" || item.className?.includes("btn-generate-next")),
                accessibilityFindings: report.violations.map(item => ({
                    id: item.id,
                    impact: item.impact,
                    help: item.help,
                    nodes: item.nodes.map(node => ({
                        target: node.target,
                        html: node.html,
                        failureSummary: node.failureSummary
                    }))
                }))
            }, null, 2));
        }
        if (scenario.id === "problem") {
            console.log(JSON.stringify({
                scenario: report.label,
                accessibilityFindings: report.violations.map(item => ({
                    id: item.id,
                    impact: item.impact,
                    help: item.help,
                    nodes: item.nodes.map(node => ({
                        target: node.target,
                        failureSummary: node.failureSummary
                    }))
                }))
            }, null, 2));
            const blockingFindings = report.violations.filter(item => item.impact === "critical" || item.impact === "serious");
            if (blockingFindings.length > 0) {
                throw new Error(report.label + " has serious or critical accessibility findings: " +
                    blockingFindings.map(item => item.id).join(", "));
            }
        }
        const blockingFindings = report.violations.filter(item => item.impact === "critical" || item.impact === "serious");
        if (blockingFindings.length > 0) {
            throw new Error(report.label + " has serious or critical accessibility findings: " +
                blockingFindings.map(item => item.id).join(", "));
        }
    }
}
const outputDirectory = process.env.A11Y_OUT || "accessibility-artifacts";
await mkdir(outputDirectory, { recursive: true });
const outputPath = `${outputDirectory}/axe-baseline.json`;
fs.writeFileSync(outputPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    axeVersion: "4.10.3",
    tags,
    note: "Diagnostic baseline only. Axe findings require human triage; zero automated findings do not establish WCAG conformance.",
    reports
}, null, 2));
const totals = reports.reduce((result, report) => {
    result.scenarios += 1;
    result.violationRules += report.violations.length;
    result.violationNodes += report.violations.reduce((sum, item) => sum + item.nodes.length, 0);
    result.incompleteRules += report.incomplete.length;
    return result;
}, { scenarios: 0, violationRules: 0, violationNodes: 0, incompleteRules: 0 });
console.log(JSON.stringify({ outputPath, totals }, null, 2));
