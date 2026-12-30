import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..").split("\\").join("/");
const PORT = 4222;
const PREFIX = "/bsme-reviewer";
const URL = `http://127.0.0.1:${PORT}${PREFIX}/`;

const serverCode = `
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = ${JSON.stringify(ROOT)};
const PREFIX = "${PREFIX}";
const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/" || url === "") { res.writeHead(302, { Location: PREFIX + "/" }); res.end(); return; }
  if (url !== PREFIX && !url.startsWith(PREFIX + "/")) { res.writeHead(404); res.end("prefix missing"); return; }
  let rel = url === PREFIX ? "/" : url.slice(PREFIX.length);
  if (rel === "/" || rel === "") rel = "/index.html";
  const file = path.join(ROOT, rel);
  if (!file.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("404 " + rel); return; }
    const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});
server.listen(${PORT}, "127.0.0.1", () => console.log("ready"));
`;

const serverFile = path.join(ROOT, "tmp", "subfolder_verify_server.cjs");
fs.mkdirSync(path.dirname(serverFile), { recursive: true });
fs.writeFileSync(serverFile, serverCode, "utf8");

const server = spawn(process.execPath, [serverFile], { stdio: "ignore" });

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(URL);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Subfolder verification server did not start.");
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  const failed: string[] = [];
  page.on("response", response => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  page.on("requestfailed", request => failed.push(`FAILED ${request.url()} ${request.failure()?.errorText}`));

  await page.goto(URL, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(
    () => performance.getEntriesByName("bsme:app-ready").length > 0,
    null,
    { timeout: 60000 }
  );

  if (failed.length > 0) {
    throw new Error(`Subfolder app had failed module requests:\n${failed.join("\n")}`);
  }

  const appReady = await page.evaluate(() => performance.getEntriesByName("bsme:app-ready").length);
  if (appReady < 1) throw new Error("App did not initialize in subfolder.");

  const manifestHref = await page.evaluate(() => document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? null);
  if (!manifestHref || !manifestHref.includes("manifest.webmanifest")) {
    throw new Error("Manifest link is missing in subfolder app.");
  }

  await context.close();
  console.log("Subfolder boot check passed.");
} finally {
  if (browser) await browser.close();
  server.kill();
  try { fs.unlinkSync(serverFile); } catch {}
}
