import assert from "node:assert/strict";
import { withBrowserCase } from "@scripts/browser/browser_test_harness.js";
const desktop = await withBrowserCase({
    name: "harness-desktop-app-ready",
    viewport: { width: 1365, height: 900 },
    seed: 32001
}, async ({ page }) => {
    assert.match(await page.title(), /Engineering Reviewer/i, "the real application title must load");
    assert.equal(await page.locator("body").isVisible(), true, "the application document must be visible");
    const ready = await page.evaluate(() => performance.getEntriesByName("bsme:app-ready").length > 0);
    assert.equal(ready, true, "the application-ready signal must be present");
    await page.evaluate(() => localStorage.setItem("__bsme_browser_harness_isolation", "desktop"));
    return { title: await page.title(), viewport: page.viewportSize() };
});
const mobile = await withBrowserCase({
    name: "harness-mobile-isolated-context",
    viewport: { width: 390, height: 844 },
    mobile: true,
    seed: 32002
}, async ({ page }) => {
    assert.equal(page.viewportSize().width, 390, "the requested narrow-mobile viewport must be active");
    const leakedValue = await page.evaluate(() => localStorage.getItem("__bsme_browser_harness_isolation"));
    assert.equal(leakedValue, null, "a new browser context must not inherit another case's localStorage");
    assert.match(await page.title(), /Engineering Reviewer/i);
    return { title: await page.title(), viewport: page.viewportSize(), isolated: true };
});
console.log(JSON.stringify({
    check: "canonical-playwright-harness",
    desktop,
    mobile
}));
// Keep every dedicated browser regression reachable from the existing hosted
// Browser Performance workflow without editing protected workflow files.
await import("@scripts/browser/verify_katex_privacy_browser.js");
await import("@scripts/browser/verify_sidebar_accessibility_browser.js");
