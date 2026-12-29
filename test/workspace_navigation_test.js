import test from "node:test";
import assert from "node:assert/strict";
import { initWorkspaceNavigation, setActivePanel, setSidebarNavSelection } from "../src/ui/sidebar_view.js";
class FakeElement {
    constructor(dataset = {}) {
        this.dataset = dataset;
        this.attributes = new Map();
        this.listeners = new Map();
        this.classes = new Set();
        this.classList = {
            add: name => this.classes.add(name),
            remove: name => this.classes.delete(name),
            contains: name => this.classes.has(name),
            toggle: (name, force) => {
                const enabled = force === undefined ? !this.classes.has(name) : force;
                if (enabled)
                    this.classes.add(name);
                else
                    this.classes.delete(name);
                return enabled;
            }
        };
    }
    addEventListener(type, callback) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(callback);
        this.listeners.set(type, listeners);
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    removeAttribute(name) { this.attributes.delete(name); }
    click() {
        const event = { preventDefault() { event.defaultPrevented = true; }, defaultPrevented: false };
        for (const listener of this.listeners.get("click") ?? [])
            listener(event);
        return event;
    }
}
function withWorkspaceDocument(run, { desktop = false } = {}) {
    const previousDocument = globalThis.document;
    const previousWindow = globalThis.window;
    const panels = [new FakeElement(), new FakeElement()];
    panels[0].classes.add("active");
    const targetPanel = new FakeElement();
    const links = new Map([
        ["study", new FakeElement({ sidebarNav: "study" })],
        ["curriculum", new FakeElement({ sidebarNav: "curriculum" })],
        ["topics", new FakeElement({ sidebarNav: "topics" })],
        ["data", new FakeElement({ sidebarNav: "data" })]
    ]);
    const closeButton = new FakeElement();
    const selectors = new Map([
        ['[data-sidebar-nav="study"]', links.get("study")],
        ['[data-sidebar-nav="curriculum"]', links.get("curriculum")],
        ['[data-sidebar-nav="topics"]', links.get("topics")],
        ['[data-sidebar-nav="data"]', links.get("data")]
    ]);
    globalThis.document = {
        querySelectorAll(selector) {
            if (selector === "main > .panel-view")
                return panels;
            if (selector === "[data-sidebar-nav]")
                return [...links.values()];
            return [];
        },
        querySelector(selector) { return selectors.get(selector) ?? null; },
        getElementById(id) { return id === "btn-close-sidebar" ? closeButton : id === "view-target" ? targetPanel : null; }
    };
    globalThis.window = { matchMedia: () => ({ matches: desktop }) };
    try {
        return run({ panels, links, closeButton, targetPanel });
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
    }
}
test("panel activation leaves exactly the requested workspace panel active", () => {
    withWorkspaceDocument(({ panels, targetPanel }) => {
        setActivePanel("view-target");
        assert.ok(panels.every(panel => !panel.classes.has("active")));
        assert.ok(targetPanel.classes.has("active"));
    });
});
test("navigation selection synchronizes visual state and accessible current-page metadata", () => {
    withWorkspaceDocument(({ links }) => {
        setSidebarNavSelection("curriculum");
        for (const [name, link] of links) {
            assert.equal(link.classes.has("is-selected"), name === "curriculum");
            assert.equal(link.attributes.get("aria-current") ?? null, name === "curriculum" ? "page" : null);
        }
    });
});
test("workspace navigation dispatches study and curriculum actions and closes the mobile drawer", () => {
    withWorkspaceDocument(({ links, closeButton }) => {
        let studySelections = 0;
        let curriculumSelections = 0;
        let closeClicks = 0;
        const order = [];
        closeButton.addEventListener("click", () => { closeClicks += 1; order.push("close"); });
        initWorkspaceNavigation({
            onStudySelected: () => { studySelections += 1; },
            onCurriculumSelected: () => { curriculumSelections += 1; order.push("curriculum"); }
        });
        const studyEvent = links.get("study").click();
        assert.equal(studyEvent.defaultPrevented, true);
        assert.equal(studySelections, 1);
        assert.equal(links.get("study").classes.has("is-selected"), true);
        const curriculumEvent = links.get("curriculum").click();
        assert.equal(curriculumEvent.defaultPrevented, true);
        assert.equal(curriculumSelections, 1);
        assert.equal(closeClicks, 1);
        assert.deepEqual(order, ["close", "curriculum"]);
        links.get("topics").click();
        assert.equal(links.get("topics").classes.has("is-selected"), true);
        links.get("data").click();
        assert.equal(links.get("data").classes.has("is-selected"), true);
    });
});
test("workspace navigation does not close the desktop drawer when curriculum is selected", () => {
    withWorkspaceDocument(({ links, closeButton }) => {
        let closeClicks = 0;
        closeButton.addEventListener("click", () => { closeClicks += 1; });
        initWorkspaceNavigation({
            onStudySelected: () => { },
            onCurriculumSelected: () => { }
        });
        links.get("curriculum").click();
        assert.equal(closeClicks, 0);
    }, { desktop: true });
});
