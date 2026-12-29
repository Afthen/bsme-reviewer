import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { generateProblem } from "../../src/core/problem/problem_gen.js";
import { PROBLEM_SESSION_STORAGE_KEY, saveProblemSession } from "../../src/core/problem/problem_session.js";
import { loadTopic } from "../../src/topics/index.js";
import { DEFAULT_QUADRATURE_METHOD } from "../../src/core/physics/numerical_quadrature.js";
const port = 4178, base = `http://127.0.0.1:${port}`;
function seedFor(value) {
    let hash = 2166136261;
    for (const character of value)
        hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    return hash >>> 0;
}
function withSeededRandom(seed, callback) {
    const original = Math.random;
    let state = seed >>> 0;
    Math.random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 0x100000000;
    };
    try {
        return callback();
    }
    finally {
        Math.random = original;
    }
}
async function countColorPixels(page, png, color, tolerance, region, svgRect) {
    return page.evaluate(async ({ source, color, tolerance, region, svgRect }) => {
        const image = new Image();
        image.src = "data:image/png;base64," + source;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        const scaleX = canvas.width / svgRect.width;
        const scaleY = canvas.height / svgRect.height;
        const left = Math.max(0, Math.floor(region.x * scaleX));
        const top = Math.max(0, Math.floor(region.y * scaleY));
        const right = Math.min(canvas.width, Math.ceil((region.x + region.width) * scaleX));
        const bottom = Math.min(canvas.height, Math.ceil((region.y + region.height) * scaleY));
        let pixels = 0;
        for (let y = top; y < bottom; y++) {
            for (let x = left; x < right; x++) {
                const i = (y * canvas.width + x) * 4;
                if (data[i + 3] > 0 &&
                    Math.hypot(data[i] - color[0], data[i + 1] - color[1], data[i + 2] - color[2]) <= tolerance)
                    pixels++;
            }
        }
        return { pixels, region: { left, top, right, bottom } };
    }, { source: png.toString("base64"), color, tolerance, region, svgRect });
}
// The Wind Powerplant topic has a stochastic interval-count sampler. Keep the
// real-app visual test deterministic and bounded by materializing one standard
// 12-interval problem before the desktop/mobile browser contexts are created.
const windSourceTopic = await loadTopic("powerplant_design_wind_powerplant");
if (typeof windSourceTopic.instantiate !== "function")
    throw new Error("Wind Powerplant topic must expose its canonical indexed instantiation.");
const windTopic = { ...windSourceTopic, ...windSourceTopic.instantiate(12, DEFAULT_QUADRATURE_METHOD) };
const windProblem = withSeededRandom(seedFor("wind-session"), () => generateProblem(windTopic, () => 0, { mode: "SI", generationProfile: { disableFading: true } }));
if (windProblem?.spatialView?.kind !== "projection-layout" || windProblem.spatialView.projection.id !== "wind-turbine-energy-conversion-projection") {
    throw new Error("Could not create the deterministic Wind Powerplant recursive-view problem session.");
}
const windSessionStorage = { value: null, setItem(_key, value) { this.value = value; } };
if (!saveProblemSession(windTopic.id, windProblem, windSessionStorage) || typeof windSessionStorage.value !== "string") {
    throw new Error("Could not serialize the deterministic Wind Powerplant visual problem session.");
}
const windProblemSession = windSessionStorage.value;
const appScenarios = [
    { name: "shaft", topicId: "shafting_rigidity_deflection", viewKind: "projection-layout", viewId: "shaft-bearing-span-projection" },
    { name: "spur-gears", topicId: "spur_gears", viewKind: "projection-layout", viewId: "spur-gear-pitch-projection" },
    { name: "bevel-gears", topicId: "bevel_gears", viewKind: "projection-layout", viewId: "straight-bevel-gear-pitch-cones-projection" },
    { name: "thick-cylinder", topicId: "pv_thick_walled_cylinders", viewKind: "projection-layout", viewId: "thick-cylinder-radial-section" },
    { name: "boiler", topicId: "powerplant_design_boiler", viewKind: "projection-layout", viewId: "boiler-process-flow-projection" },
    { name: "brayton", topicId: "powerplant_design_brayton_ideal", viewKind: "projection-layout", viewId: "brayton-gas-turbine-process-projection" },
    { name: "actual-brayton", topicId: "powerplant_design_actual_brayton", viewKind: "projection-layout", viewId: "brayton-gas-turbine-process-projection" },
    { name: "diesel-cycle", topicId: "powerplant_design_diesel_cycle", viewKind: "projection-layout", viewId: "diesel-cycle-tv-diagram-projection" },
    { name: "open-feedwater", topicId: "powerplant_design_open_feedwater_heater", viewKind: "projection-layout", viewId: "open-feedwater-heater-flow" },
    { name: "closed-feedwater", topicId: "powerplant_design_closed_feedwater_heater", viewKind: "projection-layout", viewId: "closed-feedwater-heater-flow-projection" },
    { name: "plant-energy", topicId: "powerplant_design_energy_balance", viewKind: "projection-layout", viewId: "powerplant-energy-balance-boundary-projection" },
    { name: "combustion", topicId: "powerplant_design_combustion", viewKind: "projection-layout", viewId: "combustion-process-flow-projection" },
    { name: "wind", topicId: "powerplant_design_wind_powerplant", viewKind: "projection-layout", viewId: "wind-turbine-energy-conversion-projection" },
    { name: "chimney", topicId: "powerplant_design_chimney", viewKind: "projection-layout", viewId: "chimney-natural-draft-flow-projection" }
];
const appProblemSessions = new Map([["wind", windProblemSession]]);
for (const scenario of appScenarios) {
    if (scenario.name === "wind")
        continue;
    const sourceTopic = await loadTopic(scenario.topicId);
    const topic = typeof sourceTopic.instantiate === "function"
        ? { ...sourceTopic, ...sourceTopic.instantiate(12, DEFAULT_QUADRATURE_METHOD) }
        : sourceTopic;
    const problem = withSeededRandom(seedFor(`${scenario.name}:desktop`), () => generateProblem(topic, Math.random, { mode: "SI", generationProfile: { disableFading: true } }));
    if (problem?.spatialView?.kind !== scenario.viewKind ||
        problem.spatialView.projection?.id !== scenario.viewId) {
        throw new Error(`${scenario.name}: deterministic generator did not produce expected spatial view ${scenario.viewId}; got ${problem?.spatialView?.projection?.id ?? "none"}.`);
    }
    const sessionStorage = { value: null, setItem(_key, value) { this.value = value; } };
    if (!saveProblemSession(topic.id, problem, sessionStorage) || typeof sessionStorage.value !== "string") {
        throw new Error(`${scenario.name}: could not serialize deterministic spatial problem session.`);
    }
    appProblemSessions.set(scenario.name, sessionStorage.value);
}
const server = spawn("python3", ["-m", "http.server", String(port)], { stdio: "ignore" });
let browser;
try {
    await mkdir("artifacts", { recursive: true });
    let ready = false;
    for (let i = 0; i < 80; i++) {
        try {
            const r = await fetch(base + "/test/spatial_visual.html");
            if (r.ok) {
                ready = true;
                break;
            }
        }
        catch { }
        await new Promise(r => setTimeout(r, 100));
    }
    if (!ready)
        throw new Error("Spatial visual test server did not start.");
    browser = await chromium.launch({ headless: true });
    for (const viewport of [
        { name: "desktop", width: 1440, height: 1000, dpr: 1 },
        { name: "mobile", width: 390, height: 844, dpr: 2 },
        { name: "narrow-mobile", width: 320, height: 720, dpr: 2 },
        { name: "portrait-tablet", width: 768, height: 1024, dpr: 1 },
        { name: "wide-desktop", width: 2560, height: 1440, dpr: 1 },
        { name: "short-landscape", width: 900, height: 500, dpr: 1 }
    ]) {
        const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.dpr });
        const errors = [];
        let rejectPageError;
        const pageError = new Promise((_, reject) => { rejectPageError = reject; });
        page.on("pageerror", e => { errors.push(e.message); rejectPageError(new Error("Spatial visual fixture failed before readiness: " + e.message)); });
        await page.goto(base + "/test/spatial_visual.html", { waitUntil: "networkidle" });
        await Promise.race([page.waitForFunction(() => document.documentElement.dataset.spatialReady === "true"), pageError]);
        const report = await page.evaluate(() => {
            const figures = [...document.querySelectorAll(".spatial-figure")], svgs = figures.map(f => f.querySelector("svg"));
            const warnings = [...document.querySelectorAll("[data-overlap-warning='true']")].map(n => (n.closest(".spatial-figure")?.dataset.spatialModel || "unknown") + ":" + n.dataset.spatialLabel);
            const clipped = [...document.querySelectorAll(".spatial-label")].filter(n => { const r = n.getBoundingClientRect(), s = n.closest("svg").getBoundingClientRect(); return r.left < s.left - 1 || r.right > s.right + 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1; }).map(n => n.textContent);
            const overlappingLabels = [];
            for (const figure of figures) {
                const labels = [...figure.querySelectorAll(".spatial-label")].map(n => ({ id: n.dataset.spatialLabel, r: n.getBoundingClientRect() }));
                for (let i = 0; i < labels.length; i++)
                    for (let j = i + 1; j < labels.length; j++) {
                        const a = labels[i].r, b = labels[j].r;
                        if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)
                            overlappingLabels.push(labels[i].id + "/" + labels[j].id);
                    }
            }
            const denseFigure = figures.find(f => f.dataset.spatialModel === "label-collision-stress");
            const denseLeaderCount = denseFigure?.querySelectorAll(".spatial-label-leader").length || 0;
            const markerIds = [...document.querySelectorAll("svg marker")].map(m => m.id);
            const duplicateMarkerIds = markerIds.filter((id, i) => markerIds.indexOf(id) !== i);
            const defaultPolygons = [...document.querySelectorAll("polygon.spatial-polygon")];
            const opaqueDefaultPolygons = defaultPolygons.filter(p => getComputedStyle(p).fill === "rgb(0, 0, 0)").length;
            return { figures: figures.length, warnings, clipped, overlappingLabels, duplicateMarkerIds, defaultPolygonCount: defaultPolygons.length, opaqueDefaultPolygons, denseLeaderCount, svgWidths: svgs.map(s => s.getBoundingClientRect().width), horizontalOverflow: document.documentElement.scrollWidth > innerWidth, devicePixelRatio: devicePixelRatio };
        });
        if (report.figures !== 18)
            throw new Error(viewport.name + ": expected 18 legacy comparison diagrams, got " + report.figures);
        if (report.warnings.length)
            throw new Error(viewport.name + ": overlapping labels " + report.warnings.join(", "));
        if (report.clipped.length)
            throw new Error(viewport.name + ": clipped labels " + report.clipped.join(", "));
        if (report.overlappingLabels.length)
            throw new Error(viewport.name + ": actual text boxes overlap " + report.overlappingLabels.join(", "));
        if (report.duplicateMarkerIds.length)
            throw new Error(viewport.name + ": duplicate SVG marker IDs " + report.duplicateMarkerIds.join(", "));
        if (report.defaultPolygonCount === 0)
            throw new Error(viewport.name + ": generic polygon style was not exercised.");
        if (report.opaqueDefaultPolygons)
            throw new Error(viewport.name + ": generic polygons have opaque black fill.");
        if (viewport.name === "narrow-mobile" && report.denseLeaderCount === 0)
            throw new Error("Dense multilingual labels were displaced without leader lines.");
        if (report.horizontalOverflow)
            throw new Error(viewport.name + ": page has horizontal overflow.");
        if (report.svgWidths.some(width => width < (viewport.name === "narrow-mobile" ? 170 : viewport.name === "mobile" ? 260 : 300)))
            throw new Error(viewport.name + ": a diagram rendered below the minimum readable width.");
        if (errors.length)
            throw new Error(viewport.name + ": browser errors " + errors.join("; "));
        await page.screenshot({ path: `artifacts/spatial-${viewport.name}.png`, fullPage: true });
        console.log(JSON.stringify({ viewport: viewport.name, ...report }));
        await page.close();
    }
    // Verify the new projection-only renderer independently from the legacy scene renderer.
    for (const viewport of [
        { name: "desktop", width: 1440, height: 1000, dpr: 1 },
        { name: "mobile", width: 390, height: 844, dpr: 2 },
        { name: "narrow-mobile", width: 320, height: 720, dpr: 2 }
    ]) {
        const page = await browser.newPage({
            viewport: { width: viewport.width, height: viewport.height },
            deviceScaleFactor: viewport.dpr
        });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(base + "/test/spatial_renderer_visual.html", { waitUntil: "networkidle" });
        await page.waitForFunction(() => document.documentElement.dataset.spatialReady === "true");
        const report = await page.evaluate(() => {
            const figures = [...document.querySelectorAll(".spatial-svg-figure")];
            const svgs = figures.map(figure => figure.querySelector("svg"));
            const physical = figures.find(figure => figure.dataset.spatialProjection === "spur-gear-pitch-projection");
            const schematic = figures.find(figure => figure.dataset.spatialProjection === "open-feedwater-heater-flow");
            const brayton = figures.find(figure => figure.dataset.spatialProjection === "brayton-gas-turbine-process-projection");
            const wind = figures.find(figure => figure.dataset.spatialProjection === "wind-turbine-energy-conversion-projection");
            const belt = figures.find(figure => figure.dataset.spatialProjection === "open-belt-drive-pitch-projection");
            const atlasSvg = document.querySelector("#spatial-atlas > svg");
            const atlasSources = atlasSvg ? [...atlasSvg.querySelectorAll("svg[data-spatial-atlas-source]")] : [];
            const atlasIds = atlasSvg ? [...atlasSvg.querySelectorAll("[id]")].map(node => node.id) : [];
            const atlasReferences = atlasSvg ? [...atlasSvg.querySelectorAll("[aria-labelledby], [aria-describedby]")].flatMap(node => ["aria-labelledby", "aria-describedby"].flatMap(name => (node.getAttribute(name) || "").split(/\s+/).filter(Boolean))) : [];
            const labels = [...document.querySelectorAll(".spatial-svg-label")];
            const overlapping = [];
            for (let i = 0; i < labels.length; i++)
                for (let j = i + 1; j < labels.length; j++) {
                    const a = labels[i].getBoundingClientRect(), b = labels[j].getBoundingClientRect();
                    if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)
                        overlapping.push(labels[i].textContent + "/" + labels[j].textContent);
                }
            const accessible = svgs.every(svg => {
                const ids = (svg.getAttribute("aria-labelledby") || "").split(/\s+/);
                return ids.length === 2 && ids.every(id => document.getElementById(id));
            });
            return {
                figureCount: figures.length,
                atlas: {
                    diagramCount: atlasSources.length,
                    pageCount: window.spatialAtlasManifest?.pageCount ?? 0,
                    totalEntries: window.spatialAtlasManifest?.totalEntries ?? 0,
                    duplicateIds: atlasIds.filter((id, index) => atlasIds.indexOf(id) !== index),
                    unresolvedReferences: atlasReferences.filter(id => !atlasIds.includes(id)),
                    sourceViewBoxes: atlasSources.map(svg => svg.getAttribute("viewBox"))
                },
                extensionCircles: belt?.querySelectorAll("circle.spatial-svg-physical-circle").length || 0,
                physicalCircles: physical?.querySelectorAll("circle.spatial-svg-physical-circle").length || 0,
                physicalPoint: physical?.querySelectorAll("circle.spatial-svg-point").length || 0,
                schematicNodes: schematic?.querySelectorAll("rect.spatial-svg-node").length || 0,
                schematicEdges: schematic?.querySelectorAll("polyline.spatial-svg-edge").length || 0,
                routedArrowheads: schematic ? [...schematic.querySelectorAll("polyline.spatial-svg-edge")].filter(edge => edge.hasAttribute("marker-end")).length : 0,
                braytonEquipment: brayton?.querySelectorAll("rect.spatial-svg-node.spatial-equipment").length || 0,
                braytonEdges: brayton?.querySelectorAll("polyline.spatial-svg-edge").length || 0,
                braytonArrowheads: brayton ? [...brayton.querySelectorAll("polyline.spatial-svg-edge")].filter(edge => edge.hasAttribute("marker-end")).length : 0,
                braytonShaft: Boolean(brayton?.querySelector("polyline.spatial-shaft")),
                braytonNetPower: Boolean(brayton?.querySelector("polyline.spatial-flow-power")),
                windRotor: wind?.querySelectorAll("circle.spatial-rotor-disc").length || 0,
                windEquipment: wind?.querySelectorAll("rect.spatial-svg-node.spatial-equipment").length || 0,
                windFlows: wind?.querySelectorAll("polyline.spatial-flow-wind").length || 0,
                windEdges: wind?.querySelectorAll("polyline.spatial-svg-edge").length || 0,
                windTower: wind?.querySelectorAll("line.spatial-stack").length || 0,
                windShaft: Boolean(wind?.querySelector("polyline.spatial-rotor-drive-shaft")),
                windMechanical: Boolean(wind?.querySelector("polyline.spatial-mechanical-transfer")),
                windElectrical: Boolean(wind?.querySelector("polyline.spatial-electrical-export")),
                diagnostics: figures.map(figure => Number(figure.dataset.spatialDiagnostics)),
                accessible,
                overlapping,
                horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
                widths: figures.map(figure => figure.getBoundingClientRect().width),
                viewBoxes: svgs.map(svg => svg.getAttribute("viewBox"))
            };
        });
        if (report.figureCount !== 5)
            throw new Error(viewport.name + ": expected five recursive SVG figures including the new extension " + JSON.stringify(report));
        if (report.extensionCircles !== 2)
            throw new Error(viewport.name + ": open-belt extension geometry is incomplete " + JSON.stringify(report));
        if (report.atlas.diagramCount !== 5 || report.atlas.totalEntries !== 5 || report.atlas.pageCount !== 1 || report.atlas.duplicateIds.length || report.atlas.unresolvedReferences.length)
            throw new Error(viewport.name + ": SVG-native atlas identity/accessibility/manifest is incomplete " + JSON.stringify(report.atlas));
        if (report.physicalCircles !== 2 || report.physicalPoint !== 1)
            throw new Error(viewport.name + ": physical pitch geometry is incomplete " + JSON.stringify(report));
        if (report.schematicNodes !== 4 || report.schematicEdges !== 3 || report.routedArrowheads !== 3)
            throw new Error(viewport.name + ": schematic topology/routing is incomplete " + JSON.stringify(report));
        if (report.braytonEquipment !== 3 || report.braytonEdges !== 7 || report.braytonArrowheads !== 6 || !report.braytonShaft || !report.braytonNetPower)
            throw new Error(viewport.name + ": recursive Brayton process topology is incomplete " + JSON.stringify(report));
        if (report.windRotor !== 1 || report.windEquipment !== 2 || report.windFlows !== 3 || report.windEdges !== 6 || report.windTower !== 2 || !report.windShaft || !report.windMechanical || !report.windElectrical)
            throw new Error(viewport.name + ": recursive wind energy-conversion topology is incomplete " + JSON.stringify(report));
        if (report.diagnostics.some(count => count !== 0))
            throw new Error(viewport.name + ": renderer reported label/layout warnings " + JSON.stringify(report));
        if (!report.accessible)
            throw new Error(viewport.name + ": SVG title/description references are invalid.");
        if (report.overlapping.length)
            throw new Error(viewport.name + ": SVG text boxes overlap " + report.overlapping.join(", "));
        if (report.horizontalOverflow)
            throw new Error(viewport.name + ": renderer fixture has horizontal overflow.");
        if (report.widths.some(width => width < (viewport.name === "narrow-mobile" ? 220 : 240)))
            throw new Error(viewport.name + ": recursive SVG is below its readable width " + JSON.stringify(report));
        if (errors.length)
            throw new Error(viewport.name + ": renderer browser errors " + errors.join("; "));
        await page.screenshot({ path: `artifacts/recursive-svg-${viewport.name}.png`, fullPage: true });
        const atlasFigure = page.locator("#spatial-atlas > svg");
        await atlasFigure.screenshot({ path: `artifacts/spatial-svg-atlas-${viewport.name}.png` });
        const atlasEvidence = await page.evaluate(() => ({
            svg: new XMLSerializer().serializeToString(document.querySelector("#spatial-atlas > svg")),
            manifest: window.spatialAtlasManifest
        }));
        if (viewport.name === "desktop") {
            await writeFile("artifacts/spatial-svg-atlas.svg", atlasEvidence.svg, "utf8");
            await writeFile("artifacts/spatial-svg-atlas-manifest.json", JSON.stringify(atlasEvidence.manifest, null, 2), "utf8");
        }
        console.log(JSON.stringify({ recursiveSvgViewport: viewport.name, ...report }));
        console.log(JSON.stringify({ atlasViewport: viewport.name, entries: report.atlas.diagramCount, pages: report.atlas.pageCount, sourceViewBoxes: report.atlas.sourceViewBoxes }));
        await page.close();
    }
    // Verify the actual application path as well as the isolated renderer fixture.
    for (const viewport of [{ name: "desktop", width: 1440, height: 1000, dpr: 1 }, { name: "mobile", width: 390, height: 844, dpr: 2 }, { name: "narrow-mobile", width: 320, height: 720, dpr: 2 }]) {
        for (const scenario of appScenarios) {
            const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.dpr });
            await context.addInitScript(({ topicId, problemSession, problemSessionKey, seed }) => {
                let state = seed >>> 0;
                Math.random = () => {
                    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
                    return state / 0x100000000;
                };
                localStorage.setItem("bsme.selectedTopicIds", JSON.stringify([topicId]));
                localStorage.setItem("bsme.studyActivityTypes.v1", JSON.stringify(["problem"]));
                localStorage.setItem(problemSessionKey, problemSession);
            }, {
                topicId: scenario.topicId,
                problemSession: appProblemSessions.get(scenario.name),
                problemSessionKey: PROBLEM_SESSION_STORAGE_KEY,
                seed: seedFor(`${scenario.name}:${viewport.name}`)
            });
            const page = await context.newPage(), errors = [], consoleErrors = [];
            page.on("pageerror", e => errors.push(e.message));
            page.on("console", message => { if (message.type() === "error")
                consoleErrors.push(message.text()); });
            await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
            // Use the real sidebar controls so inert/ARIA state matches visibility.
            await page.waitForFunction(() => performance.getEntriesByName("bsme:app-ready").length > 0, null, { timeout: 60000 });
            const hamburger = page.locator("#btn-hamburger");
            if (await hamburger.getAttribute("aria-expanded") !== "true")
                await hamburger.click();
            await page.waitForFunction(() => document.querySelector("#sidebar-drawer")?.getAttribute("aria-hidden") === "false");
            await page.locator("#study-activity-selector").waitFor({ state: "visible", timeout: 10000 });
            await page.locator("#btn-close-sidebar").click();
            await page.waitForFunction(() => document.querySelector("#sidebar-drawer")?.getAttribute("aria-hidden") === "true");
            await page.locator("#view-study .study-launcher-start")
                .waitFor({ state: "visible", timeout: 30000 });
            await page.locator("#view-study .study-launcher-start").click();
            // Wait for the CSS width/flex transition to settle before measuring SVGs.
            await page.waitForTimeout(250);
            const activeView = page.locator("#view-problem.active");
            try {
                await activeView.waitFor({ state: "visible", timeout: 60000 });
            }
            catch (error) {
                const state = await page.evaluate(() => ({
                    activeViewIds: [...document.querySelectorAll(".view.active")].map(view => view.id),
                    problemViewClass: document.getElementById("view-problem")?.className ?? null,
                    studyViewClass: document.getElementById("view-study")?.className ?? null,
                    selectedTopics: localStorage.getItem("bsme.selectedTopicIds"),
                    sessionKeys: Object.keys(localStorage).filter(key => /problem|study/i.test(key)),
                    title: document.querySelector("#p-title")?.textContent ?? null,
                    launcherText: document.querySelector("#view-study")?.innerText?.slice(0, 1200) ?? null,
                    bodyTail: document.body.innerText.slice(-1800),
                    problemSlot: document.getElementById("p-spatial-diagram")?.innerHTML.slice(0, 1000) ?? null
                }));
                await page.screenshot({ path: `artifacts/app-${scenario.name}-${viewport.name}-active-view-failure.png`, fullPage: true });
                throw new Error(`${scenario.name}/${viewport.name}: problem view did not activate; pageErrors=${JSON.stringify(errors)}; consoleErrors=${JSON.stringify(consoleErrors)}; state=${JSON.stringify(state)}; cause=${error.message}`);
            }
            const diagram = page.locator("#view-problem.active #p-spatial-diagram .spatial-figure, #view-problem.active #p-spatial-diagram .spatial-svg-figure").first();
            try {
                await diagram.waitFor({ state: "attached", timeout: 60000 });
            }
            catch (error) {
                const state = await page.evaluate((problemSessionKey) => ({
                    activeViewIds: [...document.querySelectorAll(".view.active")].map(view => view.id),
                    problemViewClass: document.getElementById("view-problem")?.className ?? null,
                    studyViewClass: document.getElementById("view-study")?.className ?? null,
                    selectedTopics: localStorage.getItem("bsme.selectedTopicIds"),
                    sessionKeys: Object.keys(localStorage).filter(key => /problem|study/i.test(key)),
                    sessions: Object.keys(localStorage).filter(key => /problem|study/i.test(key)).map(key => {
                        const raw = localStorage.getItem(key);
                        let parsed = null;
                        try {
                            parsed = JSON.parse(raw);
                        }
                        catch { }
                        const problem = parsed?.problem ?? parsed?.currentProblem ?? null;
                        return { key, topicId: parsed?.topicId ?? problem?.topicId ?? null, spatialKind: problem?.spatialView?.kind ?? null, projectionId: problem?.spatialView?.projection?.id ?? null, rawLength: raw?.length ?? 0 };
                    }),
                    expectedProblemSessionKey: problemSessionKey,
                    title: document.querySelector("#p-title")?.textContent ?? null,
                    statement: document.querySelector("#p-statement")?.textContent?.slice(0, 1200) ?? null,
                    problemSlot: document.getElementById("p-spatial-diagram")?.innerHTML?.slice(0, 1000) ?? null,
                    bodyTail: document.body.innerText.slice(-1800)
                }), PROBLEM_SESSION_STORAGE_KEY);
                await page.screenshot({ path: `artifacts/app-${scenario.name}-${viewport.name}-diagram-timeout.png`, fullPage: true });
                throw new Error(`${scenario.name}/${viewport.name}: expected spatial figure did not attach; pageErrors=${JSON.stringify(errors)}; consoleErrors=${JSON.stringify(consoleErrors)}; state=${JSON.stringify(state)}; cause=${error.message}`);
            }
            await diagram.scrollIntoViewIfNeeded();
            const visible = await diagram.isVisible();
            if (!visible) {
                const state = await page.evaluate(() => ({
                    activeProblemView: document.querySelector("#view-problem")?.classList.contains("active") ?? false,
                    figureDiagnostics: [...document.querySelectorAll("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure")].map(figure => ({
                        rect: (() => { const r = figure.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })(),
                        display: getComputedStyle(figure).display,
                        visibility: getComputedStyle(figure).visibility,
                        opacity: getComputedStyle(figure).opacity
                    }))
                }));
                await page.screenshot({ path: `artifacts/app-${scenario.name}-${viewport.name}-failure.png`, fullPage: true });
                throw new Error(`${scenario.name}/${viewport.name}: diagram attached but not visible; state=${JSON.stringify(state)}`);
            }
            await page.evaluate(() => document.fonts?.ready);
            const report = await page.evaluate(viewKind => {
                const view = document.getElementById("view-problem"), figure = document.getElementById("p-spatial-diagram")?.querySelector(".spatial-figure, .spatial-svg-figure"), svg = figure?.querySelector("svg");
                if (!view?.classList.contains("active") || !figure)
                    throw new Error("Active problem view must contain a rendered spatial figure.");
                const projection = figure?.dataset.spatialProjection;
                const model = figure?.dataset.spatialModel;
                const isProjection = viewKind === "projection-layout";
                const labelSelector = isProjection ? ".spatial-svg-label" : ".spatial-label";
                const warnings = [...figure.querySelectorAll("[data-overlap-warning='true']")].map(n => n.dataset.spatialLabel);
                const labels = [...figure.querySelectorAll(labelSelector)].map(n => n.textContent);
                const textNodes = [...figure.querySelectorAll(labelSelector)], overlappingLabels = [];
                for (let i = 0; i < textNodes.length; i++)
                    for (let j = i + 1; j < textNodes.length; j++) {
                        const a = textNodes[i].getBoundingClientRect(), b = textNodes[j].getBoundingClientRect();
                        if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)
                            overlappingLabels.push(textNodes[i].textContent + "/" + textNodes[j].textContent);
                    }
                const markerIds = [...svg.querySelectorAll("marker")].map(m => m.id), duplicateMarkerIds = markerIds.filter((id, i) => markerIds.indexOf(id) !== i);
                const bevelPolygons = [...figure.querySelectorAll("polygon.spatial-bevel-cone, polygon.spatial-bevel-cone-secondary")].map(p => ({ className: p.getAttribute("class"), fill: getComputedStyle(p).fill, stroke: getComputedStyle(p).stroke }));
                const nacelleShape = figure.querySelector('[data-spatial-node="nacelle"]');
                const generatorShape = figure.querySelector('[data-spatial-node="generator"]');
                const componentLabelAbove = (label, shape) => Boolean(label && shape && label.getBoundingClientRect().bottom <= shape.getBoundingClientRect().top + 1);
                const windEquipmentLabelsClear = componentLabelAbove(figure.querySelector('[data-spatial-label="nacelle-name"]'), nacelleShape) && componentLabelAbove(figure.querySelector('[data-spatial-label="generator-name"]'), generatorShape);
                const gridLabel = figure.querySelector('[data-spatial-label="grid-name"]');
                const windExportLine = figure.querySelector(".spatial-electrical-export");
                const gridLabelRect = gridLabel?.getBoundingClientRect(), exportRect = windExportLine?.getBoundingClientRect();
                const gridLabelClear = Boolean(gridLabelRect && exportRect && (gridLabelRect.bottom <= exportRect.top - 1 || gridLabelRect.top >= exportRect.bottom + 1));
                const windFlows = [...figure.querySelectorAll(".spatial-flow-wind")];
                const rotorDrive = figure.querySelector(".spatial-rotor-drive-shaft");
                const mechanicalTransfer = figure.querySelector(".spatial-mechanical-transfer");
                const electricalExport = figure.querySelector(".spatial-electrical-export");
                const isHorizontal = line => {
                    if (!line)
                        return false;
                    const points = (line.getAttribute("points") || "").trim().split(/\s+/).filter(Boolean).map(pair => pair.split(",").map(Number));
                    return points.length >= 2 && points.every(point => Math.abs(point[1] - points[0][1]) < 1e-6);
                };
                const physicalCircles = [...figure.querySelectorAll("circle.spatial-svg-physical-circle")];
                const circleData = physicalCircles.map(circle => ({ x: Number(circle.getAttribute("cx")), y: Number(circle.getAttribute("cy")), r: Number(circle.getAttribute("r")) }));
                const pitchTangent = circleData.length === 2 && Math.abs(Math.hypot(circleData[1].x - circleData[0].x, circleData[1].y - circleData[0].y) - (circleData[0].r + circleData[1].r)) < 1e-6;
                const concentricCircles = circleData.length === 2 && Math.abs(circleData[1].x - circleData[0].x) < 1e-6 && Math.abs(circleData[1].y - circleData[0].y) < 1e-6 && circleData[0].r < circleData[1].r;
                const schematicNodes = figure.querySelectorAll("rect.spatial-svg-node").length;
                const schematicEdges = [...figure.querySelectorAll("polyline.spatial-svg-edge")];
                const braytonEquipmentCount = figure.querySelectorAll("rect.spatial-svg-node.spatial-equipment").length;
                const braytonEdges = [...figure.querySelectorAll("polyline.spatial-svg-edge")];
                const braytonFlowCount = braytonEdges.filter(edge => ["spatial-flow-air", "spatial-flow-fuel", "spatial-flow-gas"].some(className => edge.classList.contains(className))).length;
                const braytonShaft = figure.querySelector("polyline.spatial-shaft");
                const braytonNetPower = figure.querySelector("polyline.spatial-flow-power");
                const accessible = svg ? (() => { const ids = (svg.getAttribute("aria-labelledby") || "").split(/\s+/); return ids.length === 2 && ids.every(id => document.getElementById(id)); })() : false;
                const clipped = [...figure.querySelectorAll(labelSelector)].filter(n => { const r = n.getBoundingClientRect(), box = n.closest("svg").getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1; }).map(n => n.textContent);
                return {
                    renderer: isProjection ? "projection-layout" : "legacy-model", model, projection, diagnostics: Number(figure?.dataset.spatialDiagnostics || 0), accessible, pitchTangent, physicalCircleCount: circleData.length, concentricCircles,
                    schematicNodes, schematicEdges: schematicEdges.length, routedArrowheads: schematicEdges.filter(edge => edge.hasAttribute("marker-end")).length, bevelPolygons,
                    braytonEquipmentCount, braytonEdgeCount: braytonEdges.length, braytonFlowCount, braytonShaftUndirected: Boolean(braytonShaft && !braytonShaft.hasAttribute("marker-end")), braytonNetPowerDirected: Boolean(braytonNetPower && braytonNetPower.hasAttribute("marker-end")), windFlowCount: windFlows.length,
                    windFlowsHaveArrowheads: windFlows.length === 3 && windFlows.every(line => line.getAttribute("marker-end")?.startsWith("url(#")),
                    windEquipmentLabelsClear, gridLabelClear, rotorDriveConnected: Boolean(rotorDrive), rotorDriveHorizontal: isHorizontal(rotorDrive),
                    mechanicalTransferHorizontal: isHorizontal(mechanicalTransfer), electricalExportHorizontal: isHorizontal(electricalExport),
                    title: document.querySelector("#p-title")?.textContent?.trim(), statement: document.querySelector("#p-statement")?.textContent?.trim(),
                    width: svg?.getBoundingClientRect().width || 0,
                    svgRect: svg ? (() => { const r = svg.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })() : null,
                    warnings, labels, overlappingLabels, duplicateMarkerIds, clipped,
                    dieselPaintStructure: projection === "diesel-cycle-tv-diagram-projection" ? (() => {
                        const byId = id => figure.querySelector(`[data-spatial-node="${id}"]`);
                        const compression = byId("compression-curve"), expansion = byId("expansion-curve");
                        const heatAddition = byId("heat-addition"), heatRejection = byId("heat-rejection");
                        const directions = [...figure.querySelectorAll("line.spatial-cycle-direction")];
                        const axes = [...figure.querySelectorAll("line.spatial-cycle-axis")];
                        const statePoints = [...figure.querySelectorAll("circle.spatial-cycle-state")];
                        const stateLabels = [...figure.querySelectorAll("text.spatial-svg-label")].filter(node => /^state-[1-4]-label$/.test(node.dataset.spatialLabel || ""));
                        const parsePoints = node => (node?.getAttribute("points") || "").trim().split(/\s+/).filter(Boolean).map(pair => pair.split(",").map(Number));
                        const line = node => node ? {
                            from: [Number(node.getAttribute("x1")), Number(node.getAttribute("y1"))],
                            to: [Number(node.getAttribute("x2")), Number(node.getAttribute("y2"))]
                        } : null;
                        const close = (a, b) => Boolean(a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6);
                        const cp = parsePoints(compression), ep = parsePoints(expansion);
                        const ha = line(heatAddition), hr = line(heatRejection);
                        const markers = new Map(statePoints.map(node => [node.dataset.spatialNode, [Number(node.getAttribute("cx")), Number(node.getAttribute("cy"))]]));
                        const cycleContinuity = cp.length === 11 && ep.length === 11 && ha && hr &&
                            close(cp.at(-1), ha.from) && close(ha.to, ep[0]) && close(ep.at(-1), hr.from) && close(hr.to, cp[0]);
                        const statePointsMatch = markers.size === 4 &&
                            close(markers.get("state-1"), cp[0]) && close(markers.get("state-2"), cp.at(-1)) &&
                            close(markers.get("state-3"), ha?.to) && close(markers.get("state-4"), ep.at(-1));
                        const paintable = node => {
                            if (!node)
                                return false;
                            const style = getComputedStyle(node);
                            const box = node.getBBox?.();
                            return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0 &&
                                style.stroke !== "none" && Number.parseFloat(style.strokeWidth) > 0 &&
                                Boolean(box && Number.isFinite(box.width) && Number.isFinite(box.height) && (box.width > 0 || box.height > 0));
                        };
                        const primitives = [compression, expansion, heatAddition, heatRejection, ...directions, ...axes, ...statePoints];
                        const primitiveStyles = primitives.map(node => {
                            const rect = node.getBoundingClientRect();
                            return {
                                id: node.dataset.spatialNode,
                                vectorEffect: node.getAttribute("vector-effect"),
                                clientRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
                            };
                        });
                        const strokeElements = [...svg.querySelectorAll("[stroke]")];
                        const markerElements = [...svg.querySelectorAll("marker")];
                        const screenSizedStrokes = strokeElements.length > 0 &&
                            strokeElements.every(node => node.getAttribute("vector-effect") === "non-scaling-stroke") &&
                            markerElements.length > 0 && markerElements.every(marker => marker.getAttribute("markerUnits") === "userSpaceOnUse" &&
                            Number(marker.getAttribute("markerWidth")) < 0.1 &&
                            Number(marker.getAttribute("markerHeight")) < 0.1);
                        return {
                            compressionSegments: Math.max(0, cp.length - 1), expansionSegments: Math.max(0, ep.length - 1),
                            heatAdditionSegments: heatAddition ? 1 : 0, heatRejectionSegments: heatRejection ? 1 : 0,
                            directionArrows: directions.length, axes: axes.length, stateLabels: stateLabels.length,
                            statePoints: statePoints.length, cycleContinuity, statePointsMatch,
                            eachPrimitivePaintable: primitives.every(paintable), screenSizedStrokes, primitiveStyles
                        };
                    })() : null,
                    horizontalOverflow: document.documentElement.scrollWidth > innerWidth, devicePixelRatio, viewBox: svg?.getAttribute("viewBox")
                };
            }, scenario.viewKind);
            if (report.renderer !== scenario.viewKind)
                throw new Error(viewport.name + "/" + scenario.name + ": unexpected spatial renderer " + report.renderer);
            if (scenario.viewKind === "projection-layout" && report.projection !== scenario.viewId)
                throw new Error(viewport.name + "/" + scenario.name + ": unexpected spatial projection " + report.projection);
            if (scenario.viewKind === "legacy-model" && report.model !== scenario.viewId)
                throw new Error(viewport.name + "/" + scenario.name + ": unexpected legacy spatial model " + report.model);
            if (scenario.name === "spur-gears" && (report.physicalCircleCount !== 2 || !report.pitchTangent))
                throw new Error(viewport.name + "/spur-gears: physical pitch circles are not tangent " + JSON.stringify(report));
            if (scenario.name === "thick-cylinder" && (report.physicalCircleCount !== 2 || !report.concentricCircles))
                throw new Error(viewport.name + "/thick-cylinder: radial boundaries are not concentric " + JSON.stringify(report));
            if ((scenario.name === "open-feedwater" || scenario.name === "boiler") && (report.schematicNodes !== 4 || report.schematicEdges !== 3 || report.routedArrowheads !== 3))
                throw new Error(viewport.name + "/" + scenario.name + ": process topology/routes are incomplete " + JSON.stringify(report));
            if (scenario.viewKind === "projection-layout" && (!report.accessible || report.diagnostics !== 0))
                throw new Error(viewport.name + "/" + scenario.name + ": recursive SVG accessibility/diagnostics failed " + JSON.stringify(report));
            if (scenario.name === "diesel-cycle") {
                const expected = {
                    compressionSegments: 10, expansionSegments: 10, heatAdditionSegments: 1, heatRejectionSegments: 1,
                    directionArrows: 4, axes: 2, stateLabels: 4, statePoints: 4,
                    cycleContinuity: true, statePointsMatch: true, eachPrimitivePaintable: true, screenSizedStrokes: true
                };
                for (const [key, value] of Object.entries(expected)) {
                    if (report.dieselPaintStructure?.[key] !== value) {
                        throw new Error(viewport.name + "/diesel-cycle: incomplete or invalid T-v primitives " + JSON.stringify(report.dieselPaintStructure));
                    }
                }
                const originalSvg = page.locator("#p-spatial-diagram .spatial-svg-figure svg");
                const originalPng = await originalSvg.screenshot({ path: `artifacts/app-diesel-cycle-${viewport.name}-mounted-svg.png` });
                const svgRect = report.svgRect;
                const primitiveById = new Map(report.dieselPaintStructure.primitiveStyles.map(item => [item.id, item]));
                const regionFor = (id, padding = 4) => {
                    const rect = primitiveById.get(id)?.clientRect;
                    if (!rect || !svgRect)
                        throw new Error("Missing SVG bounds for Diesel primitive " + id);
                    return {
                        x: Math.max(0, rect.x - svgRect.x - padding),
                        y: Math.max(0, rect.y - svgRect.y - padding),
                        width: Math.max(8, rect.width + padding * 2),
                        height: Math.max(8, rect.height + padding * 2)
                    };
                };
                const primitivePixelEvidence = {
                    compressionCurve: await countColorPixels(page, originalPng, [36, 86, 166], 50, regionFor("compression-curve"), svgRect),
                    expansionCurve: await countColorPixels(page, originalPng, [36, 86, 166], 50, regionFor("expansion-curve"), svgRect),
                    heatAddition: await countColorPixels(page, originalPng, [36, 86, 166], 50, regionFor("heat-addition"), svgRect),
                    heatRejection: await countColorPixels(page, originalPng, [71, 84, 103], 50, regionFor("heat-rejection"), svgRect),
                    compressionDirection: await countColorPixels(page, originalPng, [36, 86, 166], 50, regionFor("compression-direction"), svgRect),
                    statePoint: await countColorPixels(page, originalPng, [36, 86, 166], 50, regionFor("state-1"), svgRect),
                    xAxis: await countColorPixels(page, originalPng, [71, 84, 103], 50, regionFor("x-axis"), svgRect)
                };
                await page.evaluate(() => {
                    const original = document.querySelector("#p-spatial-diagram .spatial-svg-figure");
                    if (!original)
                        throw new Error("Diesel original recursive figure is missing before clone probe.");
                    const clone = original.cloneNode(true);
                    clone.dataset.paintProbe = "exact-clone";
                    original.after(clone);
                });
                const cloneSvg = page.locator('#p-spatial-diagram [data-paint-probe="exact-clone"] svg');
                await page.evaluate(() => document.querySelector("#p-spatial-diagram .spatial-svg-figure")?.remove());
                const clonePng = await cloneSvg.screenshot();
                const clonePrimitivePixels = {
                    compressionCurve: await countColorPixels(page, clonePng, [36, 86, 166], 50, regionFor("compression-curve"), svgRect),
                    expansionCurve: await countColorPixels(page, clonePng, [36, 86, 166], 50, regionFor("expansion-curve"), svgRect),
                    heatAddition: await countColorPixels(page, clonePng, [36, 86, 166], 50, regionFor("heat-addition"), svgRect),
                    heatRejection: await countColorPixels(page, clonePng, [71, 84, 103], 50, regionFor("heat-rejection"), svgRect),
                    compressionDirection: await countColorPixels(page, clonePng, [36, 86, 166], 50, regionFor("compression-direction"), svgRect),
                    statePoint: await countColorPixels(page, clonePng, [36, 86, 166], 50, regionFor("state-1"), svgRect),
                    xAxis: await countColorPixels(page, clonePng, [71, 84, 103], 50, regionFor("x-axis"), svgRect)
                };
                await page.evaluate(({ original, clone }) => {
                    document.documentElement.dataset.dieselPaintProbe = JSON.stringify({ original, clone });
                }, { original: primitivePixelEvidence, clone: clonePrimitivePixels });
                await page.screenshot({ path: `artifacts/app-diesel-cycle-${viewport.name}-exact-clone.png`, fullPage: true });
                console.log(JSON.stringify({ dieselPrimitivePixelEvidence: viewport.name, original: primitivePixelEvidence, exactClone: clonePrimitivePixels }));
                const pixelMinimums = { compressionCurve: 30, expansionCurve: 30, heatAddition: 10, heatRejection: 5, compressionDirection: 5, statePoint: 3, xAxis: 10 };
                for (const [key, minimum] of Object.entries(pixelMinimums)) {
                    if (primitivePixelEvidence[key].pixels < minimum || clonePrimitivePixels[key].pixels < minimum) {
                        throw new Error(viewport.name + "/diesel-cycle: " + key + " failed actual SVG color-pixel evidence " + JSON.stringify({ original: primitivePixelEvidence[key], clone: clonePrimitivePixels[key], minimum }));
                    }
                }
            }
            if (scenario.name === "bevel-gears" && (report.bevelPolygons.length !== 2 ||
                report.bevelPolygons.some(p => p.fill === "rgba(0, 0, 0, 0)" || p.stroke === "none" || p.fill === "rgb(0, 0, 0)")))
                throw new Error(viewport.name + "/bevel-gears: pitch-cone polygons are not visibly styled " + JSON.stringify(report.bevelPolygons));
            if ((scenario.name === "brayton" || scenario.name === "actual-brayton") && (report.braytonEquipmentCount !== 3 || report.braytonEdgeCount !== 7 || report.braytonFlowCount !== 5 ||
                !report.braytonShaftUndirected || !report.braytonNetPowerDirected))
                throw new Error(viewport.name + "/" + scenario.name + ": generated Brayton process topology/shaft semantics failed " + JSON.stringify(report));
            if (scenario.name === "wind" && (report.windFlowCount !== 3 || !report.windFlowsHaveArrowheads || !report.windEquipmentLabelsClear || !report.gridLabelClear || !report.rotorDriveConnected ||
                !report.rotorDriveHorizontal || !report.mechanicalTransferHorizontal || !report.electricalExportHorizontal))
                throw new Error(viewport.name + "/wind: generated diagram has incomplete flow/shaft topology " + JSON.stringify(report));
            if (!report.title || !report.statement)
                throw new Error(viewport.name + "/" + scenario.name + ": generated problem content is missing.");
            if (report.width < 260)
                throw new Error(viewport.name + "/" + scenario.name + ": diagram is below the 260px layout minimum (" + report.width + "px).");
            if (report.warnings.length)
                throw new Error(viewport.name + "/" + scenario.name + ": overlapping labels " + report.warnings.join(", "));
            if (report.clipped.length)
                throw new Error(viewport.name + "/" + scenario.name + ": clipped labels " + report.clipped.join(", "));
            if (report.overlappingLabels.length)
                throw new Error(viewport.name + "/" + scenario.name + ": actual text boxes overlap " + report.overlappingLabels.join(", "));
            if (report.duplicateMarkerIds.length)
                throw new Error(viewport.name + "/" + scenario.name + ": duplicate SVG marker IDs " + report.duplicateMarkerIds.join(", "));
            if (report.horizontalOverflow)
                throw new Error(viewport.name + "/" + scenario.name + ": app has horizontal overflow.");
            if (errors.length)
                throw new Error(viewport.name + "/" + scenario.name + ": browser errors " + errors.join("; "));
            await diagram.scrollIntoViewIfNeeded();
            await diagram.screenshot({ path: `artifacts/app-${scenario.name}-${viewport.name}-diagram.png` });
            await page.screenshot({ path: `artifacts/app-${scenario.name}-${viewport.name}.png`, fullPage: true });
            console.log(JSON.stringify({ appScenario: scenario.name, viewport: viewport.name, ...report }));
            await context.close();
        }
    }
}
finally {
    if (browser)
        await browser.close();
    server.kill("SIGTERM");
}
