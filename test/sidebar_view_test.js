/**
 * Shared curriculum mastery projection and responsive sidebar regressions.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderTopicMasteryTree } from "../src/ui/topic/topic_mastery_tree.js";
import { MCQ_MANIFEST } from "../src/mcq/index.js";
import { activateWorkspacePanel, closeSidebar, initSidebarView, openSidebar } from "../src/ui/sidebar_view.js";
class MockElement {
    constructor(tag = "div") {
        this.tagName = tag.toUpperCase();
        this.nodeType = 1;
        this.style = {};
        this.dataset = {};
        this.attributes = {};
        this.children = [];
        this.parentNode = null;
        this.listeners = {};
        this._classes = new Set();
        this._textContent = "";
        this._innerHTML = "";
        this.classList = {
            add: (...names) => names.forEach(name => this._classes.add(name)),
            remove: (...names) => names.forEach(name => this._classes.delete(name)),
            contains: name => this._classes.has(name)
        };
    }
    set className(value) { this._classes = new Set(String(value).split(/\s+/).filter(Boolean)); }
    get className() { return [...this._classes].join(" "); }
    set textContent(value) { this._textContent = String(value ?? ""); this.children = []; }
    get textContent() { return this._textContent + this.children.map(child => child.textContent).join(""); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    addEventListener(type, callback) {
        if (!this.listeners[type])
            this.listeners[type] = [];
        this.listeners[type].push(callback);
    }
    click() {
        const event = { target: this, currentTarget: this, stopPropagation() { } };
        for (const callback of this.listeners.click || [])
            callback(event);
    }
    set innerHTML(value) {
        this._innerHTML = String(value ?? "");
        if (this._innerHTML === "") {
            this._textContent = "";
            this.children = [];
        }
    }
    get innerHTML() { return this._innerHTML; }
    appendChild(child) {
        if (child.parentNode) {
            const siblings = child.parentNode.children;
            const index = siblings.indexOf(child);
            if (index >= 0)
                siblings.splice(index, 1);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
    }
    append(...children) { children.forEach(child => this.appendChild(child)); }
    querySelectorAll(selector) {
        const name = selector.startsWith(".") ? selector.slice(1) : selector;
        const found = [];
        const visit = node => node.children.forEach(child => {
            if (child.classList.contains(name))
                found.push(child);
            visit(child);
        });
        visit(this);
        return found;
    }
}
function expandAllNodes(container) {
    for (let attempts = 0; attempts < 100; attempts++) {
        const collapsed = container.querySelectorAll(".topic-mastery-disclosure")
            .find(button => button.attributes["aria-expanded"] === "false");
        if (!collapsed)
            return;
        collapsed.click();
    }
    throw new Error("Curriculum tree did not finish expanding.");
}
function withMockDocument(run) {
    const previous = globalThis.document;
    globalThis.document = { createElement: tag => new MockElement(tag) };
    try {
        return run();
    }
    finally {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    }
}
test("workspace destination activation synchronizes navigation, panel, and mobile drawer", () => {
    const previous = globalThis.document;
    const createNode = (name, initialClasses = []) => {
        const classes = new Set(initialClasses);
        const attributes = {};
        return {
            name,
            attributes,
            classList: {
                add(value) { classes.add(value); },
                remove(value) { classes.delete(value); },
                contains(value) { return classes.has(value); },
                toggle(value, force) {
                    const enabled = force === undefined ? !classes.has(value) : Boolean(force);
                    if (enabled)
                        classes.add(value);
                    else
                        classes.delete(value);
                    return enabled;
                }
            },
            setAttribute(key, value) { attributes[key] = String(value); },
            removeAttribute(key) { delete attributes[key]; },
            click() { this.clicked = true; drawer.classList.remove("open"); }
        };
    };
    const studyNav = createNode("study-nav", ["is-selected"]);
    const mcqNav = createNode("mcq-nav");
    const studyPanel = createNode("study-panel", ["active"]);
    const mcqPanel = createNode("mcq-panel");
    const drawer = createNode("drawer", ["open"]);
    const closeButton = createNode("close-button");
    globalThis.document = {
        querySelectorAll(selector) {
            if (selector === "[data-sidebar-nav]")
                return [studyNav, mcqNav];
            if (selector === "main > .panel-view")
                return [studyPanel, mcqPanel];
            return [];
        },
        getElementById(id) {
            return id === "view-mcq" ? mcqPanel
                : id === "sidebar-drawer" ? drawer
                    : id === "btn-close-sidebar" ? closeButton : null;
        }
    };
    try {
        studyNav.dataset = { sidebarNav: "study" };
        mcqNav.dataset = { sidebarNav: "mcq" };
        activateWorkspacePanel("mcq", "view-mcq");
        assert.equal(mcqNav.classList.contains("is-selected"), true);
        assert.equal(mcqNav.attributes["aria-current"], "page");
        assert.equal(studyNav.attributes["aria-current"], undefined);
        assert.equal(studyPanel.classList.contains("active"), false);
        assert.equal(mcqPanel.classList.contains("active"), true);
        assert.equal(closeButton.clicked, true);
        assert.equal(drawer.classList.contains("open"), false);
    }
    finally {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    }
});
test("MCQ mastery appears on its typed leaf inside the shared curriculum tree", () => {
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            mcqManifests: [{ id: "bank", title: "Powerplant Review", subject: "PIPE-CNS", category: "Paper 1" }],
            selectedMcqIds: ["bank"],
            mcqMasteryById: new Map([["bank", { mastery: 0.2, seen: 2, total: 10 }]])
        });
        expandAllNodes(host);
        const leaf = host.querySelectorAll(".topic-mastery-mcq-set")[0];
        assert.ok(leaf);
        const percentage = leaf.children[0].children.find(child => child.classList.contains("topic-mastery-percentage"));
        assert.equal(percentage.textContent, "Presented: 2/10");
        assert.match(percentage.title, /Presented count is exposure only/);
        const bar = leaf.children.find(child => child.classList.contains("topic-mastery-bar"));
        assert.equal(bar, undefined, "partial MCQ evidence must not be shown as a mastery bar");
    });
});
test("unassessed MCQ banks show their denominator and an explicit not-assessed progress state", () => {
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            mcqManifests: [{ id: "new-bank", title: "New Bank", subject: "PIPE-CNS", count: 12 }],
            mcqMasteryById: new Map([["new-bank", { mastery: 0, seen: 0, total: 12 }]])
        });
        expandAllNodes(host);
        const leaf = host.querySelectorAll(".topic-mastery-mcq-set")[0];
        assert.ok(leaf);
        const percentage = leaf.children[0].children.find(child => child.classList.contains("topic-mastery-percentage"));
        assert.equal(percentage.textContent, "Not assessed · Presented: 0/12");
        assert.match(percentage.title, /Presented count is exposure only/);
        const bar = leaf.children.find(child => child.classList.contains("topic-mastery-bar"));
        assert.equal(bar, undefined, "exposure must not be rendered as mastery evidence");
    });
});
test("repository MCQ banks appear as leaves in the same generated-topic curriculum tree", () => {
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            manifest: [{
                    id: "generated-topic",
                    title: "Generated Topic",
                    subject: "Mechanical Engineering"
                }],
            mcqManifests: MCQ_MANIFEST
        });
        const subjectLabels = host.querySelectorAll(".topic-mastery-subject").map(node => node.children[0].children.find(child => child.classList.contains("topic-mastery-label")).textContent);
        assert.ok(subjectLabels.includes("Mechanical Engineering"));
        assert.ok(subjectLabels.includes("Civil Service Exam"));
        assert.ok(subjectLabels.includes("Control Engineering"));
        assert.ok(subjectLabels.includes("PIPE-CNS"));
        expandAllNodes(host);
        const leaves = host.querySelectorAll(".topic-mastery-mcq-set");
        const bankIds = new Set(leaves.map(node => node.dataset.mcqId));
        assert.equal(bankIds.size, MCQ_MANIFEST.length);
        for (const id of [
            "mcq_control_engineering_foundations_01",
            "mcq_control_engineering_plc_01",
            "mcq_control_engineering_block_diagrams_01",
            "mcq_pipe_cns_01_psychrometrics"
        ]) {
            assert.ok(bankIds.has(id), `The shared tree omitted repository bank ${id}`);
        }
    });
});
test("responsive sidebar keeps hidden controls inert and contains the mobile modal focus", () => {
    class SidebarElement {
        constructor(id = "") {
            this.id = id;
            this.nodeType = 1;
            this.listeners = new Map();
            this.classes = new Set();
            this.attributes = {};
            this.children = [];
            this.parentElement = null;
            this.inert = false;
            this.disabled = false;
            this.hidden = false;
            this.focusables = [];
            this.classList = {
                add: (...names) => names.forEach(name => this.classes.add(name)),
                remove: (...names) => names.forEach(name => this.classes.delete(name)),
                contains: name => this.classes.has(name),
                toggle: (name, force) => {
                    const next = force === undefined ? !this.classes.has(name) : Boolean(force);
                    if (next)
                        this.classes.add(name);
                    else
                        this.classes.delete(name);
                    return next;
                }
            };
        }
        setAttribute(name, value) { this.attributes[name] = String(value); }
        getAttribute(name) { return this.attributes[name] ?? null; }
        removeAttribute(name) { delete this.attributes[name]; }
        appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
        contains(element) {
            if (element === this)
                return true;
            return this.children.some(child => child.contains(element));
        }
        querySelectorAll(selector) {
            if (selector === "[data-sidebar-nav]")
                return [];
            if (selector.includes("a[href]") || selector.includes("button:not"))
                return this.focusables;
            return [];
        }
        focus() {
            this.focused = true;
            if (globalThis.document)
                globalThis.document.activeElement = this;
        }
        addEventListener(type, callback) {
            if (!this.listeners.has(type))
                this.listeners.set(type, []);
            this.listeners.get(type).push(callback);
        }
        click() {
            globalThis.document.activeElement = this;
            for (const callback of this.listeners.get("click") || [])
                callback({ target: this });
        }
        keydown(key, { shiftKey = false } = {}) {
            let prevented = false;
            const event = { key, shiftKey, preventDefault() { prevented = true; } };
            for (const callback of this.listeners.get("keydown") || [])
                callback(event);
            return prevented;
        }
    }
    const previousDocument = globalThis.document;
    const previousWindow = globalThis.window;
    const previousCustomEvent = globalThis.CustomEvent;
    const previousHTMLElement = globalThis.HTMLElement;
    const header = new SidebarElement("header");
    const dialog = new SidebarElement("mastery-dialog");
    const overlay = new SidebarElement("sidebar-overlay");
    const workspace = new SidebarElement("workspace");
    const drawer = new SidebarElement("sidebar-drawer");
    const main = new SidebarElement("main");
    const hamburger = new SidebarElement("btn-hamburger");
    const closeButton = new SidebarElement("btn-close-sidebar");
    const navLink = new SidebarElement("study-link");
    const footerButton = new SidebarElement("export-button");
    drawer.focusables = [closeButton, navLink, footerButton];
    workspace.appendChild(drawer);
    workspace.appendChild(main);
    const elements = new Map([
        ["sidebar-drawer", drawer],
        ["sidebar-overlay", overlay],
        ["btn-hamburger", hamburger],
        ["btn-close-sidebar", closeButton]
    ]);
    const events = [];
    const body = { children: [header, dialog, overlay, workspace] };
    globalThis.document = {
        body,
        activeElement: null,
        getElementById: id => elements.get(id) || null,
        dispatchEvent: event => events.push(event.type)
    };
    const windowListeners = new Map();
    globalThis.window = {
        matchMedia: () => ({ matches: true }),
        innerWidth: 1200,
        addEventListener(type, callback) {
            if (!windowListeners.has(type))
                windowListeners.set(type, []);
            windowListeners.get(type).push(callback);
        }
    };
    const resizeTo = matches => {
        globalThis.window.matchMedia = () => ({ matches });
        for (const callback of windowListeners.get("resize") || [])
            callback();
    };
    globalThis.CustomEvent = class {
        constructor(type) { this.type = type; }
    };
    globalThis.HTMLElement = SidebarElement;
    try {
        initSidebarView();
        assert.equal(drawer.inert, false, "expanded desktop sidebar is available to keyboard users");
        assert.equal(hamburger.getAttribute("aria-expanded"), "true");
        assert.equal(drawer.getAttribute("aria-hidden"), "false");
        // Collapsing the desktop sidebar makes descendants inert and closing from
        // its own close button restores focus to the hamburger toggle.
        hamburger.click();
        assert.equal(drawer.classList.contains("collapsed"), true);
        assert.equal(drawer.inert, true);
        assert.equal(drawer.getAttribute("aria-hidden"), "true");
        assert.equal(hamburger.getAttribute("aria-expanded"), "false");
        closeButton.click();
        assert.equal(document.activeElement, hamburger);
        hamburger.click();
        assert.equal(drawer.classList.contains("collapsed"), false);
        assert.equal(drawer.inert, false);
        assert.equal(hamburger.getAttribute("aria-expanded"), "true");
        openSidebar();
        assert.equal(drawer.classList.contains("collapsed"), false);
        closeSidebar();
        assert.equal(drawer.classList.contains("collapsed"), true, "session summary can reclaim the workspace from the sidebar");
        assert.equal(document.activeElement, hamburger);
        openSidebar();
        // A mobile drawer is a modal dialog: background roots become inert, the
        // drawer remains active, and Tab/Shift+Tab wrap within its focusables.
        hamburger.click(); // close the expanded desktop sidebar before changing layouts
        resizeTo(false);
        hamburger.click();
        assert.equal(drawer.classList.contains("open"), true);
        assert.equal(overlay.classList.contains("active"), true);
        assert.equal(drawer.getAttribute("role"), "dialog");
        assert.equal(drawer.getAttribute("aria-modal"), "true");
        assert.equal(drawer.inert, false);
        assert.equal(header.inert, true);
        assert.equal(main.inert, true);
        assert.equal(document.activeElement, closeButton);
        assert.equal(drawer.keydown("Tab", { shiftKey: true }), true);
        assert.equal(document.activeElement, footerButton, "Shift+Tab wraps from first to last");
        assert.equal(drawer.keydown("Tab"), true);
        assert.equal(document.activeElement, closeButton, "Tab wraps from last to first");
        assert.equal(drawer.keydown("Escape"), true);
        assert.equal(drawer.classList.contains("open"), false);
        assert.equal(overlay.classList.contains("active"), false);
        assert.equal(drawer.getAttribute("aria-hidden"), "true");
        assert.equal(drawer.getAttribute("role"), null);
        assert.equal(drawer.getAttribute("aria-modal"), null);
        assert.equal(hamburger.getAttribute("aria-expanded"), "false");
        assert.equal(drawer.inert, true);
        assert.equal(header.inert, false);
        assert.equal(main.inert, false);
        assert.equal(document.activeElement, hamburger, "Escape restores focus to the toggle");
        // Programmatic open uses the same modal/inert state and close semantics.
        openSidebar();
        assert.equal(drawer.classList.contains("open"), true);
        assert.equal(drawer.getAttribute("aria-modal"), "true");
        assert.equal(hamburger.getAttribute("aria-expanded"), "true");
        assert.equal(header.inert, true);
        closeButton.click();
        assert.equal(drawer.classList.contains("open"), false);
        assert.equal(header.inert, false);
        assert.equal(main.inert, false);
        assert.equal(document.activeElement, hamburger);
        // A viewport transition must translate the same open state between the
        // desktop column and mobile modal, releasing/reapplying background inert.
        openSidebar();
        assert.equal(drawer.classList.contains("open"), true);
        resizeTo(true);
        assert.equal(drawer.classList.contains("open"), false);
        assert.equal(drawer.classList.contains("collapsed"), false);
        assert.equal(drawer.getAttribute("aria-modal"), null);
        assert.equal(header.inert, false);
        assert.equal(main.inert, false);
        resizeTo(false);
        assert.equal(drawer.classList.contains("open"), true);
        assert.equal(drawer.getAttribute("aria-modal"), "true");
        assert.equal(header.inert, true);
        assert.equal(main.inert, true);
        closeButton.click();
        assert.equal(drawer.classList.contains("open"), false);
        assert.equal(header.inert, false);
        assert.ok(events.includes("bsme:sidebar-opened"));
    }
    finally {
        if (previousDocument === undefined)
            delete globalThis.document;
        else
            globalThis.document = previousDocument;
        if (previousWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = previousWindow;
        if (previousCustomEvent === undefined)
            delete globalThis.CustomEvent;
        else
            globalThis.CustomEvent = previousCustomEvent;
        if (previousHTMLElement === undefined)
            delete globalThis.HTMLElement;
        else
            globalThis.HTMLElement = previousHTMLElement;
    }
});
