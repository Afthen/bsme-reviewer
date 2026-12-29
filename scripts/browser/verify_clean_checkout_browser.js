import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
const port = Number(process.env.CLEAN_CHECKOUT_PORT || 4179);
const baseUrl = `http://127.0.0.1:${port}/`;
const artifacts = process.env.BROWSER_ARTIFACTS_DIR || "browser-artifacts";
await fs.mkdir(artifacts, { recursive: true });
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    stdio: "ignore"
});
let browser;
let page;
const diagnostics = { url: baseUrl, port, pageErrors: [], consoleErrors: [], failedRequests: [], httpErrors: [] };
try {
    let ready = false;
    for (let attempt = 0; attempt < 80; attempt++) {
        if (server.exitCode !== null)
            throw new Error(`Static server exited with code ${server.exitCode}`);
        try {
            const response = await fetch(baseUrl);
            if (response.ok) {
                ready = true;
                break;
            }
        }
        catch { }
        await delay(100);
    }
    assert.equal(ready, true, "Python static server did not become ready");
    const registry = await fetch(new URL("src/topics/index.js", baseUrl));
    assert.equal(registry.status, 200, "Generated topic registry is not served");
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on("pageerror", error => diagnostics.pageErrors.push(error.stack || error.message));
    page.on("console", message => {
        if (message.type() === "error")
            diagnostics.consoleErrors.push(message.text());
    });
    page.on("requestfailed", request => diagnostics.failedRequests.push({
        url: request.url(), error: request.failure()?.errorText || "unknown"
    }));
    page.on("response", response => {
        if (response.status() >= 400)
            diagnostics.httpErrors.push({
                url: response.url(), status: response.status()
            });
    });
    await page.goto(baseUrl, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
    diagnostics.title = await page.title();
    diagnostics.appReady = true;
    assert.match(diagnostics.title, /Engineering Reviewer/i);
    assert.deepEqual(diagnostics.pageErrors, []);
    assert.deepEqual(diagnostics.consoleErrors, []);
    assert.deepEqual(diagnostics.httpErrors, []);
    assert.deepEqual(diagnostics.failedRequests, []);
    console.log(JSON.stringify({
        check: "clean-checkout-static-server-browser",
        title: diagnostics.title,
        appReady: diagnostics.appReady,
        pageErrors: diagnostics.pageErrors,
        httpErrors: diagnostics.httpErrors,
        failedRequests: diagnostics.failedRequests
    }, null, 2));
}
catch (error) {
    diagnostics.error = error.stack || error.message;
    if (page) {
        try {
            await page.screenshot({ path: `${artifacts}/clean-checkout-failure.png`, fullPage: true });
        }
        catch { }
    }
    await fs.writeFile(`${artifacts}/clean-checkout-diagnostics.json`, JSON.stringify(diagnostics, null, 2));
    process.stderr.write(JSON.stringify(diagnostics, null, 2) + "\\n");
    throw error;
}
finally {
    if (browser)
        await browser.close();
    server.kill("SIGTERM");
}
