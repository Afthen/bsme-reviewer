import { getOklabMasteryColor } from "./mastery_colors.js";
import {
  summarizeMasteryMaterial,
  combineMasterySummaries
} from "../mastery/aggregation.js";
export { getOklabMasteryColor } from "./mastery_colors.js";

/**
 * src/ui/topic_mastery_tree.js
 *
 * One recursive tree is both the topic review-set selector and the equation
 * mastery view. The generated TOPIC_MANIFEST is the sole source of folder
 * hierarchy; each loaded topic's canonical equation inventory contributes leaves.
 */
const collapsedNodes = new Set();
const expandedNodes = new Set();

function makeNode(id, label, type, extra = {}) {
  return { id, label, type, children: [], topicIds: [], ...extra, _childMap: new Map() };
}

function getOrCreate(parent, key, id, label, type, extra = {}) {
  if (!parent._childMap.has(key)) {
    const node = makeNode(id, label, type, extra);
    parent._childMap.set(key, node);
    parent.children.push(node);
  }
  return parent._childMap.get(key);
}

/**
 * Builds Subject -> folder categories -> Topic -> Formula.
 * Categories come only from the generated filesystem manifest. The supplied
 * formula projection contributes leaves but never defines taxonomy.
 */
export function buildTopicMasteryTree(manifest = [], topics = []) {
  const topicsById = new Map(topics.filter(Boolean).map(topic => [topic.id, topic]));
  const roots = new Map();

  for (const entry of manifest) {
    if (!entry || typeof entry.id !== "string") continue;
    const subjectName = entry.subject || "General Engineering";
    if (!roots.has(subjectName)) {
      roots.set(subjectName, makeNode(
        `subject:${subjectName}`, subjectName, "subject"
      ));
    }

    const subjectNode = roots.get(subjectName);
    let parent = subjectNode;
    const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
      ? entry.categoryPath
      : (entry.category ? [entry.category] : []);

    for (let i = 0; i < categoryPath.length; i++) {
      const segment = String(categoryPath[i] ?? "").trim();
      if (!segment) continue;
      const pathKey = categoryPath.slice(0, i + 1).join("/");
      parent = getOrCreate(
        parent,
        segment,
        `category:${subjectName}:${pathKey}`,
        segment,
        "category"
      );
    }

    const topicNode = getOrCreate(
      parent,
      entry.id,
      `topic:${entry.id}`,
      entry.title || entry.id,
      "topic",
      { topicId: entry.id }
    );
    topicNode.topicIds = [entry.id];
    const equationProjection = topicsById.get(entry.id);
    topicNode.topic = equationProjection
      ? {
          ...equationProjection,
          title: entry.title || equationProjection.title || entry.id,
          subject: entry.subject || equationProjection.subject || null,
          category: entry.category ?? equationProjection.category ?? null,
          categoryPath: Array.isArray(entry.categoryPath)
            ? entry.categoryPath
            : (equationProjection.categoryPath || [])
        }
      : null;

    const seenEquations = new Set();
    for (const equation of topicNode.topic?.equations || []) {
      if (!equation || typeof equation !== "object") continue;
      const masteryKey = equation.masteryId || equation.id;
      if (!masteryKey || seenEquations.has(masteryKey)) continue;
      seenEquations.add(masteryKey);
      topicNode.children.push(makeNode(
        `formula:${entry.id}:${masteryKey}`,
        equation.name || equation.id || "Unnamed formula",
        "formula",
        { equation, topic: topicNode.topic, materialWeight: equation.materialWeight }
      ));
    }
  }

  function finalize(node) {
    if (node.type !== "formula") {
      // Aggregate only after descendants have finalized their own topic IDs;
      // otherwise a Subject sees empty category IDs and cannot select its tree.
      node.children.forEach(finalize);
      node.topicIds = node.type === "topic"
        ? [node.topicId]
        : [...new Set(node.children.flatMap(child => child.topicIds))];
    }
    delete node._childMap;
  }
  const tree = [...roots.values()];
  tree.forEach(finalize);
  return tree;
}

/**
 * One post-order pass computes each formula leaf in its owning topic context
 * and combines conserved material summaries at every taxonomy ancestor.
 */
export function summarizeTopicMasteryTree(tree, getMastery = () => 0) {
  const summaries = new Map();

  function visit(node) {
    let summary;
    if (node.type === "formula") {
      summary = summarizeMasteryMaterial(
        [{ equation: node.equation, topic: node.topic, materialWeight: node.materialWeight }],
        getMastery
      );
    } else {
      summary = combineMasterySummaries(node.children.map(visit));
    }
    summaries.set(node.id, summary);
    return summary;
  }

  tree.forEach(visit);
  return summaries;
}

/**
 * Sort every sibling collection from lowest to highest mastery.
 *
 * The recursion is intentionally top-down in presentation: subjects are sorted
 * by their pooled descendant score, then each subject's categories, each
 * category's topics, and each topic's equations. Sorting is a view projection;
 * the canonical manifest, source inventories, and problem-selection policy are
 * left untouched. Equal scores use stable label/id tie-breaks.
 */
export function sortTopicMasteryTree(tree = [], summaries = new Map()) {
  const scoreOf = node => {
    const score = summaries.get(node.id)?.score;
    return Number.isFinite(score) ? score : 0;
  };
  const compareText = (left, right) => {
    const a = String(left ?? "");
    const b = String(right ?? "");
    return a < b ? -1 : a > b ? 1 : 0;
  };

  function sortSiblings(nodes) {
    nodes.sort((a, b) =>
      (scoreOf(a) - scoreOf(b)) ||
      compareText(a.label, b.label) ||
      compareText(a.id, b.id)
    );
    for (const node of nodes) {
      if (Array.isArray(node.children) && node.children.length > 0) {
        sortSiblings(node.children);
      }
    }
  }

  sortSiblings(tree);
  return tree;
}

function nodeIsExpanded(node) {
  if (expandedNodes.has(node.id)) return true;
  if (collapsedNodes.has(node.id)) return false;
  return node.type !== "topic";
}

function setNodeExpanded(node, expanded) {
  if (expanded) {
    collapsedNodes.delete(node.id);
    expandedNodes.add(node.id);
  } else {
    expandedNodes.delete(node.id);
    collapsedNodes.add(node.id);
  }
}

/**
 * Render the unified hierarchy. Checkbox changes are emitted as a complete
 * selected topic-id list; ancestor checkboxes are derived and indeterminate.
 */
export function renderTopicMasteryTree(container, options = {}) {
  if (!container) return;
  container.__topicMasteryOptions = options;
  const {
    manifest = [],
    topics = [],
    selectedTopicIds = [],
    getMastery = () => 0,
    onSelectionChange = null
  } = options;

  const tree = buildTopicMasteryTree(manifest, topics);
  const summaries = summarizeTopicMasteryTree(tree, getMastery);
  sortTopicMasteryTree(tree, summaries);
  const selected = new Set(selectedTopicIds);
  container.innerHTML = "";

  function commitSelection(nextSelected) {
    const ids = manifest.map(entry => entry.id).filter(id => nextSelected.has(id));
    // Controlled component: the application is the sole selection owner.
    // It persists the proposed IDs and calls updateTopicMasteryTree with state.
    onSelectionChange?.(ids);
  }

  function renderNode(node, depth = 0) {
    const summary = summaries.get(node.id);
    const isBranch = node.children.length > 0;
    const isExpanded = isBranch && nodeIsExpanded(node);
    const wrapper = document.createElement("div");
    wrapper.className = `topic-mastery-node topic-mastery-${node.type}`;
    wrapper.dataset.nodeId = node.id;

    const row = document.createElement("div");
    row.className = "topic-mastery-row";
    row.style.paddingLeft = `${depth * 0.62}rem`;

    if (isBranch) {
      const disclosure = document.createElement("button");
      disclosure.type = "button";
      disclosure.className = "topic-mastery-disclosure";
      disclosure.textContent = isExpanded ? "▾" : "▸";
      disclosure.setAttribute("aria-label", `${isExpanded ? "Collapse" : "Expand"} ${node.label}`);
      disclosure.setAttribute("aria-expanded", String(isExpanded));
      disclosure.addEventListener("click", event => {
        event.stopPropagation();
        setNodeExpanded(node, !isExpanded);
        renderTopicMasteryTree(container, options);
      });
      row.appendChild(disclosure);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "topic-mastery-disclosure-spacer";
      row.appendChild(spacer);
    }

    if (node.type !== "formula") {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "topic-mastery-checkbox";
      checkbox.setAttribute("aria-label", `Include ${node.label} in review set`);
      const descendantIds = node.topicIds || [];
      const chosen = descendantIds.filter(id => selected.has(id)).length;
      checkbox.checked = descendantIds.length > 0 && chosen === descendantIds.length;
      checkbox.indeterminate = chosen > 0 && chosen < descendantIds.length;
      checkbox.addEventListener("click", event => event.stopPropagation());
      checkbox.addEventListener("change", () => {
        const next = new Set(selected);
        for (const id of descendantIds) {
          if (checkbox.checked) next.add(id);
          else next.delete(id);
        }
        commitSelection(next);
      });
      row.appendChild(checkbox);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "topic-mastery-checkbox-spacer";
      row.appendChild(spacer);
    }

    const label = document.createElement("span");
    label.className = "topic-mastery-label";
    label.textContent = node.label;
    label.title = node.label;
    row.appendChild(label);

    const percentage = document.createElement("span");
    percentage.className = "topic-mastery-percentage";
    percentage.textContent = node.type === "formula"
      ? (summary.hasEvidence ? `${Math.round(summary.score * 100)}%` : "—")
      : (summary.total > 0
        ? (summary.hasEvidence
          ? `${Math.round(summary.score * 100)}% est / ${Math.round(summary.observedScore * 100)}% obs · ${summary.observed}/${summary.total}`
          : `— · 0/${summary.total}`)
        : "—");
    percentage.title = node.type === "formula"
      ? (summary.hasEvidence
        ? `${Math.round(summary.score * 100)}% posterior estimate from ${summary.attempts ?? "some"} retained observations`
        : "Not yet assessed; neutral prior is not shown as demonstrated mastery")
      : (summary.total > 0
        ? `Estimated mastery: ${Math.round(summary.score * 100)}%. Evidence-backed mastery: ${summary.hasEvidence ? `${Math.round(summary.observedScore * 100)}%` : "not yet assessed"}. ${summary.observed} of ${summary.total} formulas have retained evidence. The estimate includes neutral priors for unassessed formulas.`
        : "No formula material");
    row.appendChild(percentage);
    wrapper.appendChild(row);

    if (summary.total > 0) {
      const bar = document.createElement("div");
      bar.className = `topic-mastery-bar topic-mastery-bar-${node.type}`;
      bar.style.marginLeft = `${(depth + 1) * 0.62 + 1.35}rem`;
      const fill = document.createElement("div");
      fill.className = "topic-mastery-bar-fill";
      fill.style.width = `${summary.score * 100}%`;
      fill.style.background = summary.hasEvidence
        ? getOklabMasteryColor(summary.score)
        : "var(--border-subtle)";
      bar.appendChild(fill);
      wrapper.appendChild(bar);
    }

    if (node.type === "formula") {
      row.title = summary.hasEvidence
        ? `${node.label} — ${Math.round(summary.score * 100)}% estimated mastery, ${summary.attempts ?? "some"} observations`
        : `${node.label} — not yet assessed`;
    } else if (isBranch && isExpanded) {
      const children = document.createElement("div");
      children.className = "topic-mastery-children";
      for (const child of node.children) children.appendChild(renderNode(child, depth + 1));
      wrapper.appendChild(children);
    }

    return wrapper;
  }

  for (const root of tree) container.appendChild(renderNode(root));

  const footer = document.createElement("div");
  footer.className = "topic-mastery-footer";
  const count = document.createElement("span");
  count.className = "topic-mastery-count";
  count.textContent = `${selected.size} of ${manifest.length} topics selected`;
  footer.appendChild(count);

  const actions = document.createElement("div");
  actions.className = "topic-mastery-actions";
  for (const [label, checked] of [["Select all", true], ["Clear", false]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-mini-btn";
    button.textContent = label;
    button.addEventListener("click", () => {
      const next = checked
        ? new Set(manifest.map(entry => entry.id))
        : new Set();
      commitSelection(next);
    });
    actions.appendChild(button);
  }
  footer.appendChild(actions);
  container.appendChild(footer);
}

export function initTopicMasteryTree(options = {}) {
  const container = document.getElementById("weight-bars-el");
  if (!container) return;
  container.__topicMasteryOptions = options;
  renderTopicMasteryTree(container, options);
}

export function updateTopicMasteryTree(options = {}) {
  const container = document.getElementById("weight-bars-el");
  if (!container) return;
  const current = container.__topicMasteryOptions || {};
  const next = { ...current, ...options };
  container.__topicMasteryOptions = next;
  renderTopicMasteryTree(container, next);
}

export function openTopicMasteryTree() {
  document.getElementById("sidebar-drawer")?.classList.add("open");
  document.getElementById("sidebar-overlay")?.classList.add("active");
}

export function closeTopicMasteryTree() {
  document.getElementById("sidebar-drawer")?.classList.remove("open");
  document.getElementById("sidebar-overlay")?.classList.remove("active");
}
