import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyHomeView } from "../src/ui/study_workspace_view.js";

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
    onOpenCurriculum: () => calls.push("curriculum"),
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
  launcher[2].onOpenCurriculum();
  assert.deepEqual(calls.slice(-4), [
    ["mode", "test"], ["settings", { questionCount: 8 }],
    ["start", { activityTypes: ["problem"], questionQuota: 8 }], "curriculum"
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
