/**
 * Unified topic selector + mastery tree regression tests.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { buildTopicMasteryTree, renderTopicMasteryTree, summarizeTopicMasteryTree, sortTopicMasteryTree } from "../src/ui/topic/topic_mastery_tree.js";
import { buildEquationMaterialProjection } from "../src/mastery/material.js";
import { combineMasterySummaries } from "../src/mastery/aggregation.js";
class MockElement {
    constructor(tagName = "div") {
        this.tagName = tagName.toUpperCase();
        this.nodeType = 1;
        this.style = {};
        this.children = [];
        this.parentNode = null;
        this.listeners = {};
        this.attributes = {};
        this.dataset = {};
        this.checked = false;
        this.indeterminate = false;
        this.type = "";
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
    set textContent(value) {
        this._textContent = String(value ?? "");
        for (const child of this.children)
            child.parentNode = null;
        this.children = [];
    }
    get textContent() { return this._textContent + this.children.map(child => child.textContent).join(""); }
    set innerHTML(value) {
        this._innerHTML = String(value ?? "");
        if (this._innerHTML === "") {
            for (const child of this.children)
                child.parentNode = null;
            this.children = [];
            this._textContent = "";
        }
    }
    get innerHTML() { return this._innerHTML; }
    get parentElement() { return this.parentNode; }
    focus() { this.focused = true; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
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
    addEventListener(type, handler) {
        if (!this.listeners[type])
            this.listeners[type] = [];
        this.listeners[type].push(handler);
    }
    click() {
        const event = { target: this, currentTarget: this, stopPropagation() { } };
        for (const handler of this.listeners.click || [])
            handler(event);
    }
    change() {
        const event = { target: this, currentTarget: this, stopPropagation() { } };
        for (const handler of this.listeners.change || [])
            handler(event);
    }
    querySelectorAll(selector) {
        if (!selector.startsWith("."))
            throw new Error("Only class selectors are supported: " + selector);
        const className = selector.slice(1);
        const matches = [];
        function visit(node) {
            for (const child of node.children) {
                if (child.classList.contains(className))
                    matches.push(child);
                visit(child);
            }
        }
        visit(this);
        return matches;
    }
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
function findNode(container, type, label) {
    return container.querySelectorAll(`.topic-mastery-${type}`).find(node => node.children[0]?.children.some(child => child.classList.contains("topic-mastery-label") && child.textContent.includes(label))) ?? null;
}
function checkboxFor(node) {
    return node?.children[0]?.children.find(child => child.classList.contains("topic-mastery-checkbox")) ?? null;
}
function percentageFor(node) {
    return node?.children[0]?.children.find(child => child.classList.contains("topic-mastery-percentage"))?.textContent ?? null;
}
function disclosureFor(node) {
    return node?.children[0]?.children.find(child => child.classList.contains("topic-mastery-disclosure")) ?? null;
}
function directTreeNodes(parent) {
    const treeRoot = parent.classList?.contains("topic-mastery-tree")
        ? parent
        : parent.children.find(child => child.classList.contains("topic-mastery-tree")) || parent;
    return treeRoot.children.filter(child => child.classList.contains("topic-mastery-node"));
}
function childTreeNodes(node) {
    const list = node.children.find(child => child.classList.contains("topic-mastery-children"));
    return list ? directTreeNodes(list) : [];
}
function treeNodeLabel(node) {
    return node.children[0]?.children.find(child => child.classList.contains("topic-mastery-label"))?.textContent ?? "";
}
const manifest = [
    {
        id: "keys_shaft_keys",
        title: "Shaft Keys",
        subject: "Machine Design",
        category: "Keys",
        categoryPath: ["Keys", "Shaft Connections"]
    },
    {
        id: "keys_woodruff",
        title: "Woodruff Keys",
        subject: "Machine Design",
        category: "Keys",
        categoryPath: ["Keys", "Shaft Connections"]
    },
    {
        id: "springs_helical_coil",
        title: "Helical Coil Springs",
        subject: "Machine Design",
        category: "Springs",
        categoryPath: ["Springs"]
    },
    {
        id: "air_properties",
        title: "Air Properties",
        subject: "Air Conditioning",
        category: null,
        categoryPath: []
    }
];
const topics = [
    {
        id: "keys_shaft_keys",
        equations: [
            { id: "eq_key_shear", name: "Key shear stress", categoryPath: ["WRONG"] },
            { id: "eq_key_bearing", name: "Key bearing stress", categoryPath: ["WRONG"] }
        ]
    },
    {
        id: "keys_woodruff",
        equations: [{ id: "eq_woodruff_shear", name: "Woodruff key shear stress" }]
    },
    {
        id: "springs_helical_coil",
        equations: [
            { id: "eq_spring_stress", name: "Spring shear stress" }
        ]
    },
    { id: "air_properties", equations: [] }
];
test("Manifest owns the recursive folders; relation metadata only creates formula leaves", () => {
    const tree = buildTopicMasteryTree(manifest, topics);
    assert.equal(tree.length, 2);
    const machine = tree.find(node => node.label === "Machine Design");
    const air = tree.find(node => node.label === "Air Conditioning");
    assert.ok(machine && air);
    const keys = machine.children.find(node => node.label === "Keys");
    const nested = keys.children.find(node => node.label === "Shaft Connections");
    const keyTopic = nested.children.find(node => node.topicId === "keys_shaft_keys");
    assert.deepEqual(keyTopic.topicIds, ["keys_shaft_keys"]);
    assert.deepEqual(keyTopic.children.map(node => node.label), [
        "Key shear stress", "Key bearing stress"
    ]);
    assert.equal(keyTopic.children[0].equation.categoryPath[0], "WRONG");
    assert.equal(keyTopic.children[0].type, "formula");
    assert.equal(air.children[0].topicId, "air_properties");
    assert.equal(air.children[0].children.length, 0);
});
test("Primer TreeView exposes checked hierarchy semantics and supports arrow-key navigation", () => {
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, { manifest, topics, selectedTopicIds: ["keys_shaft_keys"] });
        const treeRoot = host.children.find(child => child.classList.contains("topic-mastery-tree"));
        assert.ok(treeRoot);
        assert.equal(treeRoot.getAttribute("role"), "tree");
        const machine = findNode(host, "subject", "Machine Design");
        assert.equal(machine.getAttribute("role"), "treeitem");
        assert.equal(machine.getAttribute("aria-level"), "1");
        assert.equal(machine.getAttribute("aria-expanded"), "false");
        assert.equal(machine.getAttribute("aria-checked"), "mixed");
        let prevented = false;
        treeRoot.listeners.keydown[0]({
            target: machine,
            key: "ArrowRight",
            preventDefault() { prevented = true; }
        });
        assert.equal(prevented, true);
        const expandedMachine = findNode(host, "subject", "Machine Design");
        assert.equal(expandedMachine.getAttribute("aria-expanded"), "true");
        const firstChild = childTreeNodes(expandedMachine)[0];
        assert.ok(firstChild.focused, "Right Arrow expands and focuses the first child");
    });
});
test("Unified tree renders evidence-weighted percentages at every taxonomy level", () => {
    withMockDocument(() => {
        const host = new MockElement();
        const scores = new Map([
            ["eq_key_shear", 0.9],
            ["eq_key_bearing", 0.3],
            ["eq_spring_stress", 0.8]
        ]);
        renderTopicMasteryTree(host, {
            manifest,
            topics,
            selectedTopicIds: [],
            getMastery: relation => scores.has(relation.id)
                ? { score: scores.get(relation.id), hasAttempts: true, attempts: 3 }
                : { score: 0, hasAttempts: false, attempts: 0 }
        });
        const machine = findNode(host, "subject", "Machine Design");
        const air = findNode(host, "subject", "Air Conditioning");
        assert.equal(percentageFor(machine), "Evidence retained: 3/4 · 1 not assessed");
        assert.equal(percentageFor(air), "—", "a taxonomy node with no formula material has no mastery denominator to assess");
        assert.equal(childTreeNodes(machine).length, 0, "subjects are collapsed on first render");
        disclosureFor(machine).click();
        const keys = findNode(host, "category", "Keys");
        assert.equal(childTreeNodes(keys).length, 0, "nested categories are also collapsed");
        disclosureFor(keys).click();
        const shaftConnections = findNode(host, "category", "Shaft Connections");
        disclosureFor(shaftConnections).click();
        const keyTopic = findNode(host, "topic", "Shaft Keys");
        assert.equal(percentageFor(keys), "Evidence retained: 2/3 · 1 not assessed");
        assert.equal(percentageFor(shaftConnections), "Evidence retained: 2/3 · 1 not assessed");
        assert.equal(percentageFor(keyTopic), "Mastery estimate 60% · 2/2");
        assert.equal(keyTopic.querySelectorAll(".topic-mastery-bar").length, 1, "complete retained evidence may render a mastery bar");
        assert.ok(checkboxFor(machine));
        assert.ok(checkboxFor(keys));
        assert.ok(checkboxFor(keyTopic));
        assert.equal(checkboxFor(findNode(host, "formula", "Key shear stress")), null);
        disclosureFor(keyTopic).click();
        assert.ok(findNode(host, "formula", "Key shear stress"));
        assert.equal(percentageFor(findNode(host, "formula", "Key shear stress")), "Mastery estimate 90%");
    });
});
test("recursive aggregation is regrouping-invariant, identity-aware, and covariance-preserving", () => {
    const shared = { id: "eq_fractal_shared", masteryId: "shared_fractal" };
    const leftOnly = { id: "eq_fractal_left" };
    const rightOnly = { id: "eq_fractal_right" };
    const projection = buildEquationMaterialProjection([
        { id: "fractal_left", equations: [shared, leftOnly] },
        { id: "fractal_right", equations: [shared, rightOnly] }
    ]);
    const manifest = [
        { id: "fractal_left", title: "Left", subject: "Engineering", categoryPath: ["Deep", "Branch A", "Leaf"] },
        { id: "fractal_right", title: "Right", subject: "Engineering", categoryPath: ["Deep", "Branch B"] }
    ];
    const observations = new Map([
        ["shared_fractal", { score: 0.8, hasEvidence: true, attempts: 4, posteriorVariance: 0.01 }],
        ["eq_fractal_left", { score: 0.2, hasEvidence: true, attempts: 2, posteriorVariance: 0.04 }],
        ["eq_fractal_right", { score: 0, hasEvidence: false, attempts: 0, posteriorVariance: 0.08 }]
    ]);
    const lookup = equation => observations.get(equation.masteryId || equation.id);
    const tree = buildTopicMasteryTree(manifest, projection.topics);
    const summaries = summarizeTopicMasteryTree(tree, lookup);
    const subject = summaries.get("subject:Engineering");
    const leftTopic = summaries.get("topic:fractal_left");
    const rightTopic = summaries.get("topic:fractal_right");
    assert.equal(subject.total, 3, "a shared mastery identity is one formula, not two");
    assert.equal(subject.observed, 2);
    assert.equal(subject.materialWeight, 3);
    assert.ok(Math.abs(subject.score - 0.5) < 1e-12, "the unseen unique formula contributes the neutral prior, not zero");
    assert.ok(Math.abs(subject.variance - (0.01 + 0.04 + 0.08) / 9) < 1e-12, "the shared formula's split material must be recombined before its variance is squared");
    const regrouped = combineMasterySummaries([leftTopic, rightTopic]);
    assert.ok(Math.abs(regrouped.score - subject.score) < 1e-12);
    assert.ok(Math.abs(regrouped.materialWeight - subject.materialWeight) < 1e-12);
    assert.ok(Math.abs(regrouped.variance - subject.variance) < 1e-12);
    assert.equal(regrouped.total, subject.total);
    const reparentedManifest = [
        { id: "fractal_left", title: "Left", subject: "Engineering", categoryPath: ["Elsewhere", "Left"] },
        { id: "fractal_right", title: "Right", subject: "Engineering", categoryPath: ["Elsewhere", "Subtree", "Right"] }
    ];
    const reparented = summarizeTopicMasteryTree(buildTopicMasteryTree(reparentedManifest, projection.topics), lookup).get("subject:Engineering");
    assert.equal(reparented.score, subject.score);
    assert.equal(reparented.materialWeight, subject.materialWeight);
    assert.equal(reparented.variance, subject.variance);
    assert.equal(reparented.total, subject.total);
});
test("every taxonomy level is recursively sorted from lowest to highest mastery", () => {
    withMockDocument(() => {
        const host = new MockElement();
        const originalManifestOrder = manifest.map(entry => entry.id);
        const scores = new Map([
            ["eq_key_shear", 0.9],
            ["eq_key_bearing", 0.3],
            ["eq_woodruff_shear", 0.1],
            ["eq_spring_stress", 0.8]
        ]);
        renderTopicMasteryTree(host, {
            manifest,
            topics,
            selectedTopicIds: [],
            getMastery: equation => ({
                score: scores.get(equation.id) ?? 0,
                hasAttempts: scores.has(equation.id),
                attempts: scores.has(equation.id) ? 2 : 0
            })
        });
        // The empty subject has no material and remains visibly unassessed.
        const subjects = directTreeNodes(host);
        assert.deepEqual(subjects.map(treeNodeLabel), [
            "Air Conditioning", "Machine Design"
        ]);
        const machineInitial = subjects.find(node => treeNodeLabel(node) === "Machine Design");
        assert.equal(childTreeNodes(machineInitial).length, 0);
        disclosureFor(machineInitial).click();
        const machine = findNode(host, "subject", "Machine Design");
        const categories = childTreeNodes(machine);
        assert.deepEqual(categories.map(treeNodeLabel), ["Keys", "Springs"]);
        const keysInitial = categories.find(node => treeNodeLabel(node) === "Keys");
        assert.equal(childTreeNodes(keysInitial).length, 0);
        disclosureFor(keysInitial).click();
        const keys = findNode(host, "category", "Keys");
        const nestedCategories = childTreeNodes(keys);
        assert.deepEqual(nestedCategories.map(treeNodeLabel), ["Shaft Connections"]);
        const shaftInitial = nestedCategories[0];
        disclosureFor(shaftInitial).click();
        const shaftConnections = findNode(host, "category", "Shaft Connections");
        const topicNodes = childTreeNodes(shaftConnections);
        assert.deepEqual(topicNodes.map(treeNodeLabel), [
            "Woodruff Keys", "Shaft Keys"
        ]);
        // Expand the higher-mastery topic and verify its equation leaves sort too.
        const shaftKeys = topicNodes.find(node => treeNodeLabel(node) === "Shaft Keys");
        // Expansion state is shared across renders, so only open this node when needed.
        if (childTreeNodes(shaftKeys).length === 0)
            disclosureFor(shaftKeys).click();
        const expandedShaftKeys = findNode(host, "topic", "Shaft Keys");
        assert.deepEqual(childTreeNodes(expandedShaftKeys).map(treeNodeLabel), [
            "Key bearing stress", "Key shear stress"
        ]);
        // Sorting is a presentation projection: it does not reorder the source manifest.
        assert.deepEqual(manifest.map(entry => entry.id), originalManifestOrder);
        // The utility also sorts arbitrary pre-built recursive trees in place and
        // uses label/id as deterministic tie-breakers for equal mastery.
        const tied = [
            { id: "b", label: "Beta", children: [] },
            { id: "a", label: "Alpha", children: [] }
        ];
        sortTopicMasteryTree(tied, new Map([
            ["a", { score: 0.5 }],
            ["b", { score: 0.5 }]
        ]));
        assert.deepEqual(tied.map(node => node.label), ["Alpha", "Beta"]);
    });
});
test("Topic, category, and subject checkboxes update one selected-topic set", () => {
    withMockDocument(() => {
        const host = new MockElement();
        let emitted = { topicIds: [], mcqIds: [] };
        const options = {
            manifest, topics, selectedTopicIds: [],
            getMastery: () => ({ score: 0, hasAttempts: false }),
            onSelectionChange: selection => {
                emitted = selection;
                renderTopicMasteryTree(host, {
                    ...options,
                    selectedTopicIds: selection.topicIds,
                    selectedMcqIds: selection.mcqIds
                });
            }
        };
        renderTopicMasteryTree(host, options);
        disclosureFor(findNode(host, "subject", "Machine Design")).click();
        disclosureFor(findNode(host, "category", "Keys")).click();
        disclosureFor(findNode(host, "category", "Shaft Connections")).click();
        disclosureFor(findNode(host, "category", "Springs")).click();
        checkboxFor(findNode(host, "topic", "Shaft Keys")).checked = true;
        checkboxFor(findNode(host, "topic", "Shaft Keys")).change();
        assert.deepEqual(emitted.topicIds, ["keys_shaft_keys"]);
        assert.deepEqual(emitted.mcqIds, []);
        assert.equal(checkboxFor(findNode(host, "category", "Keys")).indeterminate, true);
        assert.equal(checkboxFor(findNode(host, "subject", "Machine Design")).indeterminate, true);
        // Selecting the deepest category selects all topics below it, but not a sibling category.
        checkboxFor(findNode(host, "category", "Shaft Connections")).checked = true;
        checkboxFor(findNode(host, "category", "Shaft Connections")).change();
        assert.deepEqual(emitted.topicIds, ["keys_shaft_keys", "keys_woodruff"]);
        assert.deepEqual(emitted.mcqIds, []);
        assert.equal(checkboxFor(findNode(host, "category", "Keys")).checked, true);
        assert.equal(checkboxFor(findNode(host, "topic", "Helical Coil Springs")).checked, false);
    });
});
test("mixed curriculum parents select topic and MCQ bank leaves through one typed selection", () => {
    withMockDocument(() => {
        const host = new MockElement();
        const mcqManifests = [{
                id: "mcq_machine_design_keys",
                title: "Machine Design Keys Review",
                subject: "Machine Design",
                categoryPath: ["Keys", "Shaft Connections"],
                count: 12
            }];
        let emitted = { topicIds: [], mcqIds: [] };
        const options = {
            manifest: [manifest[0]],
            topics: [topics[0]],
            mcqManifests,
            selectedTopicIds: [],
            selectedMcqIds: [],
            onSelectionChange: selection => {
                emitted = selection;
                renderTopicMasteryTree(host, {
                    ...options,
                    selectedTopicIds: selection.topicIds,
                    selectedMcqIds: selection.mcqIds
                });
            }
        };
        renderTopicMasteryTree(host, options);
        disclosureFor(findNode(host, "subject", "Machine Design")).click();
        disclosureFor(findNode(host, "category", "Keys")).click();
        const mixedParent = findNode(host, "category", "Shaft Connections");
        disclosureFor(mixedParent).click();
        const topicBox = checkboxFor(findNode(host, "topic", "Shaft Keys"));
        topicBox.checked = true;
        topicBox.change();
        assert.equal(checkboxFor(findNode(host, "category", "Shaft Connections")).indeterminate, true, "a parent spanning one selected topic and one unselected MCQ bank is indeterminate");
        const parentBox = checkboxFor(findNode(host, "category", "Shaft Connections"));
        parentBox.checked = true;
        parentBox.change();
        assert.deepEqual(emitted.topicIds, ["keys_shaft_keys"]);
        assert.deepEqual(emitted.mcqIds, ["mcq_machine_design_keys"]);
        assert.equal(checkboxFor(findNode(host, "category", "Keys")).checked, true);
        const bank = findNode(host, "mcq-set", "Machine Design Keys Review");
        assert.ok(bank, "MCQ bank is a selectable leaf in the same tree");
        assert.ok(checkboxFor(bank));
        assert.equal(host.querySelectorAll(".topic-mastery-add-mcq").length, 0, "the student curriculum contains no question-bank upload action");
    });
});
test("imported MCQ leaves can be removed from the shared curriculum tree", () => {
    withMockDocument(() => {
        const host = new MockElement();
        let removed = null;
        renderTopicMasteryTree(host, {
            mcqManifests: [{
                    id: "custom_local_review",
                    title: "Imported Review",
                    subject: "Custom (Local)",
                    isCustom: true
                }],
            selectedMcqIds: ["custom_local_review"],
            onDeleteMcqSet: id => { removed = id; }
        });
        disclosureFor(findNode(host, "subject", "Custom (Local)")).click();
        const bank = findNode(host, "mcq-set", "Imported Review");
        const remove = bank.children[0].children.find(child => child.classList.contains("topic-mastery-remove"));
        assert.ok(remove);
        remove.click();
        assert.equal(removed, "custom_local_review");
    });
});
test("Select all and Clear act on the same tree selection model", () => {
    withMockDocument(() => {
        const host = new MockElement();
        let emitted = { topicIds: [], mcqIds: [] };
        renderTopicMasteryTree(host, {
            manifest, topics, selectedTopicIds: [],
            onSelectionChange: selection => {
                emitted = selection;
                renderTopicMasteryTree(host, {
                    manifest, topics,
                    selectedTopicIds: selection.topicIds,
                    selectedMcqIds: selection.mcqIds
                });
            }
        });
        const buttons = host.querySelectorAll(".menu-mini-btn");
        buttons.find(button => button.textContent === "Select all").click();
        assert.deepEqual(emitted.topicIds, manifest.map(entry => entry.id));
        assert.deepEqual(emitted.mcqIds, []);
        buttons.find(button => button.textContent === "Clear").click();
        assert.deepEqual(emitted.topicIds, []);
        assert.deepEqual(emitted.mcqIds, []);
    });
});
test("sidebar and selector share one material-weighted score, including unassessed formulas", () => {
    const topic = { id: "aggregation-ui-topic" };
    const equations = [
        { id: "eq_ui_unique" },
        { id: "eq_base_ui_shared" },
        { id: "eq_ui_unseen" }
    ];
    const values = new Map([
        ["eq_ui_unique", { score: 0.8, hasAttempts: true }],
        ["eq_base_ui_shared", { score: 0.2, hasAttempts: true }],
        ["eq_ui_unseen", { score: 0, hasAttempts: false }]
    ]);
    const formulaNodes = equations.map((equation, index) => ({
        id: `formula:${index}`, type: "formula", equation, topic, children: []
    }));
    const category = { id: "category:shared", type: "category", children: formulaNodes };
    const summaries = summarizeTopicMasteryTree([category], equation => values.get(equation.id));
    const categorySummary = summaries.get(category.id);
    // No shared-topic context is declared in this fixture, so each one-node
    // formula carries its intrinsic unit material mass.
    const expected = (0.8 + 0.2 + 0.5) / 3;
    assert.ok(Math.abs(categorySummary.score - expected) < 1e-12);
    assert.equal(categorySummary.observed, 2);
    assert.equal(categorySummary.total, 3);
    assert.equal(categorySummary.observedScore, 0.5, "the evidence-backed score excludes the unseen formula neutral prior");
});
test("mastery is evaluated once per formula in a single post-order aggregation", () => {
    const tree = buildTopicMasteryTree(manifest, topics);
    const calls = new Map();
    const summaries = summarizeTopicMasteryTree(tree, relation => {
        calls.set(relation.id, (calls.get(relation.id) || 0) + 1);
        return { score: 0.5, hasAttempts: true };
    });
    assert.deepEqual([...calls.values()], [1, 1, 1, 1]);
    const machine = summaries.get("subject:Machine Design");
    assert.equal(machine.observed, 4);
    assert.equal(machine.score, 0.5);
    assert.equal(machine.observedScore, 0.5);
});
test("evidence-backed mastery excludes unassessed neutral priors and preserves material weighting", () => {
    const summary = summarizeTopicMasteryTree([{
            id: "weighted-category",
            type: "category",
            children: [
                { id: "formula:heavy", type: "formula", equation: { id: "eq_heavy" }, materialWeight: 3, children: [] },
                { id: "formula:light", type: "formula", equation: { id: "eq_light" }, materialWeight: 1, children: [] },
                { id: "formula:unseen", type: "formula", equation: { id: "eq_unseen" }, materialWeight: 2, children: [] }
            ]
        }], equation => ({
        eq_heavy: { score: 0.8, hasEvidence: true },
        eq_light: { score: 0.2, hasEvidence: true },
        eq_unseen: { score: 0, hasEvidence: false }
    })[equation.id]).get("weighted-category");
    assert.ok(Math.abs(summary.score - 0.6) < 1e-12, "estimated mastery includes the unseen formula 50% neutral prior");
    assert.ok(Math.abs(summary.observedScore - 0.65) < 1e-12, "observed mastery uses only assessed material, weighted 3:1");
    assert.equal(summary.observed, 2);
    assert.equal(summary.total, 3);
    assert.equal(summary.observedMaterialWeight, 4);
});
test("the classroom review tree can open the selected subject without changing the generic collapsed default", () => {
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            manifest,
            topics,
            initialExpandedNodeIds: ["subject:Machine Design"]
        });
        const machine = findNode(host, "subject", "Machine Design");
        const air = findNode(host, "subject", "Air Conditioning");
        assert.equal(childTreeNodes(machine).length, 2, "Machine Design categories are visible on first render");
        assert.equal(childTreeNodes(air).length, 0, "other subjects remain collapsed");
    });
});
test("independent curriculum registries cannot collide with each other or category labels", () => {
    const tree = buildTopicMasteryTree([
        { id: "Shared", title: "Ungrouped generated topic", subject: "Engineering", categoryPath: [] },
        { id: "nested", title: "Nested generated topic", subject: "Engineering", categoryPath: ["Shared"] }
    ], [
        { id: "Shared", equations: [] },
        { id: "nested", equations: [] }
    ], [
        { id: "Shared", title: "Imported question bank", subject: "Engineering", categoryPath: [] }
    ]);
    const subject = tree.find(node => node.label === "Engineering");
    assert.ok(subject);
    assert.deepEqual(subject.children.map(node => node.type).sort(), ["category", "mcq-set", "topic"]);
    assert.equal(new Set(subject.children.map(node => node.id)).size, 3);
    const sharedCategory = subject.children.find(node => node.type === "category");
    assert.deepEqual(sharedCategory.topicIds, ["nested"]);
    assert.deepEqual(sharedCategory.mcqIds, []);
    assert.deepEqual(subject.topicIds.sort(), ["Shared", "nested"]);
    assert.deepEqual(subject.mcqIds, ["Shared"]);
});
test("taxonomy projection IDs encode path segments without delimiter ambiguity", () => {
    const tree = buildTopicMasteryTree([
        { id: "left", title: "Left", subject: "Engineering", categoryPath: ["A/B", "C"] },
        { id: "right", title: "Right", subject: "Engineering", categoryPath: ["A", "B/C"] }
    ], [
        { id: "left", equations: [] },
        { id: "right", equations: [] }
    ]);
    const subject = tree.find(node => node.label === "Engineering");
    assert.equal(subject.children.length, 2);
    const nested = subject.children.map(node => node.children[0]);
    assert.notEqual(nested[0].id, nested[1].id);
});
test("MCQ banks use the same topic mastery presentation and sort by their own evidence", () => {
    const mcqManifests = [
        { id: "mcq-high", title: "High mastery bank", subject: "Control Engineering", categoryPath: ["Control"] },
        { id: "mcq-low", title: "Low mastery bank", subject: "Control Engineering", categoryPath: ["Control"] }
    ];
    const mcqMasteryById = new Map([
        ["mcq-low", { mastery: 0.2, seen: 2, total: 10 }],
        ["mcq-high", { mastery: 0.8, seen: 8, total: 10 }]
    ]);
    const tree = buildTopicMasteryTree([], [], mcqManifests);
    const summaries = summarizeTopicMasteryTree(tree, () => 0);
    sortTopicMasteryTree(tree, summaries, mcqMasteryById);
    const category = tree[0].children[0];
    assert.deepEqual(category.children.map(node => node.mcqId), ["mcq-low", "mcq-high"]);
    withMockDocument(() => {
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            mcqManifests,
            mcqMasteryById,
            initialExpandedNodeIds: [tree[0].id, category.id]
        });
        const low = findNode(host, "mcq-set", "Low mastery bank");
        const lowPercentage = low.querySelectorAll(".topic-mastery-percentage")[0];
        assert.ok(low.classList.contains("topic-mastery-topic"), "MCQ bank leaves receive the same topic styling as generated-topic leaves");
        assert.equal(lowPercentage.textContent, "Presented: 2/10");
        assert.match(lowPercentage.getAttribute("aria-label"), /Presented count is exposure only/);
        assert.match(lowPercentage.title, /Presented count is exposure only/);
        assert.match(lowPercentage.title, /does not establish an attempt, correctness, independent performance, retention, or transfer/);
        const categoryNode = findNode(host, "category", "Control");
        const categoryPercentage = categoryNode.querySelectorAll(".topic-mastery-percentage")[0];
        assert.equal(categoryPercentage.textContent, "Presented: 10/20", "a pure-MCQ category displays its MCQ-only weighted exposure aggregate");
        assert.match(categoryPercentage.getAttribute("aria-label"), /Presented count is exposure only/);
        assert.equal(categoryNode.querySelectorAll(".topic-mastery-bar").length, 0, "pure-MCQ aggregate exposure is never rendered as a mastery bar");
        const subjectNode = findNode(host, "subject", "Control Engineering");
        const subjectPercentage = subjectNode.querySelectorAll(".topic-mastery-percentage")[0];
        assert.equal(subjectPercentage.textContent, "Presented: 10/20", "a pure-MCQ subject displays the same aggregate exposure presentation");
        assert.match(subjectPercentage.getAttribute("aria-label"), /Presented count is exposure only/);
        assert.equal(subjectNode.querySelectorAll(".topic-mastery-bar").length, 0, "pure-MCQ subject exposure is never rendered as a mastery bar");
    });
});
test("mastery tree distinguishes never-assessed, evidence-decayed, and retained formula states", () => {
    withMockDocument(() => {
        const stateManifest = [{
                id: "selection_state_topic",
                title: "Selection State Topic",
                subject: "Engineering",
                categoryPath: ["Learning"]
            }];
        const stateTopics = [{
                id: "selection_state_topic",
                equations: [
                    { id: "eq_retained_state", name: "Retained evidence" },
                    { id: "eq_decayed_state", name: "Decayed evidence" },
                    { id: "eq_unassessed_state", name: "Never assessed" }
                ]
            }];
        const observations = new Map([
            ["eq_retained_state", {
                    score: 0.8,
                    selectionMastery: 0.5,
                    hasEvidence: true,
                    hasAttempts: true,
                    attempts: 4
                }],
            ["eq_decayed_state", {
                    score: 0.5,
                    selectionMastery: 0,
                    hasEvidence: false,
                    hasAttempts: true,
                    attempts: 7
                }],
            ["eq_unassessed_state", {
                    score: 0.5,
                    selectionMastery: 0,
                    hasEvidence: false,
                    hasAttempts: false,
                    attempts: 0
                }]
        ]);
        const lookup = equation => observations.get(equation.id);
        const tree = buildTopicMasteryTree(stateManifest, stateTopics);
        const summaries = summarizeTopicMasteryTree(tree, lookup);
        const summary = summaries.get("topic:selection_state_topic");
        assert.equal(summary.observed, 1);
        assert.equal(summary.attempted, 2);
        assert.equal(summary.decayed, 1);
        assert.equal(summary.unassessed, 1);
        assert.equal(summary.score, 0.6, "posterior aggregation remains separate");
        assert.ok(Math.abs(summary.selectionMastery - (0.5 / 3)) < 1e-12, "selection aggregation includes zero contributions from decayed and never-assessed leaves");
        const host = new MockElement();
        renderTopicMasteryTree(host, {
            manifest: stateManifest,
            topics: stateTopics,
            selectedTopicIds: [],
            initialExpandedNodeIds: [
                "subject:Engineering",
                "category:Engineering:[\"Learning\"]",
                "topic:selection_state_topic"
            ],
            getMastery: lookup
        });
        const subject = findNode(host, "subject", "Engineering");
        const topic = findNode(host, "topic", "Selection State Topic");
        assert.equal(percentageFor(subject), "Evidence retained: 1/3 · 1 decayed · 1 not assessed");
        assert.equal(percentageFor(topic), "Evidence retained: 1/3 · 1 decayed · 1 not assessed");
        assert.equal(percentageFor(findNode(host, "formula", "Retained evidence")), "Mastery estimate 50%");
        assert.equal(percentageFor(findNode(host, "formula", "Decayed evidence")), "Evidence decayed");
        assert.equal(percentageFor(findNode(host, "formula", "Never assessed")), "Not assessed");
        assert.equal(findNode(host, "formula", "Retained evidence").querySelectorAll(".topic-mastery-bar").length, 1);
        assert.equal(findNode(host, "formula", "Decayed evidence").querySelectorAll(".topic-mastery-bar").length, 0);
        assert.equal(findNode(host, "formula", "Never assessed").querySelectorAll(".topic-mastery-bar").length, 0);
    });
});
test("curriculum sibling sorting uses endpoint selection mastery rather than Bayesian posterior", () => {
    const tree = [{
            id: "subject:Engineering",
            label: "Engineering",
            type: "subject",
            topicIds: ["posterior_high", "selection_high"],
            mcqIds: [],
            children: [
                { id: "topic:posterior_high", label: "Posterior High", type: "topic", topicIds: ["posterior_high"], mcqIds: [], children: [] },
                { id: "topic:selection_high", label: "Selection High", type: "topic", topicIds: ["selection_high"], mcqIds: [], children: [] }
            ]
        }];
    const summaries = new Map([
        ["topic:posterior_high", { score: 0.95, selectionMastery: 0.1, total: 1, observed: 1, attempted: 1, decayed: 0, unassessed: 0, hasEvidence: true }],
        ["topic:selection_high", { score: 0.6, selectionMastery: 0.9, total: 1, observed: 1, attempted: 1, decayed: 0, unassessed: 0, hasEvidence: true }],
        ["subject:Engineering", { score: 0.775, selectionMastery: 0.5, total: 2, observed: 2, attempted: 2, decayed: 0, unassessed: 0, hasEvidence: true }]
    ]);
    sortTopicMasteryTree(tree, summaries);
    assert.deepEqual(tree[0].children.map(node => node.label), ["Posterior High", "Selection High"], "the lower selection score sorts first even when its posterior mean is higher");
});
test("tree exposes progressive evidence interpretation without changing selection state", () => {
    withMockDocument(() => {
        const container = new MockElement("div");
        const selections = [];
        renderTopicMasteryTree(container, { manifest, topics, onSelectionChange: value => selections.push(value) });
        const help = container.children.find(child => child.className === "topic-mastery-help");
        assert.ok(help, "the tree should provide a native progressive-disclosure evidence explanation");
        assert.equal(help.children[0].textContent, "How to read this tree");
        const explanation = help.children[1].textContent;
        assert.match(explanation, /Mastery estimate: based on retained assessment evidence/);
        assert.match(explanation, /Presented: on MCQ banks, this counts question exposure only/);
        assert.match(explanation, /Not assessed: no qualifying evidence is available/);
        assert.deepEqual(selections, [], "opening explanatory help must not mutate learner selection");
    });
});
