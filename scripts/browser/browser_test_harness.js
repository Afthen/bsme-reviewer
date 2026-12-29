import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
const CONTENT_TYPES = new Map([
    [".css", "text/css; charset=utf-8"],
    [".html", "text/html; charset=utf-8"],
    [".ico", "image/x-icon"],
    [".jpeg", "image/jpeg"],
    [".jpg", "image/jpeg"],
    [".js", "text/javascript; charset=utf-8"],
    [".json", "application/json; charset=utf-8"],
    [".png", "image/png"],
    [".svg", "image/svg+xml"],
    [".txt", "text/plain; charset=utf-8"],
    [".webp", "image/webp"],
    [".woff", "font/woff"],
    [".woff2", "font/woff2"],
    [".wasm", "application/wasm"]
]);
function safeName(value) {
    return String(value || "browser-case").replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, "") || "browser-case";
}
async function startStaticServer(rootDirectory) {
    const root = path.resolve(rootDirectory);
    const server = createServer(async (request, response) => {
        if (request.method !== "GET" && request.method !== "HEAD") {
            response.writeHead(405, { allow: "GET, HEAD" }).end();
            return;
        }
        let pathname;
        try {
            pathname = decodeURIComponent(new URL(request.url || "/", "http://127.0.0.1").pathname);
        }
        catch {
            response.writeHead(400).end("Bad request");
            return;
        }
        if (pathname === "/")
            pathname = "/index.html";
        const filename = path.resolve(root, `.${pathname}`);
        if (filename !== root && !filename.startsWith(root + path.sep)) {
            response.writeHead(403).end("Forbidden");
            return;
        }
        try {
            const body = await readFile(filename);
            response.writeHead(200, {
                "content-type": CONTENT_TYPES.get(path.extname(filename).toLowerCase()) || "application/octet-stream",
                "cache-control": "no-store",
                "content-length": body.length,
                "x-content-type-options": "nosniff"
            });
            response.end(request.method === "HEAD" ? undefined : body);
        }
        catch (error) {
            const status = error?.code === "ENOENT" || error?.code === "EISDIR" ? 404 : 500;
            response.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
            response.end(status === 404 ? "Not found" : "Static test server error");
        }
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    if (!address || typeof address === "string")
        throw new Error("Static test server did not expose a TCP address.");
    return {
        url: `http://127.0.0.1:${address.port}/`,
        close: () => new Promise(resolve => {
            server.close(() => resolve());
            server.closeAllConnections?.();
        })
    };
}
/**
 * Run one isolated browser case against the real static application.
 *
 * storageSeed and seed are test preconditions only. Actions under test must use
 * Playwright locators, keyboard, navigation, and reload APIs—not page-side
 * synthetic clicks or DOM mutation.
 */
export async function withBrowserCase({ name, rootDirectory = process.cwd(), artifactsDirectory = "browser-artifacts", viewport = { width: 1365, height: 900 }, mobile = false, storageSeed = {}, seed, timeout = 60000 }, run) {
    if (typeof run !== "function")
        throw new TypeError("withBrowserCase requires a test callback.");
    const label = safeName(name);
    const diagnostics = { name: label, viewport, pageErrors: [], consoleErrors: [], failedRequests: [], httpErrors: [], serverErrors: [] };
    let server;
    let browser;
    let context;
    let page;
    let tracing = false;
    let artifactsWritten = false;
    const writeFailureArtifacts = async (error) => {
        if (artifactsWritten)
            return;
        artifactsWritten = true;
        await mkdir(artifactsDirectory, { recursive: true });
        diagnostics.failure = { name: error?.name, message: error?.message, stack: error?.stack };
        if (page && !page.isClosed()) {
            diagnostics.url = page.url();
            try {
                Object.assign(diagnostics, await page.evaluate(() => ({
                    documentReadyState: document.readyState,
                    appReadyMarks: performance.getEntriesByName("bsme:app-ready").length,
                    scriptSources: Array.from(document.scripts, script => script.src || "inline")
                })));
            }
            catch (diagnosticError) {
                diagnostics.domSnapshotError = diagnosticError?.message || String(diagnosticError);
            }
            try {
                await page.screenshot({
                    path: path.join(artifactsDirectory, `${label}.png`),
                    fullPage: true,
                    timeout: 15000
                });
            }
            catch (screenshotError) {
                diagnostics.screenshotError = screenshotError.message;
            }
        }
        if (tracing && context) {
            try {
                await context.tracing.stop({ path: path.join(artifactsDirectory, `${label}.trace.zip`) });
                tracing = false;
            }
            catch (traceError) {
                diagnostics.traceError = traceError.message;
            }
        }
        await writeFile(path.join(artifactsDirectory, `${label}.json`), JSON.stringify(diagnostics, null, 2));
        console.error("[browser] " + label + " failure diagnostics:\n" + JSON.stringify(diagnostics, null, 2));
    };
    try {
        server = await startStaticServer(rootDirectory);
        browser = await chromium.launch({
            headless: true,
            args: ["--no-sandbox", "--disable-dev-shm-usage"]
        });
        context = await browser.newContext({
            viewport,
            ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})
        });
        if (seed !== undefined || Object.keys(storageSeed).length) {
            await context.addInitScript(({ randomSeed, storage }) => {
                for (const [key, value] of Object.entries(storage)) {
                    localStorage.setItem(key, String(value));
                }
                if (randomSeed !== null) {
                    let state = randomSeed >>> 0;
                    Math.random = () => {
                        state = (state + 0x6D2B79F5) >>> 0;
                        let value = state;
                        value = Math.imul(value ^ (value >>> 15), value | 1);
                        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
                        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
                    };
                }
            }, { randomSeed: seed ?? null, storage: storageSeed });
        }
        await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
        tracing = true;
        page = await context.newPage();
        page.setDefaultTimeout(15000);
        page.on("pageerror", error => diagnostics.pageErrors.push(error.stack || error.message));
        page.on("console", message => {
            if (message.type() === "error")
                diagnostics.consoleErrors.push(message.text());
        });
        page.on("requestfailed", request => diagnostics.failedRequests.push({
            url: request.url(),
            method: request.method(),
            error: request.failure()?.errorText || "unknown"
        }));
        page.on("response", response => {
            if (response.status() >= 400) {
                const failure = { url: response.url(), status: response.status() };
                diagnostics.httpErrors.push(failure);
                if (response.status() >= 500)
                    diagnostics.serverErrors.push(failure);
            }
        });
        await page.goto(server.url, { waitUntil: "load", timeout });
        await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout });
        const result = await run({ page, context, url: server.url, diagnostics });
        if (diagnostics.pageErrors.length || diagnostics.serverErrors.length) {
            throw new Error(`Browser runtime errors in ${label}: ${JSON.stringify({
                pageErrors: diagnostics.pageErrors,
                serverErrors: diagnostics.serverErrors
            })}`);
        }
        await context.tracing.stop();
        tracing = false;
        return result;
    }
    catch (error) {
        await writeFailureArtifacts(error);
        throw error;
    }
    finally {
        if (tracing && context) {
            try {
                await context.tracing.stop();
            }
            catch { }
        }
        await context?.close().catch(() => { });
        await browser?.close().catch(() => { });
        await server?.close().catch(() => { });
    }
}
export { startStaticServer };
