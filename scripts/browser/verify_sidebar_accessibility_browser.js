import assert from "node:assert/strict";
import { withBrowserCase } from "@scripts/browser/browser_test_harness.js";
const scenarios = [
    { id: "desktop", viewport: { width: 1365, height: 900 }, mobile: false },
    { id: "mobile", viewport: { width: 390, height: 844 }, mobile: true }
];
for (const scenario of scenarios) {
    await withBrowserCase({
        name: `sidebar-accessibility-${scenario.id}`,
        viewport: scenario.viewport,
        mobile: scenario.mobile,
        artifactsDirectory: "github-interface-artifacts/sidebar-accessibility"
    }, async ({ page }) => {
        const drawer = page.locator("#sidebar-drawer");
        const hamburger = page.locator("#btn-hamburger");
        const closeButton = page.locator("#btn-close-sidebar");
        const state = () => page.evaluate(() => {
            const node = document.getElementById("sidebar-drawer");
            const main = document.querySelector("main");
            const header = document.querySelector(".primer-global-header");
            return {
                desktop: matchMedia("(min-width: 769px)").matches,
                open: matchMedia("(min-width: 769px)").matches
                    ? !node.classList.contains("collapsed")
                    : node.classList.contains("open"),
                ariaHidden: node.getAttribute("aria-hidden"),
                ariaModal: node.getAttribute("aria-modal"),
                role: node.getAttribute("role"),
                inert: node.inert,
                mainInert: Boolean(main?.inert),
                headerInert: Boolean(header?.inert),
                hamburgerExpanded: document.getElementById("btn-hamburger")?.getAttribute("aria-expanded"),
                activeId: document.activeElement?.id || null
            };
        });
        const initial = await state();
        assert.equal(initial.desktop, !scenario.mobile);
        assert.equal(initial.open, !scenario.mobile, "initial drawer state must match responsive layout");
        assert.equal(initial.ariaHidden, String(scenario.mobile));
        assert.equal(initial.inert, scenario.mobile);
        if (scenario.mobile) {
            await hamburger.click();
            await page.waitForFunction(() => {
                const node = document.getElementById("sidebar-drawer");
                return node?.getAttribute("aria-modal") === "true" &&
                    node.inert === false &&
                    document.querySelector("main")?.inert === true;
            });
            assert.equal((await state()).activeId, "btn-close-sidebar");
            const focusableIds = await drawer.evaluate(node => [...node.querySelectorAll("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])")].filter(element => !element.hidden && element.getAttribute("aria-hidden") !== "true")
                .map(element => element.id));
            assert.ok(focusableIds.length >= 2, "mobile modal must expose multiple keyboard stops");
            await page.keyboard.press("Shift+Tab");
            assert.equal((await state()).activeId, focusableIds.at(-1), "Shift+Tab from first control wraps to last");
            await page.keyboard.press("Tab");
            assert.equal((await state()).activeId, focusableIds[0], "Tab from last control wraps to first");
            await page.keyboard.press("Escape");
            await page.waitForFunction(() => {
                const node = document.getElementById("sidebar-drawer");
                return node?.getAttribute("aria-hidden") === "true" && node.inert === true &&
                    document.querySelector("main")?.inert === false;
            });
            assert.equal((await state()).activeId, "btn-hamburger", "Escape restores focus to the hamburger");
        }
        else {
            await closeButton.click();
            await page.waitForFunction(() => {
                const node = document.getElementById("sidebar-drawer");
                return node?.getAttribute("aria-hidden") === "true" && node.inert === true;
            });
            assert.equal((await state()).activeId, "btn-hamburger", "desktop close restores focus to the hamburger");
            await page.keyboard.press("Tab");
            assert.equal(await drawer.evaluate(node => node.contains(document.activeElement)), false, "Tab must not focus a descendant of the collapsed desktop drawer");
        }
        // The exported programmatic path must use the same state synchronizer.
        await page.evaluate(async () => {
            const sidebar = await import("@ui/sidebar_view.js");
            sidebar.openSidebar();
        });
        await page.waitForFunction(() => {
            const node = document.getElementById("sidebar-drawer");
            const mobile = matchMedia("(max-width: 768px)").matches;
            return node?.getAttribute("aria-hidden") === "false" && node.inert === false &&
                (!mobile || node.getAttribute("aria-modal") === "true");
        });
        assert.equal((await state()).open, true);
        // Cross both directions over the 769px breakpoint while open. The
        // drawer must preserve open intent and release/reapply modal isolation.
        await page.setViewportSize({ width: scenario.mobile ? 1365 : 390, height: 900 });
        await page.waitForFunction(() => {
            const node = document.getElementById("sidebar-drawer");
            const desktop = matchMedia("(min-width: 769px)").matches;
            return desktop
                ? !node?.classList.contains("open") && !node?.classList.contains("collapsed") &&
                    node.getAttribute("aria-modal") === null && document.querySelector("main")?.inert === false
                : node?.classList.contains("open") && node.getAttribute("aria-modal") === "true" &&
                    document.querySelector("main")?.inert === true;
        });
        assert.equal((await state()).open, true);
        const final = await state();
        console.log(JSON.stringify({ check: "sidebar-accessibility", scenario: scenario.id, initial, final, focusableIds: scenario.mobile ? "verified" : undefined }));
    });
}
