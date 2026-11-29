/**
 * src/ui/sidebar_view.js
 * Sidebar drawer controller with:
 * - Sorting from least to greatest mastery (weakest on top)
 * - Continuous Oklab color gradient interpolation (red -> amber -> green)
 * - View scope toggle: "Current Problem" vs "All Selected Topics"
 */

import { FADING_THRESHOLD } from "../mastery/index.js";

export const MASTERY_CHANGED_EVENT = "bsme:mastery-changed";

let activeCurrentRelations = [];
let activeAllRelations = [];
let activeGetMastery = () => 0;
let sidebarScope = "current"; // "current" | "all"
let sidebarViewMode = "hierarchy"; // "hierarchy" | "flat"
let scopeLabels = { current: "Current Problem", all: "All Selected" };
let isInitialized = false;

// Nodes are expanded by default. Store only collapsed nodes so their state
// survives mastery refreshes and sidebar re-renders.
const collapsedMasteryNodes = new Set();

/**
 * Computes a perceptually smooth continuous color in Oklab space:
 *   m = 0.0:  oklab(0.63 0.22 0.12)  - vibrant danger red
 *   m = 0.5:  oklab(0.75 0.06 0.16)  - warm amber
 *   m = 1.0:  oklab(0.72 -0.17 0.14) - vivid emerald green
 */
export function getOklabMasteryColor(mastery = 0) {
  const m = Math.max(0, Math.min(1, mastery));

  const cLow = [0.63, 0.22, 0.12];
  const cMid = [0.75, 0.06, 0.16];
  const cHigh = [0.72, -0.17, 0.14];

  let L, a, b;
  if (m < 0.5) {
    const t = m / 0.5;
    L = cLow[0] + t * (cMid[0] - cLow[0]);
    a = cLow[1] + t * (cMid[1] - cLow[1]);
    b = cLow[2] + t * (cMid[2] - cLow[2]);
  } else {
    const t = (m - 0.5) / 0.5;
    L = cMid[0] + t * (cHigh[0] - cMid[0]);
    a = cMid[1] + t * (cHigh[1] - cMid[1]);
    b = cMid[2] + t * (cHigh[2] - cMid[2]);
  }

  return `oklab(${L.toFixed(3)} ${a.toFixed(3)} ${b.toFixed(3)})`;
}

function normalizeMastery(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { score: Math.max(0, Math.min(1, value)), hasEvidence: true, attempts: null };
  }
  if (value && typeof value === "object") {
    const score = Number.isFinite(value.score) ? value.score : 0;
    return {
      score: Math.max(0, Math.min(1, score)),
      hasEvidence: value.hasAttempts === true || value.hasEvidence === true,
      attempts: Number.isFinite(value.attempts) ? value.attempts : null,
      confidence: Number.isFinite(value.confidence) ? value.confidence : null
    };
  }
  return { score: 0, hasEvidence: false, attempts: null, confidence: null };
}

function summarizeObservedMastery(items, getMastery) {
  const observed = items.map(item => normalizeMastery(getMastery(item))).filter(m => m.hasEvidence);
  return {
    score: observed.length > 0
      ? observed.reduce((sum, item) => sum + item.score, 0) / observed.length
      : 0,
    hasEvidence: observed.length > 0,
    observed: observed.length,
    total: items.length
  };
}

function formatAggregateMastery(summary) {
  return summary.hasEvidence
    ? `${Math.round(summary.score * 100)}% · ${summary.observed}/${summary.total} assessed`
    : "—";
}

export function initSidebarView(currentRelations = [], getMastery = () => 0, allSelectedRelations = []) {
  activeCurrentRelations = currentRelations;
  activeAllRelations = allSelectedRelations && allSelectedRelations.length > 0 ? allSelectedRelations : currentRelations;
  activeGetMastery = getMastery;

  renderMasteryView();
  if (isInitialized) return;

  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  const btnHamburger = document.getElementById("btn-hamburger");
  const btnClose = document.getElementById("btn-close-sidebar");

  function toggle() {
    const isOpen = drawer.classList.contains("open");
    if (isOpen) {
      drawer.classList.remove("open");
      overlay.classList.remove("active");
    } else {
      drawer.classList.add("open");
      overlay.classList.add("active");
      renderMasteryView();
    }
  }

  function close() {
    drawer.classList.remove("open");
    overlay.classList.remove("active");
  }

  btnHamburger?.addEventListener("click", toggle);
  btnClose?.addEventListener("click", close);
  overlay?.addEventListener("click", close);

  isInitialized = true;
}

export function updateSidebarRelations(
  currentRelations = [],
  allSelectedRelations = [],
  getMastery = null,
  options = {}
) {
  activeCurrentRelations = currentRelations;
  activeAllRelations = allSelectedRelations && allSelectedRelations.length > 0 ? allSelectedRelations : currentRelations;
  if (getMastery) activeGetMastery = getMastery;
  if (options && typeof options === "object") {
    if (options.currentLabel) scopeLabels.current = options.currentLabel;
    if (options.allLabel) scopeLabels.all = options.allLabel;
  }
  renderMasteryView();
}

function renderMasteryView() {
  const el = document.getElementById("weight-bars-el");
  if (!el) return;

  const drawer = document.getElementById("sidebar-drawer");
  let toggleBar = document.getElementById("sidebar-scope-toggle-bar");

  // Inject scope toggle controls if absent
  if (!toggleBar && drawer) {
    toggleBar = document.createElement("div");
    toggleBar.id = "sidebar-scope-toggle-bar";
    toggleBar.style.display = "flex";
    toggleBar.style.gap = "0.35rem";
    toggleBar.style.marginBottom = "0.75rem";

    const btnCurrent = document.createElement("button");
    btnCurrent.id = "sidebar-btn-scope-current";
    btnCurrent.className = "btn";
    btnCurrent.style.flex = "1";
    btnCurrent.style.fontSize = "0.72rem";

    const btnAll = document.createElement("button");
    btnAll.id = "sidebar-btn-scope-all";
    btnAll.className = "btn";
    btnAll.style.flex = "1";
    btnAll.style.fontSize = "0.72rem";

    const btnMode = document.createElement("button");
    btnMode.id = "sidebar-btn-mode-toggle";
    btnMode.className = "btn";
    btnMode.style.flex = "0.7";
    btnMode.style.fontSize = "0.72rem";

    btnCurrent.addEventListener("click", () => {
      sidebarScope = "current";
      updateBtnStyles();
      renderMasteryView();
    });

    btnAll.addEventListener("click", () => {
      sidebarScope = "all";
      updateBtnStyles();
      renderMasteryView();
    });

    btnMode.addEventListener("click", () => {
      sidebarViewMode = sidebarViewMode === "hierarchy" ? "flat" : "hierarchy";
      updateBtnStyles();
      renderMasteryView();
    });

    [btnCurrent, btnAll, btnMode].forEach(b => toggleBar.appendChild(b));
    el.parentElement?.prepend(toggleBar);
  }

  function updateBtnStyles() {
    const btnCurrent = document.getElementById("sidebar-btn-scope-current");
    const btnAll = document.getElementById("sidebar-btn-scope-all");
    const btnMode = document.getElementById("sidebar-btn-mode-toggle");
    if (btnCurrent) {
      btnCurrent.textContent = scopeLabels.current;
      btnCurrent.style.background = sidebarScope === "current" ? "var(--border)" : "transparent";
      btnCurrent.style.color = sidebarScope === "current" ? "#fff" : "var(--text-muted)";
    }
    if (btnAll) {
      btnAll.textContent = scopeLabels.all;
      btnAll.style.background = sidebarScope === "all" ? "var(--border)" : "transparent";
      btnAll.style.color = sidebarScope === "all" ? "#fff" : "var(--text-muted)";
    }
    if (btnMode) {
      btnMode.textContent = sidebarViewMode === "hierarchy" ? "Hierarchy" : "Flat";
      btnMode.style.background = "var(--border-subtle)";
      btnMode.style.color = "#fff";
    }
  }

  updateBtnStyles();

  // Deduplicate relations for display
  const rawList = sidebarScope === "all" ? activeAllRelations : activeCurrentRelations;
  const uniqueMap = new Map();
  rawList.forEach(r => {
    const key = r && (r.masteryId || r.id);
    if (key && !uniqueMap.has(key)) {
      uniqueMap.set(key, r);
    }
  });

  // Always sort from least mastery to greatest mastery (weakest on top)
  const sorted = Array.from(uniqueMap.values()).sort((a, b) => {
    return normalizeMastery(activeGetMastery(a)).score - normalizeMastery(activeGetMastery(b)).score;
  });

  if (sidebarViewMode === "hierarchy") {
    renderHierarchicalMasteryBars(el, sorted, activeGetMastery);
  } else {
    renderMasteryBars(el, sorted, activeGetMastery);
  }
}

/**
 * Build and render a recursive taxonomy:
 *   Subject -> Category -> Topic -> Formula
 *
 * This is deliberately separate from the relation dependency graph. The
 * taxonomy is a tree for navigation; equation dependencies remain a graph.
 */
export function renderHierarchicalMasteryBars(container, relations = [], getMastery = () => 0) {
  if (!container) return;
  container.innerHTML = "";

  const makeNode = (id, label, type) => ({
    id,
    label,
    type,
    children: [],
    relation: null
  });

  const roots = new Map();

  function getOrCreate(parent, map, key, label, type, id) {
    if (!map.has(key)) {
      const node = makeNode(id, label, type);
      map.set(key, node);
      parent.children.push(node);
    }
    return map.get(key);
  }

  // Deduplicate formula leaves before building the hierarchy.
  const uniqueRelations = new Map();
  for (const rel of relations) {
    if (!rel || typeof rel !== "object") continue;
    const key = rel.masteryId || rel.id;
    if (key && !uniqueRelations.has(key)) uniqueRelations.set(key, rel);
  }

  const subjectMaps = new Map();

  for (const rel of uniqueRelations.values()) {
    const subject = rel.subject || "General Engineering";
    const category = rel.category || null;
    const topicId = rel.topicId || rel.topicTitle || rel.id;
    const topicTitle = rel.topicTitle || rel.topicId || "General";

    const subjectNode = getOrCreate(
      { children: [] },
      roots,
      subject,
      subject,
      "subject",
      `subject:${subject}`
    );

    if (!subjectMaps.has(subject)) {
      subjectMaps.set(subject, new Map());
    }

    const categoryMaps = subjectMaps.get(subject);
    let topicParent = subjectNode;
    let topicMaps;

    if (category) {
      const categoryNode = getOrCreate(
        subjectNode,
        categoryMaps,
        category,
        category,
        "category",
        `category:${subject}:${category}`
      );

      if (!categoryNode._topicMap) categoryNode._topicMap = new Map();
      topicParent = categoryNode;
      topicMaps = categoryNode._topicMap;
    } else {
      if (!subjectNode._topicMap) subjectNode._topicMap = new Map();
      topicMaps = subjectNode._topicMap;
    }

    const topicNode = getOrCreate(
      topicParent,
      topicMaps,
      topicId,
      topicTitle,
      "topic",
      `topic:${subject}:${category || ""}:${topicId}`
    );

    topicNode.children.push({
      id: `formula:${rel.masteryId || rel.id}`,
      label: rel.name || rel.id || "Unnamed formula",
      type: "formula",
      relation: rel,
      children: []
    });
  }

  function summarizeNode(node) {
    if (node.type === "formula") {
      const mastery = normalizeMastery(getMastery(node.relation));
      return {
        score: mastery.score,
        scoreSum: mastery.hasEvidence ? mastery.score : 0,
        hasEvidence: mastery.hasEvidence,
        observed: mastery.hasEvidence ? 1 : 0,
        total: 1
      };
    }

    const summaries = node.children.map(summarizeNode);
    const scoreSum = summaries.reduce(
      (sum, summary) => sum + summary.scoreSum,
      0
    );
    const observed = summaries.reduce(
      (sum, summary) => sum + summary.observed,
      0
    );
    const total = summaries.reduce(
      (sum, summary) => sum + summary.total,
      0
    );

    return {
      score: observed > 0 ? scoreSum / observed : 0,
      scoreSum,
      hasEvidence: observed > 0,
      observed,
      total
    };
  }

  function sortByMastery(nodes) {
    return nodes.sort((a, b) => {
      const sa = summarizeNode(a);
      const sb = summarizeNode(b);
      return sa.score - sb.score;
    });
  }

  function renderNode(node, depth = 0) {
    const summary = summarizeNode(node);
    const isLeaf = node.type === "formula";
    const isCollapsed = collapsedMasteryNodes.has(node.id);

    const wrapper = document.createElement("div");
    wrapper.className = `mastery-tree-node mastery-tree-${node.type}`;
    wrapper.style.marginBottom = depth === 0 ? "0.45rem" : "0.2rem";

    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.justifyContent = "space-between";
    row.style.gap = "0.35rem";
    row.style.paddingLeft = `${depth * 0.55}rem`;

    const label = document.createElement("span");
    label.style.display = "flex";
    label.style.alignItems = "center";
    label.style.gap = "0.25rem";
    label.style.minWidth = "0";
    label.style.flex = "1";
    label.style.overflow = "hidden";
    label.style.textOverflow = "ellipsis";
    label.style.whiteSpace = "nowrap";
    label.title = node.label;

    if (!isLeaf) {
      const disclosure = document.createElement("span");
      disclosure.textContent = isCollapsed ? "▸" : "▾";
      disclosure.style.width = "0.8rem";
      disclosure.style.flexShrink = "0";
      disclosure.style.textAlign = "center";
      disclosure.style.color = "var(--text-muted)";
      label.appendChild(disclosure);
    }

    const name = document.createElement("span");
    name.textContent = node.label;
    name.style.overflow = "hidden";
    name.style.textOverflow = "ellipsis";
    name.style.whiteSpace = "nowrap";
    name.style.minWidth = "0";

    if (node.type === "subject") {
      name.style.fontSize = "0.78rem";
      name.style.fontWeight = "700";
      name.style.color = "#fff";
    } else if (node.type === "category") {
      name.style.fontSize = "0.73rem";
      name.style.color = "var(--text)";
    } else if (node.type === "topic") {
      name.style.fontSize = "0.70rem";
      name.style.color = "var(--text-muted)";
    } else {
      name.style.fontSize = "0.68rem";
      name.style.color = "var(--text)";
    }

    label.appendChild(name);

    const percentage = document.createElement("span");
    percentage.style.fontFamily = "monospace";
    percentage.style.fontSize = node.type === "subject" ? "0.74rem" : "0.67rem";
    percentage.style.whiteSpace = "nowrap";
    percentage.style.flexShrink = "0";
    percentage.textContent = isLeaf
      ? (summary.hasEvidence ? `${Math.round(summary.score * 100)}%` : "—")
      : formatAggregateMastery(summary);

    row.appendChild(label);
    row.appendChild(percentage);

    if (!isLeaf) {
      row.style.cursor = "pointer";
      row.addEventListener("click", () => {
        if (collapsedMasteryNodes.has(node.id)) {
          collapsedMasteryNodes.delete(node.id);
        } else {
          collapsedMasteryNodes.add(node.id);
        }
        renderHierarchicalMasteryBars(container, relations, getMastery);
      });
    }

    wrapper.appendChild(row);

    if (!isLeaf && !isCollapsed) {
      const children = document.createElement("div");
      children.style.marginTop = "0.15rem";

      const sortedChildren = sortByMastery([...node.children]);
      for (const child of sortedChildren) {
        children.appendChild(renderNode(child, depth + 1));
      }

      wrapper.appendChild(children);
    }

    if (isLeaf) {
      const barBg = document.createElement("div");
      barBg.style.height = "2px";
      barBg.style.marginTop = "0.12rem";
      barBg.style.marginLeft = `${(depth + 1) * 0.55}rem`;
      barBg.style.background = "var(--border-subtle)";
      barBg.style.borderRadius = "1px";
      barBg.style.overflow = "hidden";

      const barFill = document.createElement("div");
      barFill.style.height = "100%";
      barFill.style.width = summary.hasEvidence
        ? `${Math.round(summary.score * 100)}%`
        : "0%";
      barFill.style.background = summary.hasEvidence
        ? getOklabMasteryColor(summary.score)
        : "var(--border-subtle)";

      barBg.appendChild(barFill);
      wrapper.appendChild(barBg);

      const rel = node.relation;
      const attempts = summary.hasEvidence
        ? normalizeMastery(getMastery(rel)).attempts
        : null;
      row.title = summary.hasEvidence
        ? `${rel.name} — ${Math.round(summary.score * 100)}% estimated mastery, ${attempts ?? "some"} observations`
        : `${rel.name} — not yet assessed`;
    } else if (summary.hasEvidence) {
      const barBg = document.createElement("div");
      barBg.style.height = node.type === "subject" ? "4px" : "3px";
      barBg.style.marginTop = "0.12rem";
      barBg.style.marginLeft = `${depth * 0.55}rem`;
      barBg.style.background = "var(--border-subtle)";
      barBg.style.borderRadius = "2px";
      barBg.style.overflow = "hidden";

      const barFill = document.createElement("div");
      barFill.style.height = "100%";
      barFill.style.width = `${Math.round(summary.score * 100)}%`;
      barFill.style.background = getOklabMasteryColor(summary.score);

      barBg.appendChild(barFill);
      wrapper.appendChild(barBg);
    }

    return wrapper;
  }

  for (const root of sortByMastery([...roots.values()])) {
    container.appendChild(renderNode(root));
  }
}

export function renderMasteryBars(containerOrRelations, maybeRelations, maybeGetMastery) {
  const relations = Array.isArray(containerOrRelations)
    ? containerOrRelations
    : (Array.isArray(maybeRelations) ? maybeRelations : []);

  const getMastery = typeof containerOrRelations === "function"
    ? containerOrRelations
    : (typeof maybeRelations === "function"
        ? maybeRelations
        : (typeof maybeGetMastery === "function" ? maybeGetMastery : () => 0));

  const el = (containerOrRelations && containerOrRelations.nodeType === 1)
    ? containerOrRelations
    : document.getElementById("weight-bars-el");

  if (!el) return;
  el.innerHTML = "";

  relations.forEach(eq => {
    const mastery = normalizeMastery(getMastery(eq));
    const pct = Math.round(mastery.score * 100);
    const color = mastery.hasEvidence ? getOklabMasteryColor(mastery.score) : "var(--border-subtle)";

    const row = document.createElement("div");
    row.className = "weight-row";

    const labelBar = document.createElement("div");
    labelBar.className = "weight-label-bar";

    const nameSpan = document.createElement("span");
    nameSpan.style.overflow = "hidden";
    nameSpan.style.textOverflow = "ellipsis";
    nameSpan.style.whiteSpace = "nowrap";
    nameSpan.title = mastery.hasEvidence
      ? `${eq.name} — ${pct}% estimated mastery, ${mastery.attempts ?? "some"} observations`
      : `${eq.name} — not yet assessed`;
    nameSpan.textContent = eq.name;

    const pctSpan = document.createElement("span");
    pctSpan.style.fontFamily = "monospace";
    pctSpan.textContent = mastery.hasEvidence ? `${pct}%` : "—";

    labelBar.appendChild(nameSpan);
    labelBar.appendChild(pctSpan);

    const barBg = document.createElement("div");
    barBg.style.height = "4px";
    barBg.style.background = "var(--border-subtle)";
    barBg.style.borderRadius = "2px";
    barBg.style.overflow = "hidden";

    const barFill = document.createElement("div");
    barFill.style.height = "100%";
    barFill.style.width = mastery.hasEvidence ? `${pct}%` : "0%";
    barFill.style.background = color;
    barFill.style.transition = "width 0.3s ease, background 0.3s ease";

    barBg.appendChild(barFill);
    row.appendChild(labelBar);
    row.appendChild(barBg);
    el.appendChild(row);
  });
}

export const renderSidebar = (relations, getMastery) => {
  renderMasteryBars(document.getElementById("weight-bars-el"), relations, getMastery);
};