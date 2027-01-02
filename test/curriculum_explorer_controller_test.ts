import test from "node:test";
import assert from "node:assert/strict";
import {
  CurriculumExplorerController,
  isCurriculumCatalog
} from "@ui/curriculum/curriculum_explorer_controller.js";

class FakeElement {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.listeners = new Map();
    this.textContent = "";
    this.className = "";
    this.type = "";
  }
  replaceChildren(...children) { this.children = [...children]; }
  append(...children) { this.children.push(...children); }
  addEventListener(type, callback) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(callback);
    this.listeners.set(type, listeners);
  }
  click() { for (const callback of this.listeners.get("click") ?? []) callback({ target: this }); }
}

function createRoot() {
  const document = { createElement: tag => new FakeElement(tag, document) };
  return new FakeElement("main", document);
}

function validCatalog() {
  return {
    curriculum: {
      courses: [], groups: [], foundationalSupplement: [], integrativeScopes: [],
      meslCurriculum: { foundations: [], courses: [], professionalPracticeTopics: [], studyReferences: [] },
      electiveOptions: [], programChoices: [], creditUnitSummary: { groupUnits: [] }
    },
    contentCrosswalk: { generatedProblemTopics: [], multipleChoiceBanks: [] },
    curriculumToLicensure: [],
    licensure: { examinationGroups: [], professionalPracticeTopics: [] }
  };
}

test("curriculum catalog guard rejects incomplete fetched JSON and accepts the required structure", () => {
  assert.equal(isCurriculumCatalog(null), false);
  assert.equal(isCurriculumCatalog({ curriculum: {} }), false);
  assert.equal(isCurriculumCatalog(validCatalog()), true);
});

test("Curriculum explorer shows loading state, caches one fetch, and renders the catalog", async () => {
  const root = createRoot();
  let resolveCatalog;
  let fetches = 0;
  const catalog = validCatalog();
  const calls = [];
  const controller = new CurriculumExplorerController({
    getRoot: () => root,
    setSidebarNavSelection: selection => calls.push(["sidebar", selection]),
    setActivePanel: panel => calls.push(["panel", panel]),
    fetchCatalog: () => {
      fetches += 1;
      return new Promise(resolve => { resolveCatalog = resolve; });
    },
    render: (view, loaded, options) => {
      calls.push(["render", view, loaded]);
      options.onOpenTopics();
      options.onPracticeTopics(["mesl-statics-vector-dot-product"]);
      options.onStudyTopic?.("mesl-som-cantilever-end-load-deflection");
      calls.push(["studyIds", ...(options.studyTopicIds ?? [])]);
    },
    onOpenTopics: () => calls.push(["topics"]),
    onPracticeTopics: topicIds => calls.push(["practice", topicIds]),
    onStudyTopic: topicId => calls.push(["study", topicId]),
    studyTopicIds: ["mesl-som-cantilever-end-load-deflection"],
    logError: error => calls.push(["error", error])
  });
  const first = controller.open();
  assert.equal(root.children[0].textContent, "Loading curriculum...");
  const second = controller.open();
  assert.equal(fetches, 1);
  resolveCatalog(catalog);
  await Promise.all([first, second]);
  assert.equal(calls.filter(call => Array.isArray(call) && call[0] === "render").length, 2);
  assert.ok(calls.some(call => call[0] === "topics"));
  assert.ok(calls.some(call => call[0] === "practice" && call[1][0] === "mesl-statics-vector-dot-product"));
  assert.ok(calls.some(call => call[0] === "study" && call[1] === "mesl-som-cantilever-end-load-deflection"));
  assert.ok(calls.some(call => call[0] === "studyIds" && call[1] === "mesl-som-cantilever-end-load-deflection"));
});

test("failed Curriculum fetch displays a retry action and retries with a fresh request", async () => {
  const root = createRoot();
  let fetches = 0;
  const calls = [];
  const controller = new CurriculumExplorerController({
    getRoot: () => root,
    setSidebarNavSelection: () => {},
    setActivePanel: () => {},
    fetchCatalog: async () => {
      fetches += 1;
      if (fetches === 1) throw new Error("offline");
      return validCatalog();
    },
    render: () => calls.push("rendered"),
    onOpenTopics: () => {},
    onPracticeTopics: () => {},
    logError: error => calls.push(error.message)
  });
  await controller.open();
  assert.equal(root.children[0].children[0].textContent, "Curriculum unavailable");
  assert.equal(root.children[0].children[2].textContent, "Retry");
  root.children[0].children[2].click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(fetches, 2);
  assert.ok(calls.includes("rendered"));
  assert.ok(calls.includes("offline"));
});

test("Curriculum controller does nothing when its view is unavailable", async () => {
  const controller = new CurriculumExplorerController({
    getRoot: () => null,
    setSidebarNavSelection: () => {},
    setActivePanel: () => {},
    fetchCatalog: async () => { throw new Error("must not fetch"); },
    render: () => {},
    onOpenTopics: () => {},
    onPracticeTopics: () => {},
    logError: () => {}
  });
  await controller.open();
});
