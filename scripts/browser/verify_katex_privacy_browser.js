import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { startStaticServer } from "./browser_test_harness.js";
const server = await startStaticServer(process.cwd());
let browser;
try {
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const origin = new URL(server.url).origin;
    const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
    const requests = [];
    const pageErrors = [];
    const page = await context.newPage();
    page.on("request", request => requests.push(request.url()));
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto(server.url, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
    const external = requests.filter(url => /^https?:/.test(url) && new URL(url).origin !== origin);
    assert.deepEqual(external, [], "the application must not request third-party math assets");
    const runtime = await page.evaluate(() => ({
        katexAvailable: Boolean(window.katex),
        autoRenderAvailable: typeof window.renderMathInElement === "function",
        localAssets: performance.getEntriesByType("resource")
            .map(entry => new URL(entry.name).pathname)
            .filter(path => path.includes("/node_modules/katex/dist/"))
    }));
    assert.equal(runtime.katexAvailable, true);
    assert.equal(runtime.autoRenderAvailable, true);
    for (const asset of [
        "/node_modules/katex/dist/katex.min.css",
        "/node_modules/katex/dist/katex.min.js",
        "/node_modules/katex/dist/contrib/auto-render.min.js"
    ])
        assert.ok(runtime.localAssets.includes(asset), "missing same-origin asset " + asset);
    const rendered = await page.evaluate(async () => {
        const { renderEquationSelectionView } = await import("../../src/ui/equations/equation_selection_view.js");
        const root = document.createElement("main");
        document.body.appendChild(root);
        renderEquationSelectionView(root, {
            givens: ["a", "b"],
            targets: ["x"],
            relations: [{ id: "eq-x", nodes: ["x", "a", "b"], baseFormula: "x = a + b", canonicalTex: "x = a + b" }],
            varsDb: { a: { symbol: "a", name: "A" }, b: { symbol: "b", name: "B" }, x: { symbol: "x", name: "Result" } }
        });
        return {
            fallbackCount: root.querySelectorAll(".equation-selection-math-fallback").length,
            renderedMathCount: root.querySelectorAll(".katex").length
        };
    });
    assert.equal(rendered.fallbackCount, 0);
    assert.ok(rendered.renderedMathCount > 0, "local KaTeX must render equation math");
    assert.deepEqual(pageErrors, [], "local math assets must not cause uncaught application errors");
    const fallbackContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
    await fallbackContext.route("**/node_modules/katex/dist/**", route => route.abort("internetdisconnected"));
    const fallbackPage = await fallbackContext.newPage();
    const fallbackErrors = [];
    fallbackPage.on("pageerror", error => fallbackErrors.push(error.message));
    await fallbackPage.goto(server.url, { waitUntil: "load", timeout: 60000 });
    await fallbackPage.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
    const fallback = await fallbackPage.evaluate(async () => {
        const { renderEquationSelectionView } = await import("../../src/ui/equations/equation_selection_view.js");
        const root = document.createElement("main");
        document.body.appendChild(root);
        renderEquationSelectionView(root, {
            givens: ["a", "b"],
            targets: ["x"],
            relations: [{ id: "eq-x", nodes: ["x", "a", "b"], baseFormula: "x = a + b", canonicalTex: "x = a + b" }],
            varsDb: { a: { symbol: "a", name: "A" }, b: { symbol: "b", name: "B" }, x: { symbol: "x", name: "Result" } }
        });
        const nodes = [...root.querySelectorAll(".equation-selection-math-fallback")];
        return {
            fallbackCount: nodes.length,
            rawTexVisible: nodes.some(node => node.textContent.includes("x = a + b")),
            renderedMathCount: root.querySelectorAll(".katex").length,
            accessibleFallbackCount: nodes.filter(node => node.getAttribute("aria-label")?.includes("Math renderer unavailable")).length
        };
    });
    assert.ok(fallback.fallbackCount > 0);
    assert.equal(fallback.rawTexVisible, true);
    assert.equal(fallback.accessibleFallbackCount, fallback.fallbackCount);
    assert.equal(fallback.renderedMathCount, 0);
    assert.deepEqual(fallbackErrors, []);
    await context.close();
    await fallbackContext.close();
    console.log(JSON.stringify({ check: "katex-local-assets-and-offline-fallback", externalRequests: external, runtime, rendered, fallback, pageErrors, fallbackErrors }));
}
finally {
    await browser?.close();
    await server.close();
}
