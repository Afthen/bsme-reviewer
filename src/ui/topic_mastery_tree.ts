import { getOklabMasteryColor } from "./mastery_colors.js";
import { createOcticon } from "./octicons.js";
import { buildTopicMasteryTree, summarizeTopicMasteryTree, sortTopicMasteryTree, masteryPresentationForNode, recursiveDisplayScore } from "./topic_mastery_tree_model.js";
import type { TopicMasteryManifestEntry, TopicMasteryMcqManifestEntry, TopicMasteryNode, TopicMasteryTopic, McqMasteryIndex } from "./topic_mastery_tree_model.js";
import type { MaterialEquation, MaterialTopic } from "../mastery/material.js";
import type { MasteryObservationInput, MasterySummary } from "../mastery/types.js";
export { buildTopicMasteryTree, summarizeTopicMasteryTree, sortTopicMasteryTree };

interface ExpansionState { expanded: Set<string>; collapsed: Set<string>; }
interface TopicMasteryContainer extends HTMLElement {
  __topicMasteryOptions?: TopicMasteryTreeOptions;
  __topicMasteryExpansion?: ExpansionState;
  __topicMasteryRestoreFocus?: boolean;
  __topicMasteryFocusNodeId?: string | undefined;
}
interface TopicTreeItemElement extends HTMLElement {
  __topicMasteryDisclosure?: HTMLButtonElement | null;
  __topicMasteryCheckbox?: HTMLInputElement | null;
  __topicMasteryChildren?: HTMLDivElement | null;
}
export interface TopicMasteryTreeSelection { readonly topicIds: string[]; readonly mcqIds: string[]; }
export interface TopicMasteryTreeOptions {
  readonly manifest?: readonly TopicMasteryManifestEntry[];
  readonly topics?: readonly (MaterialTopic & Partial<TopicMasteryTopic>)[];
  readonly selectedTopicIds?: readonly string[];
  readonly mcqManifests?: readonly TopicMasteryMcqManifestEntry[];
  readonly selectedMcqIds?: readonly string[];
  readonly mcqMasteryById?: McqMasteryIndex;
  readonly getMastery?: (relation: MaterialEquation, topic: MaterialTopic | string | null) => MasteryObservationInput;
  readonly onSelectionChange?: ((selection: TopicMasteryTreeSelection) => void) | null;
  readonly onDeleteMcqSet?: ((id: string | undefined) => void) | null;
  readonly initialExpandedNodeIds?: readonly string[];
}

function nodeIsExpanded(node: TopicMasteryNode, state: ExpansionState): boolean {
  return state.expanded.has(node.id) && !state.collapsed.has(node.id);
}
function setNodeExpanded(node: TopicMasteryNode, expanded: boolean, state: ExpansionState): void {
  if (expanded) { state.collapsed.delete(node.id); state.expanded.add(node.id); }
  else { state.expanded.delete(node.id); state.collapsed.add(node.id); }
}
function isTopicTreeItemElement(value: unknown): value is TopicTreeItemElement {
  return typeof value === "object" && value !== null && "classList" in value && "dataset" in value && "parentElement" in value && "getAttribute" in value;
}

/** Render the unified hierarchy with separately typed topic and MCQ selections. */
export function renderTopicMasteryTree(container: HTMLElement | null, options: TopicMasteryTreeOptions = {}): void {
  if (!container) return;
  const host = container as TopicMasteryContainer;
  host.__topicMasteryOptions = options;
  const expansionState = host.__topicMasteryExpansion || {
    expanded: new Set(options.initialExpandedNodeIds || []),
    collapsed: new Set<string>()
  };
  host.__topicMasteryExpansion = expansionState;
  const {
    manifest = [], topics = [], selectedTopicIds = [], mcqManifests = [], selectedMcqIds = [],
    mcqMasteryById = new Map(), getMastery = () => 0, onSelectionChange = null, onDeleteMcqSet = null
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
  const evidenceHelp = document.createElement("details");
  evidenceHelp.className = "topic-mastery-help";
  const evidenceHelpSummary = document.createElement("summary");
  evidenceHelpSummary.textContent = "How to read this tree";
  const evidenceHelpContent = document.createElement("div");
  evidenceHelpContent.className = "topic-mastery-help-content";
  for (const explanation of [
    "Mastery estimate: based on retained assessment evidence; it is not a validated measure of independent performance, delayed retention, or transfer.",
    "Encountered: on MCQ banks, this counts questions with recorded activity history (presentation and/or answer attempt); it does not establish correctness, independent performance, retention, or transfer.",
    "Not assessed: no qualifying evidence is available for this scope; it is not a zero or a deficit."
  ]) {
    const item = document.createElement("p");
    item.textContent = explanation;
    evidenceHelpContent.appendChild(item);
  }
  evidenceHelp.appendChild(evidenceHelpSummary);
  evidenceHelp.appendChild(evidenceHelpContent);
  container.appendChild(evidenceHelp);
  container.appendChild(treeRoot);

  function commitSelection(nextTopics: ReadonlySet<string>, nextMcqs: ReadonlySet<string>): void {
    const topicIds = manifest.map(entry => entry.id).filter(id => nextTopics.has(id));
    const mcqIds = mcqManifests.map(entry => entry.id).filter(id => nextMcqs.has(id));
    host.__topicMasteryRestoreFocus = true;
    onSelectionChange?.({ topicIds, mcqIds });
  }

  function renderNode(node: TopicMasteryNode, depth = 0): TopicTreeItemElement {
    const summary: MasterySummary | undefined = summaries.get(node.id);
    if (!summary) throw new Error("Missing mastery summary for topic tree node: " + node.id);
    const isBranch = node.children.length > 0;
    const isExpanded = isBranch && nodeIsExpanded(node, expansionState);
    const wrapper = document.createElement("div") as TopicTreeItemElement;
    wrapper.__topicMasteryDisclosure = null;
    wrapper.__topicMasteryCheckbox = null;
    wrapper.__topicMasteryChildren = null;
    const typeClass = node.type === "mcq-set" ? "topic-mastery-topic topic-mastery-mcq-set" : "topic-mastery-" + node.type;
    wrapper.className = "topic-mastery-node " + typeClass;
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
    row.style.paddingLeft = (depth * 0.62) + "rem";
    if (isBranch) {
      const disclosure = document.createElement("button");
      disclosure.type = "button";
      disclosure.className = "topic-mastery-disclosure";
      disclosure.tabIndex = -1;
      disclosure.setAttribute("aria-hidden", "true");
      disclosure.appendChild(createOcticon(isExpanded ? "chevron-down" : "chevron-right"));
      disclosure.setAttribute("aria-label", (isExpanded ? "Collapse" : "Expand") + " " + node.label);
      disclosure.setAttribute("aria-expanded", String(isExpanded));
      wrapper.__topicMasteryDisclosure = disclosure;
      disclosure.addEventListener("click", (event: MouseEvent) => {
        event.stopPropagation();
        host.__topicMasteryFocusNodeId = node.id;
        host.__topicMasteryRestoreFocus = true;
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
      wrapper.__topicMasteryCheckbox = checkbox;
      checkbox.setAttribute("aria-label", "Include " + node.label + " in review set");
      checkbox.setAttribute("aria-hidden", "true");
      checkbox.tabIndex = -1;
      const descendantTopicIds = node.topicIds || [];
      const descendantMcqIds = node.mcqIds || [];
      const descendantCount = descendantTopicIds.length + descendantMcqIds.length;
      const chosen = descendantTopicIds.filter(id => selectedTopics.has(id)).length + descendantMcqIds.filter(id => selectedMcqs.has(id)).length;
      checkbox.checked = descendantCount > 0 && chosen === descendantCount;
      checkbox.indeterminate = chosen > 0 && chosen < descendantCount;
      wrapper.setAttribute("aria-checked", checkbox.indeterminate ? "mixed" : String(checkbox.checked));
      checkbox.addEventListener("click", (event: MouseEvent) => event.stopPropagation());
      checkbox.addEventListener("change", () => {
        host.__topicMasteryFocusNodeId = node.id;
        host.__topicMasteryRestoreFocus = true;
        const nextTopics = new Set(selectedTopics);
        const nextMcqs = new Set(selectedMcqs);
        for (const id of descendantTopicIds) { if (checkbox.checked) nextTopics.add(id); else nextTopics.delete(id); }
        for (const id of descendantMcqIds) { if (checkbox.checked) nextMcqs.add(id); else nextMcqs.delete(id); }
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
    const { score, observed, total, hasEvidence, attempted, decayed, unassessed, encountered } = mastery;
    const isMcqBank = node.type === "mcq-set";
    const isMcqPresentation = isMcqBank || ((node.topicIds?.length || 0) === 0 && (node.mcqIds?.length || 0) > 0);
    const coverageDetail = [decayed > 0 ? decayed + " decayed" : null, unassessed > 0 ? unassessed + " not assessed" : null].filter(Boolean).join(" · ");
    const completeEvidenceCoverage = total > 0 && observed === total && decayed === 0 && unassessed === 0;
    percentage.textContent = node.type === "formula"
      ? (hasEvidence ? "Mastery estimate " + Math.round(score * 100) + "%" : attempted > 0 ? "Evidence decayed" : "Not assessed")
      : total > 0
        ? (isMcqPresentation ? (encountered > 0 ? "Encountered: " + encountered + "/" + total : "Not assessed · Encountered: 0/" + total)
          : completeEvidenceCoverage ? "Mastery estimate " + Math.round(score * 100) + "% · " + observed + "/" + total
            : hasEvidence ? "Evidence retained: " + observed + "/" + total + (coverageDetail ? " · " + coverageDetail : "")
            : decayed > 0 ? "Evidence decayed · " + decayed + "/" + total + (unassessed > 0 ? " · " + unassessed + " not assessed" : "")
              : "Not assessed · 0/" + total)
        : (isMcqBank ? "No questions" : "—");
    percentage.title = node.type === "formula"
      ? (hasEvidence ? "Estimated selection mastery from retained assessment evidence; not a validated measure of independent competence, delayed retention, or transfer. Bayesian posterior remains a separate statistic."
        : attempted > 0 ? "Previously assessed, but discounted evidence has decayed below the retention threshold. Reassess to restore selection evidence."
          : "Never assessed")
      : (total > 0 ? (isMcqPresentation
        ? "Encountered count records questions with prior activity history (presentation and/or answer attempt); it does not establish correctness, independent performance, retention, or transfer. It is not an attempt-level assessment denominator, so no aggregate mastery estimate is shown."
        : completeEvidenceCoverage
          ? "Estimated selection mastery from retained assessment evidence across all " + total + " items. This is not a validated measure of independent competence, delayed retention, or transfer."
          : observed > 0 || decayed > 0
          ? "Retained evidence exists for " + observed + " of " + total + " items; " + decayed + " previously assessed items have decayed; " + unassessed + " items have never been assessed. No aggregate mastery estimate is shown because missing or decayed evidence is not a measure of poor performance. Assessment evidence does not validate independent competence, delayed retention, or transfer."
          : "Not assessed: 0 of " + total + " items have attempt history.")
        : (isMcqBank ? "This question bank contains no questions" : "No mastery items in this branch yet"));
    percentage.setAttribute("aria-label", percentage.textContent + ". " + percentage.title);
    row.appendChild(percentage);
    wrapper.appendChild(row);
    if (total > 0 && ((node.type === "formula" && hasEvidence) || (!isMcqPresentation && completeEvidenceCoverage))) {
      const bar = document.createElement("div");
      bar.className = "topic-mastery-bar";
      bar.style.marginLeft = ((depth + 1) * 0.62 + 1.35) + "rem";
      const fill = document.createElement("div");
      fill.className = "topic-mastery-bar-fill";
      fill.style.width = (score * 100) + "%";
      fill.style.background = hasEvidence ? getOklabMasteryColor(score) : "var(--border-subtle)";
      bar.appendChild(fill);
      wrapper.appendChild(bar);
    }
    if (node.type === "formula") {
      row.title = summary.hasEvidence
        ? node.label + " — " + Math.round(recursiveDisplayScore(summary) * 100) + "% selection mastery from retained evidence"
        : summary.hasAttempts ? node.label + " — previously assessed; evidence decayed below the retention threshold" : node.label + " — never assessed";
    } else if (node.type === "mcq-set" && node.bank?.isCustom && onDeleteMcqSet) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "topic-mastery-remove";
      remove.appendChild(createOcticon("trash"));
      const removeLabel = document.createElement("span");
      removeLabel.textContent = "Remove";
      remove.appendChild(removeLabel);
      remove.setAttribute("aria-label", "Remove imported question bank " + node.label);
      remove.addEventListener("click", (event: MouseEvent) => { event.stopPropagation(); onDeleteMcqSet(node.mcqId); });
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
  const visibleItems = (): TopicTreeItemElement[] => Array.from(treeRoot.querySelectorAll(".topic-mastery-node")).filter(isTopicTreeItemElement);
  const focusTreeItem = (item: TopicTreeItemElement | undefined): void => {
    if (!item) return;
    for (const candidate of Array.from(container.querySelectorAll(".topic-mastery-node")).filter(isTopicTreeItemElement)) candidate.tabIndex = -1;
    item.tabIndex = 0;
    host.__topicMasteryFocusNodeId = item.dataset.nodeId;
    item.focus?.();
  };
  const findTreeItem = (target: EventTarget | null): TopicTreeItemElement | null => {
    let current = isTopicTreeItemElement(target) ? target : null;
    while (current && current !== treeRoot && !current.classList.contains("topic-mastery-node")) {
      const parent = current.parentElement;
      current = isTopicTreeItemElement(parent) ? parent : null;
    }
    return current === treeRoot ? null : current;
  };
  treeRoot.addEventListener("focusin", (event: FocusEvent) => {
    const item = findTreeItem(event.target);
    if (item) host.__topicMasteryFocusNodeId = item.dataset.nodeId;
  });
  treeRoot.addEventListener("keydown", (event: KeyboardEvent) => {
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
        const expanded = Array.from(container.querySelectorAll(".topic-mastery-node"))
          .filter(isTopicTreeItemElement)
          .find(item => item.dataset.nodeId === id);
        const firstChild = expanded?.__topicMasteryChildren?.children?.[0];
        focusTreeItem(isTopicTreeItemElement(firstChild) ? firstChild : expanded);
      } else if (current.__topicMasteryChildren?.children?.[0]) {
        event.preventDefault();
        const child = current.__topicMasteryChildren.children[0];
        if (isTopicTreeItemElement(child)) focusTreeItem(child);
      }
    } else if (event.key === "ArrowLeft") {
      if (current.__topicMasteryDisclosure && current.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        const id = current.dataset.nodeId;
        current.__topicMasteryDisclosure.click();
        const collapsed = Array.from(container.querySelectorAll(".topic-mastery-node"))
          .filter(isTopicTreeItemElement)
          .find(item => item.dataset.nodeId === id);
        focusTreeItem(collapsed);
      } else {
        let parent = isTopicTreeItemElement(current.parentElement) ? current.parentElement : null;
        while (parent && !parent.classList.contains("topic-mastery-node")) {
          const nextParent = parent.parentElement;
          parent = isTopicTreeItemElement(nextParent) ? nextParent : null;
        }
        if (parent) { event.preventDefault(); focusTreeItem(parent); }
      }
    } else if (event.key === " " && current.__topicMasteryCheckbox) {
      event.preventDefault();
      current.__topicMasteryCheckbox.click();
    }
  });
  const preferredFocus = host.__topicMasteryFocusNodeId;
  const restoreTarget = preferredFocus ? visibleItems().find(item => item.dataset.nodeId === preferredFocus) : undefined;
  const initialTarget = restoreTarget || visibleItems()[0];
  if (initialTarget) {
    initialTarget.tabIndex = 0;
    if (host.__topicMasteryRestoreFocus) initialTarget.focus();
  }
  host.__topicMasteryRestoreFocus = false;

  const footer = document.createElement("div");
  footer.className = "topic-mastery-footer";
  const count = document.createElement("span");
  count.className = "topic-mastery-count";
  count.textContent = (selectedTopics.size + selectedMcqs.size) + " items selected";
  footer.appendChild(count);
  const actions = document.createElement("div");
  actions.className = "topic-mastery-actions";
  const actionItems: readonly (readonly [string, boolean])[] = [["Select all", true], ["Clear", false]];
  for (const [labelText, checked] of actionItems) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-mini-btn";
    button.textContent = labelText;
    button.addEventListener("click", () => {
      const nextTopics = checked ? new Set(manifest.map(entry => entry.id)) : new Set<string>();
      const nextMcqs = checked ? new Set(mcqManifests.map(entry => entry.id)) : new Set<string>();
      commitSelection(nextTopics, nextMcqs);
    });
    actions.appendChild(button);
  }
  footer.appendChild(actions);
  container.appendChild(footer);
}

export function initTopicMasteryTree(options: TopicMasteryTreeOptions = {}): void {
  const container = document.getElementById("weight-bars-el");
  if (!container) return;
  renderTopicMasteryTree(container, options);
}
export function updateTopicMasteryTree(options: Partial<TopicMasteryTreeOptions> = {}): void {
  const container = document.getElementById("weight-bars-el");
  if (!container) return;
  const current = (container as TopicMasteryContainer).__topicMasteryOptions || {};
  renderTopicMasteryTree(container, { ...current, ...options });
}
