import test from "node:test";
import assert from "node:assert/strict";
import { applyStudyWorkspaceMode, renderStudyActivityErrorView, renderStudyHomeView } from "../src/ui/study/study_workspace_view.js";
class FakeElement {
    constructor() {
        this.removedClasses = [];
        this.children = ["stale"];
        this.hidden = false;
        this.classList = { remove: (...names) => this.removedClasses.push(...names) };
    }
    replaceChildren(...children) { this.children = [...children]; }
}
function services(overrides = {}) {
    const root = new FakeElement();
    const sessionBar = new FakeElement();
    const calls = [];
    const value = {
        root,
        sessionBar,
        studyState: { status: "active" },
        topicCount: 3,
        mcqBankCount: 2,
        mcqQuestionCountMax: 18,
        selectedActivityTypes: ["problem", "mcq"],
        launchMode: "study",
        sessionSettings: { questionCount: 12, testTimerSeconds: 0 },
        onRestore: () => calls.push("restore"),
        onRenderSummary: () => calls.push("summary"),
        onLaunchModeChange: mode => calls.push(["mode", mode]),
        onSessionSettingsChange: patch => calls.push(["settings", patch]),
        onStart: request => calls.push(["start", request]),
        onOpenActivities: () => calls.push("activities"),
        renderLauncher: (element, options) => calls.push(["launcher", element, options]),
        setSidebarNavSelection: selection => calls.push(["sidebar", selection]),
        setActivePanel: panel => calls.push(["panel", panel]),
        ...overrides
    };
    return { value, root, sessionBar, calls };
}
test("active Study home renders the shared launcher and clears the hidden session bar", () => {
    const { value, root, sessionBar, calls } = services();
    renderStudyHomeView(value);
    const launcher = calls.find(call => Array.isArray(call) && call[0] === "launcher");
    assert.equal(launcher[1], root);
    assert.equal(launcher[2].topicCount, 3);
    assert.equal(launcher[2].mcqBankCount, 2);
    assert.equal(launcher[2].mcqQuestionCountMax, 18);
    assert.deepEqual(launcher[2].selectedActivityTypes, ["problem", "mcq"]);
    assert.equal(launcher[2].launchMode, "study");
    assert.deepEqual(root.removedClasses, [
        "study-summary", "study-activity-error", "study-launcher",
        "equation-selection-activity", "unit-conversion-activity"
    ]);
    assert.equal(sessionBar.hidden, true);
    assert.deepEqual(sessionBar.children, []);
    assert.ok(calls.some(call => Array.isArray(call) && call[0] === "sidebar" && call[1] === "study"));
    assert.ok(calls.some(call => Array.isArray(call) && call[0] === "panel" && call[1] === "view-study"));
    launcher[2].onLaunchModeChange("test");
    launcher[2].onSessionSettingsChange({ questionCount: 8 });
    launcher[2].onStart({ activityTypes: ["problem"], questionQuota: 8 });
    launcher[2].onOpenActivities();
    assert.deepEqual(calls.slice(-4), [
        ["mode", "test"], ["settings", { questionCount: 8 }],
        ["start", { activityTypes: ["problem"], questionQuota: 8 }], "activities"
    ]);
});
test("paused and ended Study sessions resume or summarize instead of launching a new session", () => {
    for (const [status, expected] of [["paused", "restore"], ["ended", "summary"]]) {
        const { value, calls } = services({ studyState: { status } });
        renderStudyHomeView(value);
        assert.ok(calls.includes(expected));
        assert.equal(calls.some(call => Array.isArray(call) && call[0] === "launcher"), false);
    }
});
test("Study home safely handles a missing view root", () => {
    const { value, calls } = services({ root: null });
    renderStudyHomeView(value);
    assert.deepEqual(calls, []);
});
test("Study mode activation restores the active learner panel and synchronizes shared navigation", () => {
    const calls = [];
    const carousel = new FakeElement();
    carousel.classList.remove = (...names) => calls.push(["carousel", ...names]);
    const activitySelector = new FakeElement();
    activitySelector.removeAttribute = name => calls.push(["activity-selector", name]);
    const scopeToggle = new FakeElement();
    scopeToggle.remove = () => calls.push(["scope-toggle-removed"]);
    const sidebarTitle = { textContent: "" };
    applyStudyWorkspaceMode({
        carousel,
        activitySelector,
        sidebarScopeToggleBar: scopeToggle,
        sidebarTitle,
        hasActiveStudyActivity: true,
        activePanel: "view-mcq",
        setAppMode: mode => calls.push(["mode", mode]),
        setSidebarNavSelection: selection => calls.push(["sidebar", selection]),
        setActivePanel: panel => calls.push(["panel", panel]),
        renderSessionBar: () => calls.push(["session-bar"]),
        renderStudyHome: () => calls.push(["home"]),
        refreshCurriculumSelector: () => calls.push(["curriculum-refresh"])
    });
    assert.equal(sidebarTitle.textContent, "Topics & Mastery");
    assert.deepEqual(calls, [
        ["mode", "study"], ["carousel", "active"], ["activity-selector", "hidden"],
        ["scope-toggle-removed"], ["sidebar", "study"], ["panel", "view-mcq"],
        ["session-bar"], ["curriculum-refresh"]
    ]);
});
test("Study mode activation renders the launcher when no active activity can be restored", () => {
    const calls = [];
    applyStudyWorkspaceMode({
        carousel: null,
        activitySelector: null,
        sidebarScopeToggleBar: null,
        sidebarTitle: null,
        hasActiveStudyActivity: false,
        activePanel: null,
        setAppMode: mode => calls.push(["mode", mode]),
        setSidebarNavSelection: selection => calls.push(["sidebar", selection]),
        setActivePanel: panel => calls.push(["panel", panel]),
        renderSessionBar: () => calls.push(["session-bar"]),
        renderStudyHome: () => calls.push(["home"]),
        refreshCurriculumSelector: () => calls.push(["curriculum-refresh"])
    });
    assert.deepEqual(calls, [
        ["mode", "study"], ["sidebar", "study"], ["home"], ["curriculum-refresh"]
    ]);
});
class ErrorViewElement {
    constructor(tagName, ownerDocument) {
        this.tagName = tagName.toUpperCase();
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.listeners = new Map();
        this.removedClasses = [];
        this.addedClasses = [];
        this.classList = {
            remove: (...names) => this.removedClasses.push(...names),
            add: (...names) => this.addedClasses.push(...names)
        };
        this.textContent = "";
    }
    replaceChildren(...children) { this.children = [...children]; }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    addEventListener(type, callback) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(callback);
        this.listeners.set(type, listeners);
    }
    click() { for (const callback of this.listeners.get("click") ?? [])
        callback({ target: this }); }
}
function createErrorViewRoot() {
    const document = { createElement: tag => new ErrorViewElement(tag, document) };
    return new ErrorViewElement("section", document);
}
test("Study activity preparation errors preserve session controls and offer retry", () => {
    const root = createErrorViewRoot();
    const calls = [];
    renderStudyActivityErrorView({
        root,
        error: new Error("The activity could not be loaded."),
        retry: () => calls.push("retry"),
        onRendered: () => calls.push("rendered"),
        setActivePanel: panel => calls.push(["panel", panel]),
        renderSessionBar: () => calls.push("session-bar")
    });
    assert.equal(root.children.length, 3);
    assert.equal(root.children[0].textContent, "This activity could not be prepared");
    assert.equal(root.children[1].textContent, "The activity could not be loaded.");
    assert.equal(root.children[2].className, "study-activity-error-actions");
    assert.equal(root.children[2].children[0].textContent, "Retry activity");
    assert.deepEqual(root.removedClasses, [
        "study-launcher", "equation-selection-activity", "unit-conversion-activity", "study-summary"
    ]);
    assert.deepEqual(root.addedClasses, ["study-activity-error"]);
    root.children[2].children[0].click();
    assert.deepEqual(calls, ["rendered", ["panel", "view-study"], "session-bar", "retry"]);
});
test("Study activity error view handles unknown errors and an unavailable root", () => {
    const root = createErrorViewRoot();
    renderStudyActivityErrorView({
        root,
        error: { message: "Remote activity data is unavailable." },
        retry: null,
        onRendered: () => { },
        setActivePanel: () => { },
        renderSessionBar: () => { }
    });
    assert.equal(root.children[1].textContent, "Remote activity data is unavailable.");
    assert.equal(root.children[2].children.length, 0);
    assert.doesNotThrow(() => renderStudyActivityErrorView({
        root: null,
        error: null,
        retry: null,
        onRendered: () => { },
        setActivePanel: () => { },
        renderSessionBar: () => { }
    }));
});
