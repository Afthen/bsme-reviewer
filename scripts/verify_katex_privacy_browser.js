import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { startStaticServer } from "./browser_test_harness.js";

const server = await startStaticServer(process.cwd());
let browser;
try {
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const requests = [];
  const pageErrors = [];
  await context.route("https://cdn.jsdelivr.net/**", route => route.abort("internetdisconnected"));
  const page = await context.newPage();
  page.on("request", request => requests.push({ url: request.url(), method: request.method(), postData: request.postData() }));
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(server.url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });

  const expectedExternal = new Set([
    "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css",
    "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js",
    "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/contrib/auto-render.min.js"
  ]);
  const external = requests.filter(request => new URL(request.url).origin !== new URL(server.url).origin);
  assert.deepEqual(new Set(external.map(request => request.url)), expectedExternal, "only the three documented KaTeX assets may be requested externally");
  assert.ok(external.every(request => request.method === "GET" && request.postData === null), "external requests must not carry learner payloads");
  assert.equal(await page.evaluate(() => Boolean(window.katex || window.renderMathInElement)), false, "blocked CDN assets must remain unavailable");

  const fallback = await page.evaluate(async () => {
    const { renderEquationSelectionView } = await import("../src/ui/equation_selection_view.js");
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
      rawTexVisible: nodes.some(node => node.textContent.includes("$") && /[a-z]/i.test(node.textContent)),
      renderedMathCount: root.querySelectorAll(".katex").length,
      fallbackTitles: nodes.filter(node => node.title).length,
      accessibleFallbackCount: nodes.filter(node => node.getAttribute("aria-label")?.includes("Math renderer unavailable")).length
    };
  });
  assert.ok(fallback.fallbackCount > 0, "math should receive the explicit fallback class");
  assert.equal(fallback.rawTexVisible, true, "literal TeX fallback must remain visible to the learner");
  assert.ok(fallback.fallbackTitles > 0, "fallback must explain why source notation is shown");
  assert.equal(fallback.accessibleFallbackCount, fallback.fallbackCount, "fallback reason must be exposed to assistive technology");
  assert.equal(fallback.renderedMathCount, 0, "blocked KaTeX must not leave partially rendered math");
  assert.deepEqual(pageErrors, [], "offline math assets must not cause uncaught application errors");
  console.log(JSON.stringify({ check: "katex-cdn-privacy-and-offline-fallback", externalRequests: external, fallback, pageErrors }));
  await context.close();
} finally {
  await browser?.close();
  await server.close();
}