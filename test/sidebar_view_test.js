
/**
 * test/sidebar_view_test.js
 * DOM-level regression tests for the recursive mastery sidebar.
 *
 * Uses a small local DOM harness so no browser or jsdom dependency is needed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { renderHierarchicalMasteryBars } from "../src/ui/sidebar_view.js";

class MockElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.nodeType = 1;
    this.style = {};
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

  set className(value) {
    this._classes = new Set(
      String(value).split(/\s+/).filter(Boolean)
    );
  }

  get className() {
    return [...this._classes].join(" ");
  }

  set textContent(value) {
    this._textContent = String(value ?? "");
    for (const child of this.children) child.parentNode = null;
    this.children = [];
  }

  get textContent() {
    return this._textContent + this.children.map(child => child.textContent).join("");
  }

  set innerHTML(value) {
    this._innerHTML = String(value ?? "");

    if (this._innerHTML === "") {
      for (const child of this.children) child.parentNode = null;
      this.children = [];
      this._textContent = "";
    }
  }

  get innerHTML() {
    return this._innerHTML;
  }

  appendChild(child) {
    if (child.parentNode) {
      const siblings = child.parentNode.children;
      const index = siblings.indexOf(child);
      if (index >= 0) siblings.splice(index, 1);
    }

    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  addEventListener(type, handler) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }

  click() {
    for (const handler of this.listeners.click || []) {
      handler({ target: this, currentTarget: this });
    }
  }

  querySelectorAll(selector) {
    if (!selector.startsWith(".")) {
      throw new Error(`MockElement only supports class selectors: ${selector}`);
    }

    const className = selector.slice(1);
    const matches = [];

    function visit(node) {
      for (const child of node.children) {
        if (child.classList.contains(className)) matches.push(child);
        visit(child);
      }
    }

    visit(this);
    return matches;
  }
}

function withMockDocument(run) {
  const previousDocument = globalThis.document;

  globalThis.document = {
    createElement: tagName => new MockElement(tagName)
  };

  try {
    return run();
  } finally {
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
}

function makeHost() {
  return new MockElement("div");
}

function findNode(container, type, label) {
  const candidates = container.querySelectorAll(`.mastery-tree-${type}`);

  return candidates.find(node => {
    const renderedLabel = node.children[0]?.children[0]?.textContent ?? "";
    return renderedLabel.includes(label);
  }) ?? null;
}

function nodePercentage(node) {
  return node?.children[0]?.children[1]?.textContent ?? null;
}

function clickNode(node) {
  assert.ok(node, "Expected hierarchy node to exist");
  assert.ok(node.children[0], "Expected hierarchy node to have a header row");
  node.children[0].click();
}

function makeRelations(prefix) {
  const relation = (id, category, topicId, topicTitle, name) => ({
    id: `${prefix}-${id}`,
    name,
    subject: "Machine Design",
    category,
    topicId: `${prefix}-${topicId}`,
    topicTitle
  });

  return [
    relation("a", "Stress", "direct_shear", "Direct Shear", "Direct shear formula A"),
    relation("b", "Stress", "direct_shear", "Direct Shear", "Direct shear formula B"),
    relation("c", "Stress", "direct_shear", "Direct Shear", "Direct shear formula C"),
    relation("d", "Stress", "bearing", "Bearing", "Bearing stress formula"),
    relation("e", "Fatigue", "fatigue", "Fatigue", "Fatigue formula")
  ];
}

test("Recursive mastery sidebar builds Subject → Category → Topic → Formula", () => {
  withMockDocument(() => {
    const host = makeHost();
    const relations = makeRelations("tree-shape");

    renderHierarchicalMasteryBars(host, relations, () => ({
      score: 0.5,
      hasAttempts: true,
      attempts: 2
    }));

    assert.equal(host.querySelectorAll(".mastery-tree-subject").length, 1);
    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 2);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 3);
    assert.equal(host.querySelectorAll(".mastery-tree-formula").length, 5);

    assert.ok(findNode(host, "subject", "Machine Design"));
    assert.ok(findNode(host, "category", "Stress"));
    assert.ok(findNode(host, "category", "Fatigue"));
    assert.ok(findNode(host, "topic", "Direct Shear"));
    assert.ok(findNode(host, "topic", "Bearing"));
    assert.ok(findNode(host, "formula", "Direct shear formula A"));
  });
});

test("Subject, Category, and Topic collapse independently", () => {
  withMockDocument(() => {
    const host = makeHost();
    const relations = makeRelations("collapse-isolation");
    const getMastery = () => ({
      score: 0.6,
      hasAttempts: true,
      attempts: 3
    });

    renderHierarchicalMasteryBars(host, relations, getMastery);

    // Collapse the Subject: all Categories and descendants disappear.
    clickNode(findNode(host, "subject", "Machine Design"));

    assert.equal(host.querySelectorAll(".mastery-tree-subject").length, 1);
    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 0);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 0);
    assert.equal(host.querySelectorAll(".mastery-tree-formula").length, 0);

    // Expand the Subject again.
    clickNode(findNode(host, "subject", "Machine Design"));

    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 2);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 3);

    // Collapse Stress: Fatigue remains visible and independent.
    clickNode(findNode(host, "category", "Stress"));

    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 2);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 1);
    assert.ok(findNode(host, "topic", "Fatigue"));
    assert.equal(findNode(host, "topic", "Direct Shear"), null);

    // Expand Stress again.
    clickNode(findNode(host, "category", "Stress"));

    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 3);

    // Collapse only Direct Shear: Bearing and Fatigue remain visible.
    clickNode(findNode(host, "topic", "Direct Shear"));

    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 3);
    assert.equal(findNode(host, "formula", "Direct shear formula A"), null);
    assert.equal(findNode(host, "formula", "Direct shear formula B"), null);
    assert.equal(findNode(host, "formula", "Direct shear formula C"), null);
    assert.ok(findNode(host, "formula", "Bearing stress formula"));
    assert.ok(findNode(host, "formula", "Fatigue formula"));
  });
});

test("Collapsed branches remain collapsed after a mastery re-render", () => {
  withMockDocument(() => {
    const host = makeHost();
    const relations = makeRelations("collapse-persistence");
    const getMastery = () => ({
      score: 0.75,
      hasAttempts: true,
      attempts: 4
    });

    renderHierarchicalMasteryBars(host, relations, getMastery);

    clickNode(findNode(host, "topic", "Direct Shear"));

    assert.equal(findNode(host, "formula", "Direct shear formula A"), null);

    // Simulate a mastery update causing the sidebar to render again.
    renderHierarchicalMasteryBars(host, relations, getMastery);

    assert.ok(findNode(host, "topic", "Direct Shear"));
    assert.equal(findNode(host, "formula", "Direct shear formula A"), null);

    // Other branches should not inherit the collapsed state.
    assert.ok(findNode(host, "formula", "Bearing stress formula"));
    assert.ok(findNode(host, "formula", "Fatigue formula"));
  });
});

test("Aggregate mastery is formula-weighted and excludes unassessed formulas", () => {
  withMockDocument(() => {
    const host = makeHost();
    const relations = makeRelations("aggregate-weighting");

    const scores = new Map([
      [`aggregate-weighting-a`, 0.9],
      [`aggregate-weighting-b`, 0.9],
      [`aggregate-weighting-c`, 0.9],
      [`aggregate-weighting-d`, 0.1]
      // Fatigue formula is intentionally unassessed.
    ]);

    const getMastery = relation => {
      if (!scores.has(relation.id)) {
        return {
          score: 0,
          hasAttempts: false,
          attempts: 0
        };
      }

      return {
        score: scores.get(relation.id),
        hasAttempts: true,
        attempts: 3
      };
    };

    renderHierarchicalMasteryBars(host, relations, getMastery);

    // (0.9 + 0.9 + 0.9 + 0.1) / 4 = 0.7.
    // The three-formula topic must count three times as much as Bearing.
    const subject = findNode(host, "subject", "Machine Design");
    const stress = findNode(host, "category", "Stress");
    const directShear = findNode(host, "topic", "Direct Shear");
    const unseenFormula = findNode(host, "formula", "Fatigue formula");

    assert.equal(nodePercentage(subject), "70% · 4/5 assessed");
    assert.equal(nodePercentage(stress), "70% · 4/4 assessed");
    assert.equal(nodePercentage(directShear), "90% · 3/3 assessed");
    assert.equal(nodePercentage(unseenFormula), "—");
  });
});


test("Recursive mastery sidebar supports arbitrarily nested category paths", () => {
  withMockDocument(() => {
    const host = makeHost();
    const relations = [
      {
        id: "nested-flange", name: "Flange bolt load",
        subject: "Machine Design", category: "Couplings",
        categoryPath: ["Couplings", "Rigid"],
        topicId: "couplings_rigid_flange", topicTitle: "Flange Couplings"
      },
      {
        id: "nested-bushed", name: "Pin shear",
        subject: "Machine Design", category: "Couplings",
        categoryPath: ["Couplings", "Flexible"],
        topicId: "couplings_flexible_bushed_pin", topicTitle: "Bushed-Pin Couplings"
      },
      {
        id: "nested-joint", name: "Velocity ratio",
        subject: "Machine Design", category: "Couplings",
        categoryPath: ["Couplings", "Flexible", "Kinematic Joints"],
        topicId: "couplings_flexible_universal_joint", topicTitle: "Universal Joints"
      }
    ];

    renderHierarchicalMasteryBars(host, relations, () => ({
      score: 0.6, hasAttempts: true, attempts: 2
    }));

    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 4);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 3);
    assert.equal(host.querySelectorAll(".mastery-tree-formula").length, 3);
    assert.ok(findNode(host, "category", "Couplings"));
    assert.ok(findNode(host, "category", "Rigid"));
    assert.ok(findNode(host, "category", "Flexible"));
    assert.ok(findNode(host, "category", "Kinematic Joints"));

    clickNode(findNode(host, "category", "Couplings"));
    assert.equal(host.querySelectorAll(".mastery-tree-category").length, 1);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 0);

    clickNode(findNode(host, "category", "Couplings"));
    clickNode(findNode(host, "category", "Flexible"));
    assert.ok(findNode(host, "topic", "Flange Couplings"));
    assert.equal(findNode(host, "topic", "Bushed-Pin Couplings"), null);
    assert.equal(findNode(host, "category", "Kinematic Joints"), null);
  });
});
