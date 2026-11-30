import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const PORT = Number(process.env.BROWSER_BENCH_PORT || 4173);
const URL = `http://127.0.0.1:${PORT}/`;
const REPETITIONS = Math.max(3, Number(process.env.BROWSER_BENCH_REPETITIONS || 5));
const CPU_THROTTLE = Math.max(1, Number(process.env.BROWSER_BENCH_CPU_THROTTLE || 4));

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)];
}

function summarize(values) {
  if (!values.length) {
    return { median: null, p95: null, min: null, max: null };
  }
  return {
    median: Number(percentile(values, 0.5).toFixed(2)),
    p95: Number(percentile(values, 0.95).toFixed(2)),
    min: Number(Math.min(...values).toFixed(2)),
    max: Number(Math.max(...values).toFixed(2))
  };
}

async function waitForServer(server) {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(`Static server exited with code ${server.exitCode}`);
    try {
      const response = await fetch(URL);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Static server did not become ready.");
}

async function measureViewport(browser, device) {
  const runs = [];
  for (let iteration = 0; iteration < REPETITIONS; iteration++) {
    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: device.deviceScaleFactor,
      isMobile: device.isMobile,
      hasTouch: device.hasTouch
    });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequests = [];
    const httpErrors = [];
    page.on("pageerror", error => pageErrors.push(error.stack || error.message));
    page.on("console", message => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("requestfailed", request => {
      failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" });
    });
    page.on("response", response => {
      if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() });
    });
    const client = await context.newCDPSession(page);
    await client.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
    await page.addInitScript(() => {
      window.__bsmeLongTasks = [];
      window.__bsmeLcp = 0;
      try {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) window.__bsmeLongTasks.push(entry.duration);
        }).observe({ type: "longtask", buffered: true });
      } catch {}
      try {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) window.__bsmeLcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
    });

    await page.goto(URL, { waitUntil: "load", timeout: 60000 });
    try {
      await page.waitForFunction(
        () => performance.getEntriesByName("bsme:app-ready").length > 0,
        null,
        { timeout: 60000 }
      );
    } catch (error) {
      let pageState = null;
      try {
        pageState = await page.evaluate(() => ({
          readyState: document.readyState,
          title: document.title,
          marks: performance.getEntriesByType("mark").map(entry => entry.name),
          navigation: (() => {
            const nav = performance.getEntriesByType("navigation")[0];
            return nav ? {
              domContentLoadedEventEnd: nav.domContentLoadedEventEnd,
              loadEventEnd: nav.loadEventEnd
            } : null;
          })(),
          scripts: [...document.scripts].map(script => script.src || script.type || "inline")
        }));
      } catch (diagnosticError) {
        pageState = { diagnosticError: diagnosticError.message };
      }
      throw new Error([
        `Timed out waiting for bsme:app-ready on ${device.name}, iteration ${iteration + 1}: ${error.message}`,
        `pageState=${JSON.stringify(pageState)}`,
        `pageErrors=${JSON.stringify(pageErrors)}`,
        `consoleErrors=${JSON.stringify(consoleErrors)}`,
        `failedRequests=${JSON.stringify(failedRequests)}`,
        `httpErrors=${JSON.stringify(httpErrors)}`
      ].join("\\n"));
    }

    const navigation = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const mark = name => performance.getEntriesByName(`bsme:${name}`).at(-1)?.startTime ?? null;
      const paint = name => performance.getEntriesByName(name).at(-1)?.startTime ?? null;
      return {
        dom_content_loaded_ms: nav?.domContentLoadedEventEnd ?? null,
        load_event_ms: nav?.loadEventEnd ?? null,
        app_ready_ms: mark("app-ready"),
        custom_mcq_manifests_ready_ms: mark("custom-mcq-manifests-ready"),
        topic_tree_initialized_ms: mark("topic-tree-initialized"),
        first_contentful_paint_ms: paint("first-contentful-paint"),
        largest_contentful_paint_ms: window.__bsmeLcp || null,
        js_heap_used_bytes: performance.memory?.usedJSHeapSize ?? null
      };
    });

    await page.evaluate(() => {
      const drawer = document.getElementById("sidebar-drawer");
      if (!drawer) return;
      if (window.matchMedia("(min-width: 769px)").matches) drawer.classList.add("collapsed");
      else drawer.classList.remove("open");
    });
    const previousTreeMarks = await page.evaluate(
      () => performance.getEntriesByName("bsme:topic-tree-ready").length
    );
    const sidebarStart = await page.evaluate(() => performance.now());
    await page.locator("#btn-hamburger").click();
    await page.waitForFunction(
      previous => performance.getEntriesByName("bsme:topic-tree-ready").length > previous,
      previousTreeMarks,
      { timeout: 60000 }
    );
    const sidebarTreeReadyMs = await page.evaluate(start => {
      const mark = performance.getEntriesByName("bsme:topic-tree-ready").at(-1);
      return mark ? mark.startTime - start : null;
    }, sidebarStart);

    const longTasks = await page.evaluate(() => window.__bsmeLongTasks || []);
    runs.push({
      iteration: iteration + 1,
      ...navigation,
      sidebar_tree_ready_ms: sidebarTreeReadyMs,
      long_task_count: longTasks.length,
      long_task_total_ms: Number(longTasks.reduce((sum, value) => sum + value, 0).toFixed(2)),
      long_task_max_ms: Number(Math.max(0, ...longTasks).toFixed(2))
    });
    await context.close();
  }

  const metricKeys = [
    "dom_content_loaded_ms",
    "load_event_ms",
    "app_ready_ms",
    "custom_mcq_manifests_ready_ms",
    "topic_tree_initialized_ms",
    "first_contentful_paint_ms",
    "largest_contentful_paint_ms",
    "sidebar_tree_ready_ms",
    "long_task_total_ms",
    "long_task_max_ms"
  ];
  const summary = {};
  for (const key of metricKeys) {
    const values = runs.map(run => run[key]).filter(Number.isFinite);
    summary[key] = summarize(values);
  }
  summary.long_task_count = summarize(runs.map(run => run.long_task_count));
  summary.js_heap_used_mb = summarize(
    runs.map(run => run.js_heap_used_bytes).filter(Number.isFinite).map(value => value / (1024 * 1024))
  );
  return { device: device.name, repetitions: REPETITIONS, cpu_throttle: CPU_THROTTLE, summary, runs };
}

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
  stdio: "ignore"
});
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-precise-memory-info"]
  });
  const report = {
    generated_at: new Date().toISOString(),
    url: URL,
    environment: "GitHub Actions Linux runner; Chromium; CPU-throttled",
    devices: await Promise.all([
      measureViewport(browser, {
        name: "desktop-1365x900",
        viewport: { width: 1365, height: 900 },
        deviceScaleFactor: 1,
        isMobile: false,
        hasTouch: false
      }),
      measureViewport(browser, {
        name: "mobile-390x844",
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true
      })
    ])
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\\n`);
  await import("node:fs/promises").then(fs =>
    fs.writeFile("browser-performance.json", JSON.stringify(report, null, 2))
  );
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
