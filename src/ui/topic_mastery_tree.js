import { getOklabMasteryColor } from "./mastery_colors.js";
import { createOcticon } from "./octicons.js";
import {
  summarizeMasteryMaterial,
  combineMasterySummaries
} from "../mastery/aggregation.js";

/**
 * src/ui/topic_mastery_tree.js
 *
 * One typed curriculum projection drives review-set selection and per-domain
 * mastery display. Each independent registry contributes its own category
 * metadata and selectable leaves; generated topic equations remain formula
 * leaves, and MCQ banks remain MCQ leaves.
 */
function makeNode(id, label, type, extra = {}) {
  return { id, label, type, children: [], topicIds: [], mcqIds: [], ...extra, _childMap: new Map() };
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
 * Builds Subject -> registry-derived category paths -> typed curriculum leaves.
 * The generated topic manifest supplies topic taxonomy and formula projection;
 * the independent MCQ manifest supplies MCQ-bank taxonomy and leaves. Neither
 * registry is copied into the other's content or persistence model.
 */
export function buildTopicMasteryTree(manifest = [], topics = [], mcqManifests = []) {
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
      const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
      parent = getOrCreate(
        parent,
        `category:${segment}`,
        `category:${subjectName}:${pathKey}`,
        segment,
        "category"
      );
    }

    const topicNode = getOrCreate(
      parent,
      `topic:${entry.id}`,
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


  // MCQ banks share the visible taxonomy and parent-selection behavior, but
  // remain typed leaves owned by the independent MCQ registry and engine.
  for (const entry of mcqManifests) {
    if (!entry || typeof entry.id !== "string") continue;
    const subjectName = entry.subject || "General Engineering";
    if (!roots.has(subjectName)) {
      roots.set(subjectName, makeNode(`subject:${subjectName}`, subjectName, "subject"));
    }
    let parent = roots.get(subjectName);
    const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
      ? entry.categoryPath
      : (entry.category ? [entry.category] : []);
    for (let i = 0; i < categoryPath.length; i++) {
      const segment = String(categoryPath[i] ?? "").trim();
      if (!segment) continue;
      const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
      parent = getOrCreate(parent, `category:${segment}`, `category:${subjectName}:${pathKey}`, segment, "category");
    }
    const bankNode = getOrCreate(
      parent, `mcq:${entry.id}`, `mcq:${entry.id}`, entry.title || entry.id, "mcq-set",
      { mcqId: entry.id, bank: entry }
    );
    bankNode.mcqIds = [entry.id];
  }

  function finalize(node) {
    if (node.type !== "formula") {
      // Aggregate only after descendants have finalized their typed IDs;
      // otherwise a parent cannot select its complete topic/MCQ subtree.
      node.children.forEach(finalize);
      node.topicIds = node.type === "topic"
        ? [node.topicId]
        : [...new Set(node.children.flatMap(child => child.topicIds))];
      node.mcqIds = node.type === "mcq-set"
        ? [node.mcqId]
        : [...new Set(node.children.flatMap(child => child.mcqIds))];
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
    if (node.type === "mcq-set") {
      // MCQ evidence is a separate domain; never fold it into formula mastery.
      summary = combineMasterySummaries([]);
    } else if (node.type === "formula") {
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
function recursiveDisplayScore(summary) {
  if (Number.isFinite(summary?.selectionMastery)) {
    return Math.max(0, Math.min(1, summary.selectionMastery));
  }
  const contributions = summary?.contributions;
  if (!(contributions instanceof Map)) return 0;

  let scoreSum = 0;
  let materialWeight = 0;
  for (const contribution of contributions.values()) {
    const weight = Number.isFinite(contribution?.weight)
      ? Math.max(0, contribution.weight)
      : 0;
    materialWeight += weight;
    const selectionMastery = Number.isFinite(contribution?.selectionMastery)
      ? contribution.selectionMastery
      : (contribution?.hasEvidence && Number.isFinite(contribution.score)
        ? contribution.score
        : 0);
    scoreSum += weight * Math.max(0, Math.min(1, selectionMastery));
  }
  return materialWeight > 0 ? scoreSum / materialWeight : 0;
}

function mcqMasteryEntry(mcqMasteryById, id) {
  return mcqMasteryById instanceof Map ? mcqMasteryById.get(id) : mcqMasteryById?.[id];
}

function aggregateMcqMastery(ids, mcqMasteryById) {
  let total = 0;
  let observed = 0;
  let weightedScore = 0;
  for (const id of ids || []) {
    const entry = mcqMasteryEntry(mcqMasteryById, id);
    if (!entry) continue;
    const bankTotal = Math.max(0, Math.trunc(Number(entry.total) || 0));
    const bankObserved = Math.max(0, Math.min(bankTotal, Math.trunc(Number(entry.seen) || 0)));
    const bankScore = Math.max(0, Math.min(1, Number(entry.mastery) || 0));
    total += bankTotal;
    observed += bankObserved;
    weightedScore += bankScore * bankTotal;
  }
  return {
    score: total > 0 ? weightedScore / total : 0,
    total,
    observed,
    attempted: observed,
    decayed: 0,
    unassessed: Math.max(0, total - observed),
    hasEvidence: observed > 0
  };
}

function masteryPresentationForNode(node, summary, mcqMasteryById) {
  const topicIds = Array.isArray(node.topicIds) ? node.topicIds : [];
  const mcqIds = Array.isArray(node.mcqIds) ? node.mcqIds : [];
  // Pure-MCQ subtrees get an MCQ-only aggregate. Mixed parents continue to
  // display generated-problem mastery only; unlike evidence domains are never
  // averaged together.
  if (topicIds.length === 0 && mcqIds.length > 0) {
    return aggregateMcqMastery(mcqIds, mcqMasteryById);
  }
  return {
    score: recursiveDisplayScore(summary),
    total: Math.max(0, Number(summary?.total) || 0),
    observed: Math.max(0, Number(summary?.observed) || 0),
    attempted: Math.max(0, Number(summary?.attempted) || 0),
    decayed: Math.max(0, Number(summary?.decayed) || 0),
    unassessed: Math.max(0, Number(summary?.unassessed) || 0),
    hasEvidence: Boolean(summary?.hasEvidence)
  };
}

export function sortTopicMasteryTree(tree = [], summaries = new Map(), mcqMasteryById = new Map()) {
  const scoreOf = node => masteryPresentationForNode(node, summaries.get(node.id), mcqMasteryById).score;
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

function nodeIsExpanded(node, state) {
  return state.expanded.has(node.id) && !state.collapsed.has(node.id);
}

function setNodeExpanded(node, expanded, state) {
  if (expanded) {
    state.collapsed.delete(node.id);
    state.expanded.add(node.id);
  } else {
    state.expanded.delete(node.id);
    state.collapsed.add(node.id);
  }
}

/**
 * Render the unified hierarchy. Checkbox changes emit complete, separately
 * typed topic and MCQ ID selections; ancestor checkboxes are derived and
 * indeterminate across both descendant domains.
 */
export function renderTopicMasteryTree(container, options = {}) {
  if (!container) return;
  container.__topicMasteryOptions = options;
  const expansionState = container.__topicMasteryExpansion || {
    expanded: new Set(options.initialExpandedNodeIds || []),
    collapsed: new Set()
  };
  container.__topicMasteryExpansion = expansionState;
  const {
    manifest = [],
    topics = [],
    selectedTopicIds = [],
    mcqManifests = [],
    selectedMcqIds = [],
    mcqMasteryById = new Map(),
    getMastery = () => 0,
    onSelectionChange = null,
    onDeleteMcqSet = null
  } = options;

  const tree = buildTopicMasteryTree(manifest, topics, mcqManifests);
  const summaries = summarizeTopicMasteryTree(tree, getMastery);
  sortTopicMasteryTree(tree, summaries, mcqMasteryById);
  const selectedTopics = new Set(selectedTopicIds);
  const selectedMcqs = new Set(selectedMcqIds);
  container.innerHTML = "";
  const treeRoot = document.createElement("div");
  treeRoot.className = "topic-mastery-tree";
  treeRoot.setAttribute("role", "tree");
  treeRoot.setAttribute("aria-label", "Curriculum and mastery");
  container.appendChild(treeRoot);

  function commitSelection(nextTopics, nextMcqs) {
    const topicIds = manifest.map(entry => entry.id).filter(id => nextTopics.has(id));
    const mcqIds = mcqManifests.map(entry => entry.id).filter(id => nextMcqs.has(id));
    container.__topicMasteryRestoreFocus = true;
    onSelectionChange?.({ topicIds, mcqIds });
  }

  function renderNode(node, depth = 0) {
    const summary = summaries.get(node.id) || { score: 0, observed: 0, total: 0, hasEvidence: false };
    const isBranch = node.children.length > 0;
    const isExpanded = isBranch && nodeIsExpanded(node, expansionState);
    const wrapper = document.createElement("div");
    const typeClass = node.type === "mcq-set" ? "topic-mastery-topic topic-mastery-mcq-set" : `topic-mastery-${node.type}`;
    wrapper.className = `topic-mastery-node ${typeClass}`;
    wrapper.setAttribute("role", "treeitem");
    wrapper.setAttribute("aria-level", String(depth + 1));
    wrapper.setAttribute("aria-label", node.label);
    wrapper.tabIndex = -1;
    if (isBranch) wrapper.setAttribute("aria-expanded", String(isExpanded));
    if (node.type === "formula") wrapper.setAttribute("aria-disabled", "true");
    wrapper.dataset.nodeId = node.id;
    wrapper.dataset.nodeType = node.type;
    if (node.topicId) wrapper.dataset.topicId = node.topicId;
    if (node.mcqId) wrapper.dataset.mcqId = node.mcqId;

    const row = document.createElement("div");
    row.className = "topic-mastery-row";
    let nodeDisclosure = null;
    let nodeCheckbox = null;
    row.style.paddingLeft = `${depth * 0.62}rem`;

    if (isBranch) {
      const disclosure = document.createElement("button");
      disclosure.type = "button";
      disclosure.className = "topic-mastery-disclosure";
      disclosure.tabIndex = -1;
      disclosure.setAttribute("aria-hidden", "true");
      disclosure.appendChild(createOcticon(isExpanded ? "chevron-down" : "chevron-right"));
      disclosure.setAttribute("aria-label", `${isExpanded ? "Collapse" : "Expand"} ${node.label}`);
      disclosure.setAttribute("aria-expanded", String(isExpanded));
      nodeDisclosure = disclosure;
      disclosure.addEventListener("click", event => {
        event.stopPropagation();
        container.__topicMasteryFocusNodeId = node.id;
        container.__topicMasteryRestoreFocus = true;
        setNodeExpanded(node, !isExpanded, expansionState);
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
      nodeCheckbox = checkbox;
      checkbox.setAttribute("aria-label", `Include ${node.label} in review set`);
      checkbox.setAttribute("aria-hidden", "true");
      checkbox.tabIndex = -1;
      const descendantTopicIds = node.topicIds || [];
      const descendantMcqIds = node.mcqIds || [];
      const descendantCount = descendantTopicIds.length + descendantMcqIds.length;
      const chosen = descendantTopicIds.filter(id => selectedTopics.has(id)).length
        + descendantMcqIds.filter(id => selectedMcqs.has(id)).length;
      checkbox.checked = descendantCount > 0 && chosen === descendantCount;
      checkbox.indeterminate = chosen > 0 && chosen < descendantCount;
      wrapper.setAttribute("aria-checked", checkbox.indeterminate ? "mixed" : String(checkbox.checked));
      checkbox.addEventListener("click", event => event.stopPropagation());
      checkbox.addEventListener("change", () => {
        container.__topicMasteryFocusNodeId = node.id;
        container.__topicMasteryRestoreFocus = true;
        const nextTopics = new Set(selectedTopics);
        const nextMcqs = new Set(selectedMcqs);
        for (const id of descendantTopicIds) {
          if (checkbox.checked) nextTopics.add(id);
          else nextTopics.delete(id);
        }
        for (const id of descendantMcqIds) {
          if (checkbox.checked) nextMcqs.add(id);
          else nextMcqs.delete(id);
        }
        commitSelection(nextTopics, nextMcqs);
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
    const mastery = masteryPresentationForNode(node, summary, mcqMasteryById);
    const { score, observed, total, hasEvidence, attempted, decayed, unassessed } = mastery;
    const isMcqBank = node.type === "mcq-set";
    const coverageDetail = [
      decayed > 0 ? `${decayed} decayed` : null,
      unassessed > 0 ? `${unassessed} not assessed` : null
    ].filter(Boolean).join(" · ");
    percentage.textContent = node.type === "formula"
      ? (hasEvidence ? `${Math.round(score * 100)}%` : attempted > 0 ? "Evidence decayed" : "—")
      : total > 0
        ? (hasEvidence
          ? `${Math.round(score * 100)}% · ${observed}/${total}${coverageDetail ? ` · ${coverageDetail}` : ""}`
          : decayed > 0
            ? `Evidence decayed · ${decayed}/${total}${unassessed > 0 ? ` · ${unassessed} not assessed` : ""}`
            : `Not assessed · 0/${total}`)
        : (isMcqBank ? "No questions" : "—");
    percentage.title = node.type === "formula"
      ? (hasEvidence
        ? `${Math.round(score * 100)}% selection mastery from retained evidence; Bayesian posterior remains a separate statistic`
        : attempted > 0
          ? "Previously assessed, but discounted evidence has decayed below the retention threshold. Reassess to restore selection evidence."
          : "Never assessed")
      : (total > 0
        ? (hasEvidence
          ? `${observed} of ${total} items currently retain evidence; ${decayed} previously assessed but decayed; ${unassessed} never assessed.`
          : decayed > 0
            ? `${decayed} previously assessed but evidence decayed; ${unassessed} never assessed.`
            : `Not assessed: 0 of ${total} items have attempt history.`)
        : (isMcqBank ? "This question bank contains no questions" : "No mastery items in this branch yet"));
    row.appendChild(percentage);
    wrapper.appendChild(row);

    wrapper.__topicMasteryDisclosure = nodeDisclosure;
    wrapper.__topicMasteryCheckbox = nodeCheckbox;
    wrapper.__topicMasteryChildren = null;

    if (total > 0) {
      const bar = document.createElement("div");
      bar.className = "topic-mastery-bar";
      bar.style.marginLeft = `${(depth + 1) * 0.62 + 1.35}rem`;
      const fill = document.createElement("div");
      fill.className = "topic-mastery-bar-fill";
      fill.style.width = `${score * 100}%`;
      fill.style.background = hasEvidence
        ? getOklabMasteryColor(score)
        : "var(--border-subtle)";
      bar.appendChild(fill);
      wrapper.appendChild(bar);
    }

    if (node.type === "formula") {
      row.title = summary.hasEvidence
        ? `${node.label} — ${Math.round(recursiveDisplayScore(summary) * 100)}% selection mastery from retained evidence`
        : summary.hasAttempts
          ? `${node.label} — previously assessed; evidence decayed below the retention threshold`
          : `${node.label} — never assessed`;
    } else if (node.type === "mcq-set" && node.bank?.isCustom && onDeleteMcqSet) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "topic-mastery-remove";
      remove.appendChild(createOcticon("trash"));
      const removeLabel = document.createElement("span");
      removeLabel.textContent = "Remove";
      remove.appendChild(removeLabel);
      remove.setAttribute("aria-label", `Remove imported question bank ${node.label}`);
      remove.addEventListener("click", event => {
        event.stopPropagation();
        onDeleteMcqSet(node.mcqId);
      });
      row.appendChild(remove);
    } else if (isBranch && isExpanded) {
      const children = document.createElement("div");
      children.className = "topic-mastery-children";
      children.setAttribute("role", "group");
      for (const child of node.children) children.appendChild(renderNode(child, depth + 1));
      wrapper.__topicMasteryChildren = children;
      wrapper.appendChild(children);
    }

    return wrapper;
  }

  for (const root of tree) treeRoot.appendChild(renderNode(root));
  const visibleItems = () => Array.from(treeRoot.querySelectorAll(".topic-mastery-node"));
  const focusTreeItem = item => {
    if (!item) return;
    for (const candidate of Array.from(container.querySelectorAll(".topic-mastery-node"))) {
      candidate.tabIndex = -1;
    }
    item.tabIndex = 0;
    container.__topicMasteryFocusNodeId = item.dataset.nodeId;
    item.focus?.();
  };
  const findTreeItem = target => {
    let current = target;
    while (current && current !== treeRoot && !current.classList?.contains("topic-mastery-node")) {
      current = current.parentElement;
    }
    return current === treeRoot ? null : current;
  };
  treeRoot.addEventListener("focusin", event => {
    const item = findTreeItem(event.target);
    if (item) container.__topicMasteryFocusNodeId = item.dataset.nodeId;
  });
  treeRoot.addEventListener("keydown", event => {
    const current = findTreeItem(event.target);
    if (!current) return;
    const items = visibleItems();
    const index = items.indexOf(current);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusTreeItem(items[index + (event.key === "ArrowDown" ? 1 : -1)]);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusTreeItem(event.key === "Home" ? items[0] : items.at(-1));
    } else if (event.key === "ArrowRight") {
      if (current.__topicMasteryDisclosure && current.getAttribute("aria-expanded") === "false") {
        event.preventDefault();
        const id = current.dataset.nodeId;
        current.__topicMasteryDisclosure.click();
        const expanded = Array.from(container.querySelectorAll(".topic-mastery-node")).find(item => item.dataset.nodeId === id);
        focusTreeItem(expanded?.__topicMasteryChildren?.children?.[0] || expanded);
      } else if (current.__topicMasteryChildren?.children?.length) {
        event.preventDefault();
        focusTreeItem(current.__topicMasteryChildren.children[0]);
      }
    } else if (event.key === "ArrowLeft") {
      if (current.__topicMasteryDisclosure && current.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        const id = current.dataset.nodeId;
        current.__topicMasteryDisclosure.click();
        const collapsed = Array.from(container.querySelectorAll(".topic-mastery-node")).find(item => item.dataset.nodeId === id);
        focusTreeItem(collapsed);
      } else {
        let parent = current.parentElement;
        while (parent && !parent.classList?.contains("topic-mastery-node")) parent = parent.parentElement;
        if (parent) {
          event.preventDefault();
          focusTreeItem(parent);
        }
      }
    } else if (event.key === " " && current.__topicMasteryCheckbox) {
      event.preventDefault();
      current.__topicMasteryCheckbox.click();
    }
  });
  const preferredFocus = container.__topicMasteryFocusNodeId;
  const restoreTarget = preferredFocus
    ? visibleItems().find(item => item.dataset.nodeId === preferredFocus)
    : null;
  const initialTarget = restoreTarget || visibleItems()[0];
  if (initialTarget) {
    initialTarget.tabIndex = 0;
    if (container.__topicMasteryRestoreFocus) initialTarget.focus?.();
  }
  container.__topicMasteryRestoreFocus = false;

  const footer = document.createElement("div");
  footer.className = "topic-mastery-footer";
  const count = document.createElement("span");
  count.className = "topic-mastery-count";
  count.textContent = `${selectedTopics.size + selectedMcqs.size} items selected`;
  footer.appendChild(count);

  const actions = document.createElement("div");
  actions.className = "topic-mastery-actions";
  for (const [label, checked] of [["Select all", true], ["Clear", false]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-mini-btn";
    button.textContent = label;
    button.addEventListener("click", () => {
      const nextTopics = checked ? new Set(manifest.map(entry => entry.id)) : new Set();
      const nextMcqs = checked ? new Set(mcqManifests.map(entry => entry.id)) : new Set();
      commitSelection(nextTopics, nextMcqs);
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

