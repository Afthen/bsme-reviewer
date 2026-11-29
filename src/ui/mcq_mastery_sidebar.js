/**
 * Mastery presentation for independent multiple-choice question banks.
 * It knows MCQ set rows, not engineering topics or formula dependency graphs.
 */
import { getOklabMasteryColor } from "./mastery_colors.js";

let currentItems = [];
let allItems = [];
let getMastery = () => 0;
let scope = "current";
let labels = { current: "Current Set", all: "All Selected" };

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

export function renderMcqMasteryBars(container, items = [], masteryFor = () => 0) {
  if (!container) return;
  container.innerHTML = "";
  const unique = new Map();
  for (const item of items) {
    const key = item?.masteryId || item?.id;
    if (key && !unique.has(key)) unique.set(key, item);
  }
  const sorted = [...unique.values()].sort((a, b) =>
    normalizeMastery(masteryFor(a)).score - normalizeMastery(masteryFor(b)).score
  );

  for (const item of sorted) {
    const mastery = normalizeMastery(masteryFor(item));
    const pct = Math.round(mastery.score * 100);
    const row = document.createElement("div");
    row.className = "weight-row";

    const labelBar = document.createElement("div");
    labelBar.className = "weight-label-bar";
    const name = document.createElement("span");
    name.style.overflow = "hidden";
    name.style.textOverflow = "ellipsis";
    name.style.whiteSpace = "nowrap";
    const label = item.name || item.title || item.id;
    name.title = mastery.hasEvidence
      ? `${label} — ${pct}% estimated mastery, ${mastery.attempts ?? "some"} observations`
      : `${label} — not yet assessed`;
    name.textContent = label;

    const percentage = document.createElement("span");
    percentage.style.fontFamily = "monospace";
    percentage.textContent = mastery.hasEvidence ? `${pct}%` : "—";
    labelBar.append(name, percentage);

    const bar = document.createElement("div");
    bar.style.height = "4px";
    bar.style.background = "var(--border-subtle)";
    bar.style.borderRadius = "2px";
    bar.style.overflow = "hidden";
    const fill = document.createElement("div");
    fill.style.height = "100%";
    fill.style.width = mastery.hasEvidence ? `${pct}%` : "0%";
    fill.style.background = mastery.hasEvidence
      ? getOklabMasteryColor(mastery.score)
      : "var(--border-subtle)";
    fill.style.transition = "width 0.3s ease, background 0.3s ease";
    bar.appendChild(fill);
    row.append(labelBar, bar);
    container.appendChild(row);
  }
}

function render() {
  const host = document.getElementById("weight-bars-el");
  if (!host) return;
  let toggle = document.getElementById("sidebar-scope-toggle-bar");
  if (!toggle) {
    toggle = document.createElement("div");
    toggle.id = "sidebar-scope-toggle-bar";
    toggle.style.display = "flex";
    toggle.style.gap = "0.35rem";
    toggle.style.marginBottom = "0.75rem";
    host.parentElement?.prepend(toggle);
  }
  toggle.innerHTML = "";
  for (const [key, label] of [["current", labels.current], ["all", labels.all]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = label;
    button.style.flex = "1";
    button.style.fontSize = "0.72rem";
    button.style.background = scope === key ? "var(--border)" : "transparent";
    button.style.color = scope === key ? "#fff" : "var(--text-muted)";
    button.addEventListener("click", () => {
      scope = key;
      render();
    });
    toggle.appendChild(button);
  }
  renderMcqMasteryBars(host, scope === "all" ? allItems : currentItems, getMastery);
}

export function updateMcqMasterySidebar(current = [], all = [], masteryFor = null, options = {}) {
  currentItems = [...current];
  allItems = [...all];
  if (typeof masteryFor === "function") getMastery = masteryFor;
  if (options.currentLabel) labels.current = options.currentLabel;
  if (options.allLabel) labels.all = options.allLabel;
  render();
}
