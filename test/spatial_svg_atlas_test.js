import test from "node:test";
import assert from "node:assert/strict";
import { composeSpatialSvgAtlas } from "../src/ui/spatial/spatial_svg_atlas.js";
class FakeElement {
    constructor(localName) {
        this.localName = localName;
        this.tagName = localName;
        this.attributes = new Map();
        this.children = [];
        this.textContent = "";
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    getAttributeNames() { return [...this.attributes.keys()]; }
    removeAttribute(name) { this.attributes.delete(name); }
    append(...children) { this.children.push(...children); }
    cloneNode(deep = false) {
        const clone = new FakeElement(this.localName);
        clone.attributes = new Map(this.attributes);
        clone.textContent = this.textContent;
        if (deep)
            clone.children = this.children.map(child => child.cloneNode(true));
        return clone;
    }
}
const document = { createElementNS: (_namespace, name) => new FakeElement(name) };
function sourceSvg(id, options = {}) {
    const svg = new FakeElement("svg");
    svg.setAttribute("viewBox", options.viewBox ?? "0 0 100 50");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("role", "img");
    svg.setAttribute("data-spatial-style-contract", "presentation-attributes");
    svg.setAttribute("aria-labelledby", "title description");
    svg.setAttribute("style", "display:block;width:100%;height:auto");
    const title = new FakeElement("title");
    title.setAttribute("id", "title");
    title.textContent = `Title ${id}`;
    const desc = new FakeElement("desc");
    desc.setAttribute("id", "description");
    desc.textContent = `Description ${id}`;
    const defs = new FakeElement("defs");
    const marker = new FakeElement("marker");
    marker.setAttribute("id", "arrow");
    defs.append(marker);
    const line = new FakeElement("path");
    line.setAttribute("id", "line");
    line.setAttribute("marker-end", "url(#arrow)");
    defs.append(line);
    const use = new FakeElement("use");
    use.setAttribute("href", "#line");
    svg.append(title, desc, defs, use);
    if (options.duplicateId) {
        const duplicate = new FakeElement("g");
        duplicate.setAttribute("id", "arrow");
        svg.append(duplicate);
    }
    if (options.externalReference) {
        const image = new FakeElement("use");
        image.setAttribute("href", "https://example.invalid/external.svg#shape");
        svg.append(image);
    }
    if (options.externalUrl) {
        const shape = new FakeElement("path");
        shape.setAttribute("fill", "url(https://example.invalid/paint.svg#gradient)");
        svg.append(shape);
    }
    if (options.eventHandler) {
        const shape = new FakeElement("path");
        shape.setAttribute("onload", "alert(1)");
        svg.append(shape);
    }
    if (options.styleElement)
        svg.append(new FakeElement("style"));
    if (options.brokenReference) {
        const shape = new FakeElement("path");
        shape.setAttribute("clip-path", "url(#missing)");
        svg.append(shape);
    }
    return svg;
}
const layout = {
    columns: 2,
    cellWidth: 300,
    cellHeight: 200,
    titleHeight: 32,
    titleFontSize: 14,
    gap: 12,
    padding: 12
};
const limits = {
    maxEntriesPerPage: 2,
    maxTotalEntries: 100,
    maxDimension: 1000,
    maxArea: 300000,
    maxSourceElements: 1000,
    maxTotalSourceElements: 100000,
    maxSourceDepth: 128,
    maxMetadataChars: 10000,
    maxSourceTextChars: 20000
};
const entry = (id, options = {}) => ({
    id,
    title: `Diagram ${id}`,
    svg: sourceSvg(id, options),
    metadata: { projectionId: id, semanticClass: "physical-geometry", entityIds: ["shaft", "bearing"] }
});
function allElements(root) {
    const output = [];
    const visit = node => {
        output.push(node);
        for (const child of node.children)
            visit(child);
    };
    visit(root);
    return output;
}
test("atlas composition is deterministic, sorted, vector-preserving, and addressable", () => {
    const a = entry("gear");
    const b = entry("heater");
    const c = entry("shaft");
    const before = a.svg.cloneNode(true);
    const first = composeSpatialSvgAtlas({
        atlasId: "test-atlas",
        diagrams: [c, b, a],
        document,
        layout,
        limits
    });
    const second = composeSpatialSvgAtlas({
        atlasId: "test-atlas",
        diagrams: [a, c, b],
        document,
        layout,
        limits
    });
    assert.equal(first.manifest.schemaVersion, 1);
    assert.equal(first.manifest.totalEntries, 3);
    assert.equal(first.manifest.pageCount, 2);
    assert.equal(first.pages.length, 2);
    assert.deepEqual(first.manifest.pages, second.manifest.pages);
    assert.deepEqual(first.manifest.pages[0].entries.map(item => item.id), ["gear", "heater"]);
    assert.deepEqual(first.manifest.pages[1].entries.map(item => item.id), ["shaft"]);
    assert.deepEqual(a.svg, before, "source SVG must remain unchanged");
    const firstPage = first.pages[0].svg;
    const nested = allElements(firstPage).filter(node => node.localName === "svg" && node !== firstPage);
    assert.equal(nested.length, 2);
    assert.ok(nested.every(node => node.getAttribute("viewBox") === "0 0 100 50"));
    assert.ok(nested.every(node => node.getAttribute("preserveAspectRatio") === "xMidYMid meet"));
    assert.ok(nested.every(node => node.getAttribute("data-spatial-atlas-source")));
    assert.ok(nested.every(node => node.getAttribute("style") === null));
    const ids = allElements(firstPage).map(node => node.getAttribute("id")).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length, "IDs must be unique across source diagrams and atlas chrome");
    const marker = allElements(firstPage).find(node => node.localName === "path" && node.getAttribute("marker-end"));
    const markerId = marker.getAttribute("marker-end").match(/#([^)]*)/)[1];
    assert.ok(ids.includes(markerId), "local marker reference must resolve after namespacing");
    const href = allElements(firstPage).find(node => node.localName === "use").getAttribute("href");
    assert.ok(ids.includes(href.slice(1)), "local href reference must resolve after namespacing");
    assert.equal(first.manifest.pages[0].entries[0].metadata.projectionId, "gear");
    assert.ok(first.manifest.pages[0].entries[0].atlasViewport.width > 0);
});
test("atlas rejects duplicate identities and malformed or inaccessible source SVGs", () => {
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "x", diagrams: [entry("same"), entry("same")], document, layout, limits
    }), error => error.code === "duplicate-diagram-id");
    const noViewBox = entry("no-viewbox");
    noViewBox.svg.removeAttribute("viewBox");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "x", diagrams: [noViewBox], document, layout, limits
    }), error => error.code === "missing-viewbox");
    const noAccessibility = entry("no-accessibility");
    noAccessibility.svg.removeAttribute("aria-labelledby");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "x", diagrams: [noAccessibility], document, layout, limits
    }), error => error.code === "missing-accessibility");
});
test("atlas rejects ID collisions, unresolved references, external resources, active content, and stylesheets", () => {
    for (const [options, code] of [
        [{ duplicateId: true }, "duplicate-id"],
        [{ brokenReference: true }, "unresolved-reference"],
        [{ externalReference: true }, "external-reference"],
        [{ externalUrl: true }, "external-reference"],
        [{ eventHandler: true }, "event-handler"],
        [{ styleElement: true }, "unsupported-element"]
    ]) {
        assert.throws(() => composeSpatialSvgAtlas({
            atlasId: "x", diagrams: [entry("invalid", options)], document, layout, limits
        }), error => error.code === code);
    }
});
test("atlas partitions by explicit entry, dimension, and area budgets without truncation", () => {
    const constrained = {
        columns: 2, cellWidth: 300, cellHeight: 200, titleHeight: 32, titleFontSize: 14, gap: 12, padding: 12
    };
    const smallBudget = {
        ...limits,
        maxEntriesPerPage: 99,
        maxDimension: 450,
        maxArea: 140000
    };
    const result = composeSpatialSvgAtlas({
        atlasId: "partitioned",
        diagrams: [entry("a"), entry("b"), entry("c"), entry("d"), entry("e")],
        document,
        layout: constrained,
        limits: smallBudget
    });
    assert.equal(result.manifest.totalEntries, 5);
    assert.ok(result.manifest.pageCount > 1);
    assert.equal(result.manifest.pages.reduce((sum, page) => sum + page.entries.length, 0), 5);
    assert.ok(result.manifest.pages.every(page => page.width <= smallBudget.maxDimension));
    assert.ok(result.manifest.pages.every(page => page.height <= smallBudget.maxDimension));
    assert.ok(result.manifest.pages.every(page => page.width * page.height <= smallBudget.maxArea));
});
test("atlas rejects empty inputs, non-finite metadata, and an impossible one-cell budget", () => {
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "empty", diagrams: [], document, layout, limits
    }), error => error.code === "empty-diagrams");
    const badMetadata = entry("bad-metadata");
    badMetadata.metadata.value = 1n;
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "x", diagrams: [badMetadata], document, layout, limits
    }), error => error.code === "invalid-metadata");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "x",
        diagrams: [entry("too-large")],
        document,
        layout: { ...layout, cellWidth: 900 },
        limits: { ...limits, maxEntriesPerPage: 1, maxDimension: 500, maxArea: 300000 }
    }), error => error.code === "resource-budget-exceeded");
});
test("atlas wraps long headings within each cell without clipping the source SVG viewport", () => {
    const longTitle = "Schematic — direct-contact open feedwater heater";
    const result = composeSpatialSvgAtlas({
        atlasId: "wrapped-title",
        diagrams: [{ ...entry("heater"), title: longTitle }],
        document,
        layout: { columns: 1, cellWidth: 320, cellHeight: 280, titleHeight: 52, titleFontSize: 14, gap: 12, padding: 12 },
        limits: { ...limits }
    });
    const elements = allElements(result.pages[0].svg);
    const heading = elements.find(node => node.localName === "text" && node.getAttribute("class") === "spatial-atlas-title");
    assert.ok(heading.children.length > 1, "long heading should wrap into multiple vector text lines");
    assert.equal(heading.getAttribute("aria-label"), longTitle);
    const source = elements.find(node => node.localName === "svg" && node.getAttribute("data-spatial-atlas-source") === "heater");
    assert.equal(source.getAttribute("viewBox"), "0 0 100 50");
});
test("atlas enforces iterative source depth, element, text, and metadata budgets", () => {
    const deeplyNested = entry("deep");
    let parent = deeplyNested.svg;
    for (let index = 0; index < 40; index++) {
        const child = new FakeElement("g");
        parent.append(child);
        parent = child;
    }
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "deep", diagrams: [deeplyNested], document, layout,
        limits: { ...limits, maxSourceDepth: 16 }
    }), error => error.code === "source-depth-budget-exceeded");
    const broad = entry("broad");
    for (let index = 0; index < 100; index++)
        broad.svg.append(new FakeElement("g"));
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "broad", diagrams: [broad], document, layout,
        limits: { ...limits, maxSourceElements: 16 }
    }), error => error.code === "source-element-budget-exceeded");
    const largeMetadata = entry("metadata");
    largeMetadata.metadata.note = "x".repeat(200);
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "metadata", diagrams: [largeMetadata], document, layout,
        limits: { ...limits, maxMetadataChars: 100 }
    }), error => error.code === "metadata-budget-exceeded");
    const largeText = entry("text");
    const textNode = new FakeElement("text");
    textNode.textContent = "x".repeat(200);
    largeText.svg.append(textNode);
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "text", diagrams: [largeText], document, layout,
        limits: { ...limits, maxSourceTextChars: 100 }
    }), error => error.code === "source-text-budget-exceeded");
});
test("atlas preserves extreme source aspect ratios and treats hostile titles as text", () => {
    const hostileTitle = '</text><script>alert("not markup")</script>';
    const extreme = entry("extreme", { viewBox: "0 0 1000000 1" });
    const result = composeSpatialSvgAtlas({
        atlasId: "extreme", diagrams: [{ ...extreme, title: hostileTitle }],
        document, layout: { ...layout, columns: 1, titleHeight: 80 },
        limits: { ...limits, maxSourceElements: 1000, maxSourceDepth: 128, maxMetadataChars: 10000, maxSourceTextChars: 20000 }
    });
    const elements = allElements(result.pages[0].svg);
    const heading = elements.find(node => node.localName === "text" && node.getAttribute("class") === "spatial-atlas-title");
    const serializedText = heading.children.map(node => node.textContent).join("");
    assert.equal(heading.getAttribute("aria-label"), hostileTitle);
    assert.equal(serializedText.replace(/\s+/gu, ""), hostileTitle.replace(/\s+/gu, ""), "wrapped SVG text may place word spaces at line breaks but must retain all text characters");
    assert.equal(elements.some(node => node.localName === "script"), false);
    const nested = elements.find(node => node.localName === "svg" && node.getAttribute("data-spatial-atlas-source") === "extreme");
    assert.equal(nested.getAttribute("viewBox"), "0 0 1000000 1");
    assert.equal(nested.getAttribute("preserveAspectRatio"), "xMidYMid meet");
    assert.deepEqual(result.manifest.pages[0].entries[0].sourceViewBox, { x: 0, y: 0, width: 1000000, height: 1 });
});
test("atlas rejects unscoped stylesheet dependencies and root visual styles it would discard", () => {
    const unscoped = entry("unscoped");
    unscoped.svg.removeAttribute("data-spatial-style-contract");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "unscoped", diagrams: [unscoped], document, layout, limits
    }), error => error.code === "unsupported-style-scope");
    const rootVisualStyle = entry("root-style");
    rootVisualStyle.svg.setAttribute("style", "fill: red; width: 100%; height: auto");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "root-style", diagrams: [rootVisualStyle], document, layout, limits
    }), error => error.code === "unsupported-root-style");
});
test("atlas enforces total entry and aggregate source-element budgets", () => {
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "too-many",
        diagrams: [entry("a"), entry("b"), entry("c")],
        document, layout,
        limits: { ...limits, maxTotalEntries: 2 }
    }), error => error.code === "total-entry-budget-exceeded");
    assert.throws(() => composeSpatialSvgAtlas({
        atlasId: "too-many-elements",
        diagrams: [entry("a"), entry("b")],
        document, layout,
        limits: { ...limits, maxTotalSourceElements: 10 }
    }), error => error.code === "total-source-element-budget-exceeded");
});
