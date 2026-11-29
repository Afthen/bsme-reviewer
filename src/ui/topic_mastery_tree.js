/**
 * src/ui/topic_mastery_tree.js
 *
 * One recursive tree is both the topic review-set selector and the formula
 * mastery view. The generated TOPIC_MANIFEST is the sole source of folder
 * hierarchy; each loaded topic's relation DAG contributes formula leaves.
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
 * Categories come only from the generated filesystem manifest. Relation
 * metadata is deliberately not used to create or repair taxonomy branches.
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
    topicNode.topic = topicsById.get(entry.id) || null;

    const seenRelations = new Set();
    for (const relation of topicNode.topic?.relations || []) {
      if (!relation || typeof relation !== "object") continue;
      const masteryKey = relation.masteryId || relation.id;
      if (!masteryKey || seenRelations.has(masteryKey)) continue;
      seenRelations.add(masteryKey);
      topicNode.children.push(makeNode(
        `formula:${entry.id}:${masteryKey}`,
        relation.name || relation.id || "Unnamed formula",
        "formula",
        { relation, topic: topicNode.topic }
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

function normalizeMastery(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { score: Math.max(0, Math.min(1, value)), hasEvidence: true, attempts: null };
  }
  if (value && typeof value === "object") {
    return {
      score: Math.max(0, Math.min(1, Number.isFinite(value.score) ? value.score : 0)),
      hasEvidence: value.hasAttempts === true || value.hasEvidence === true,
      attempts: Number.isFinite(value.attempts) ? value.attempts : null
    };
  }
  return { score: 0, hasEvidence: false, attempts: null };
}

/**
 * One post-order pass computes every formula score once and every ancestor
 * aggregate once. The returned Map is a read-only render projection.
 */
export function summarizeTopicMasteryTree(tree, getMastery = () => 0) {
  const summaries = new Map();
  function visit(node) {
    let summary;
    if (node.type === "formula") {
      const mastery = normalizeMastery(getMastery(node.relation, node.topic));
      summary = {
        score: mastery.score,
        scoreSum: mastery.hasEvidence ? mastery.score : 0,
        hasEvidence: mastery.hasEvidence,
        observed: mastery.hasEvidence ? 1 : 0,
        total: 1,
        attempts: mastery.attempts
      };
    } else {
      const children = node.children.map(visit);
      const scoreSum = children.reduce((sum, item) => sum + item.scoreSum, 0);
      const observed = children.reduce((sum, item) => sum + item.observed, 0);
      const total = children.reduce((sum, item) => sum + item.total, 0);
      summary = {
        score: observed > 0 ? scoreSum / observed : 0,
        scoreSum,
        hasEvidence: observed > 0,
        observed,
        total,
        attempts: null
      };
    }
    summaries.set(node.id, summary);
    return summary;
  }
  tree.forEach(visit);
  return summaries;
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
    percentage.textContent = summary.hasEvidence
      ? (node.type === "formula"
        ? `${Math.round(summary.score * 100)}%`
        : `${Math.round(summary.score * 100)}% · ${summary.observed}/${summary.total}`)
      : "—";
    percentage.title = summary.hasEvidence
      ? `${summary.observed} of ${summary.total} formulas assessed`
      : "No assessed formulas";
    row.appendChild(percentage);
    wrapper.appendChild(row);

    if (summary.total > 0) {
      const bar = document.createElement("div");
      bar.className = `topic-mastery-bar topic-mastery-bar-${node.type}`;
      bar.style.marginLeft = `${(depth + 1) * 0.62 + 1.35}rem`;
      const fill = document.createElement("div");
      fill.className = "topic-mastery-bar-fill";
      fill.style.width = summary.hasEvidence ? `${summary.score * 100}%` : "0%";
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

export function getOklabMasteryColor(mastery = 0) {
  const m = Math.max(0, Math.min(1, mastery));
  const low = [0.63, 0.22, 0.12];
  const mid = [0.75, 0.06, 0.16];
  const high = [0.72, -0.17, 0.14];
  const from = m < 0.5 ? low : mid;
  const to = m < 0.5 ? mid : high;
  const t = m < 0.5 ? m / 0.5 : (m - 0.5) / 0.5;
  const L = from[0] + t * (to[0] - from[0]);
  const a = from[1] + t * (to[1] - from[1]);
  const b = from[2] + t * (to[2] - from[2]);
  return `oklab(${L.toFixed(3)} ${a.toFixed(3)} ${b.toFixed(3)})`;
}
