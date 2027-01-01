import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const PORT = 4173;
const SCREEN = process.argv[2] ?? "study";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);
  let filePath = path.join(ROOT, decodeURIComponent(url.pathname));
  if (filePath.endsWith("/")) filePath += "index.html";
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    response.statusCode = 404;
    response.end("not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  response.setHeader("Content-Type", MIME[ext] ?? "application/octet-stream");
  fs.createReadStream(filePath).pipe(response);
});

await new Promise<void>(resolve => server.listen(PORT, "127.0.0.1", resolve));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });

if (SCREEN === "mastery") {
  await page.getByRole("button", { name: "Mastery", exact: true }).click();
  await page.locator(".mastery-view").waitFor({ state: "visible", timeout: 15000 });
} else if (SCREEN === "mock-exam") {
  await page.getByRole("button", { name: "Mock exam", exact: true }).click();
  await page.locator(".mele-exam-view").waitFor({ state: "visible", timeout: 15000 });
} else if (SCREEN === "atlas") {
  await page.getByRole("button", { name: "Atlas", exact: true }).click();
}

const outDir = path.join(ROOT, "screenshots");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${SCREEN}.png`);
await page.screenshot({ path: outPath, fullPage: true });
console.log(`screenshot saved: ${outPath}`);

await browser.close();
server.close();