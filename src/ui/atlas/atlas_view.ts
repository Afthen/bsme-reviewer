import {
  FLOW_MASTERY_CRITERION,
  buildMasteryTracking,
  computeLearnerFlowState
} from "@core/study/flow_state.js";
import type {
  FlowMasteryEntry,
  FlowMasteryTrend,
  FlowNextAction,
  FlowReviewItemInput,
  FlowTopicMasteryInput
} from "@core/study/flow_state.js";
import type { LearnerFlowState } from "@core/study/flow_state.js";
import { isStudyActivityType } from "@core/study/study_types.js";

export interface AtlasTopicInput {
  readonly id: string;
  readonly title?: string;
  readonly subject?: string | null;
  readonly category?: string | null;
  readonly categoryPath?: readonly string[];
  readonly mastery?: number;
  readonly previousMastery?: number;
  readonly hasEvidence?: boolean;
  readonly attempts?: number;
}

export interface AtlasBuildOptions {
  readonly topics?: readonly AtlasTopicInput[];
  readonly topicMastery?: readonly AtlasTopicInput[];
  readonly curriculum?: readonly AtlasTopicInput[];
  readonly curriculumTopics?: readonly AtlasTopicInput[];
  readonly mastery?: readonly AtlasTopicInput[];
  readonly flowState?: LearnerFlowState | null;
  readonly currentTarget?: string | null;
  readonly currentTopic?: string | null;
  readonly currentTopicId?: string | null;
  readonly nextAction?: FlowNextAction | null;
  readonly selectedActivityTypes?: readonly string[];
  readonly reviewItems?: readonly FlowReviewItemInput[];
}

export interface AtlasTopicEntry {
  readonly id: string;
  readonly title: string;
  readonly name: string;
  readonly subject: string;
  readonly category: string | null;
  readonly categoryPath: readonly string[];
  readonly mastery: number;
  readonly state: string;
  readonly status: string;
  readonly label: string;
  readonly hasEvidence: boolean;
  readonly attempts: number;
  readonly trend: FlowMasteryTrend;
  readonly isCurrent: boolean;
}

export interface AtlasGroup {
  readonly key: string;
  readonly label: string;
  readonly title: string;
  readonly name: string;
  readonly topics: readonly AtlasTopicEntry[];
  readonly items: readonly AtlasTopicEntry[];
  readonly entries: readonly AtlasTopicEntry[];
}

export interface AtlasViewModel {
  readonly currentTarget: string;
  readonly currentStudyTarget: string;
  readonly currentTopic: string | null;
  readonly currentTopicTitle: string | null;
  readonly currentTopicId: string | null;
  readonly groups: readonly AtlasGroup[];
  readonly areas: readonly AtlasGroup[];
  readonly families: readonly AtlasGroup[];
  readonly outline: readonly AtlasGroup[];
  readonly topics: readonly AtlasTopicEntry[];
  readonly entries: readonly AtlasTopicEntry[];
  readonly nextAction: FlowNextAction;
  readonly summary: string;
  readonly textSummary: string;
  readonly isEmpty: boolean;
  readonly meaningLine: string;
  readonly assessedCount: number;
  readonly masteredCount: number;
}

function normalizeTopics(input: unknown): {
  topics: readonly AtlasTopicInput[];
  flowState: LearnerFlowState | null;
  currentTarget: string | null;
  currentTopic: string | null;
  currentTopicId: string | null;
  nextAction: FlowNextAction | null;
  selectedActivityTypes: readonly string[];
  reviewItems: readonly FlowReviewItemInput[];
} {
  if (Array.isArray(input)) {
    return {
      topics: input as readonly AtlasTopicInput[],
      flowState: null,
      currentTarget: null,
      currentTopic: null,
      currentTopicId: null,
      nextAction: null,
      selectedActivityTypes: ["problem"],
      reviewItems: []
    };
  }
  const options = (input ?? {}) as AtlasBuildOptions;
  const topics = options.topics ?? options.topicMastery ?? options.curriculum ?? options.curriculumTopics ?? options.mastery ?? [];
  return {
    topics,
    flowState: options.flowState ?? null,
    currentTarget: options.currentTarget ?? null,
    currentTopic: options.currentTopic ?? null,
    currentTopicId: options.currentTopicId ?? null,
    nextAction: options.nextAction ?? null,
    selectedActivityTypes: options.selectedActivityTypes && options.selectedActivityTypes.length > 0
      ? [...options.selectedActivityTypes]
      : ["problem"],
    reviewItems: (options.reviewItems ?? []) as readonly FlowReviewItemInput[]
  };
}

function groupKey(topic: AtlasTopicInput): string {
  if (typeof topic.subject === "string" && topic.subject.trim()) return topic.subject.trim();
  if (Array.isArray(topic.categoryPath) && topic.categoryPath.length > 0 && typeof topic.categoryPath[0] === "string" && topic.categoryPath[0].trim()) {
    return topic.categoryPath[0].trim();
  }
  if (typeof topic.category === "string" && topic.category.trim()) return topic.category.trim();
  return "Topics";
}

function makeNextAction(
  provided: FlowNextAction | null,
  flowState: LearnerFlowState | null,
  topics: readonly AtlasTopicInput[],
  selectedActivityTypes: readonly string[]
): FlowNextAction {
  if (provided) return provided;
  if (flowState?.nextAction) return flowState.nextAction;
  if (topics.length > 0) {
    return {
      kind: "start-short-session",
      label: "Start a short study session",
      detail: "Use a foundation challenge; short session: 10 questions with one clear next action at a time. Target about 80% success (plain default).",
      target: "start"
    };
  }
  return {
    kind: "choose-activities",
    label: "Choose activities",
    detail: "Choose one or more activities for your next session.",
    target: "activity-selector"
  };
}

export function buildAtlasViewModel(
  input: readonly AtlasTopicInput[] | AtlasBuildOptions | null | undefined = []
): AtlasViewModel {
  const { topics, flowState, currentTarget, currentTopic, currentTopicId, nextAction, selectedActivityTypes, reviewItems } = normalizeTopics(input);

  const tracking = buildMasteryTracking(topics.map(topic => ({
    id: topic.id,
    title: typeof topic.title === "string" && topic.title ? topic.title : topic.id,
    mastery: typeof topic.mastery === "number" && Number.isFinite(topic.mastery) ? topic.mastery : 0,
    ...(topic.previousMastery !== undefined ? { previousMastery: topic.previousMastery } : {}),
    ...(topic.hasEvidence !== undefined ? { hasEvidence: topic.hasEvidence } : {}),
    ...(topic.attempts !== undefined ? { attempts: topic.attempts } : {})
  })));

  const entryById = new Map(tracking.entries.map(entry => [entry.id, entry]));

  const currentTopicTitle = currentTopic
    ?? (currentTopicId ? (topics.find(topic => topic.id === currentTopicId)?.title ?? currentTopicId) : null)
    ?? (topics.length > 0 ? topics[0]?.title ?? topics[0]?.id ?? null : null);

  const resolvedCurrentTarget = currentTarget
    ?? flowState?.nextAction.label
    ?? (currentTopicTitle ? `Study ${currentTopicTitle}` : "No study target selected");

  const resolvedCurrentTopicId = currentTopicId
    ?? (currentTopic ? (topics.find(topic => topic.title === currentTopic)?.id ?? null) : null)
    ?? (topics.length > 0 ? topics[0]?.id ?? null : null);

  const flatTopics: AtlasTopicEntry[] = topics.map(topic => {
    const entry = entryById.get(topic.id);
    const title = typeof topic.title === "string" && topic.title ? topic.title : topic.id;
    const subject = groupKey(topic);
    const mastery = typeof topic.mastery === "number" && Number.isFinite(topic.mastery)
      ? Math.max(0, Math.min(1, topic.mastery))
      : (entry?.mastery ?? 0);
    const state = entry?.label ?? (topic.hasEvidence ? "Building" : "Not assessed");
    const hasEvidence = topic.hasEvidence ?? entry?.hasEvidence ?? false;
    const attempts = typeof topic.attempts === "number" && Number.isFinite(topic.attempts)
      ? Math.max(0, Math.trunc(topic.attempts))
      : 0;
    return {
      id: topic.id,
      title,
      name: title,
      subject,
      category: typeof topic.category === "string" ? topic.category : null,
      categoryPath: Array.isArray(topic.categoryPath) ? topic.categoryPath : [],
      mastery,
      state,
      status: state,
      label: state,
      hasEvidence,
      attempts,
      trend: entry?.trend ?? "unknown",
      isCurrent: topic.id === resolvedCurrentTopicId
    };
  });

  const groupsMap = new Map<string, AtlasTopicEntry[]>();
  for (const topic of flatTopics) {
    const list = groupsMap.get(topic.subject) ?? [];
    list.push(topic);
    groupsMap.set(topic.subject, list);
  }
  const groups: AtlasGroup[] = [...groupsMap.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([key, groupTopics]) => {
      const sorted = [...groupTopics].sort((left, right) => left.title.localeCompare(right.title));
      return {
        key,
        label: key,
        title: key,
        name: key,
        topics: sorted,
        items: sorted,
        entries: sorted
      };
    });

  const assessedCount = tracking.assessedCount;
  const masteredCount = tracking.masteredCount;
  const isEmpty = flatTopics.length === 0;

  const summaryParts = groups.map(group =>
    `${group.label}: ${group.topics.map(topic => `${topic.title} (${topic.state})`).join(", ")}`
  );
  const summary = isEmpty
    ? "No topics in the Atlas yet."
    : `${flatTopics.length} topic${flatTopics.length === 1 ? "" : "s"} across ${groups.length} area${groups.length === 1 ? "" : "s"}. Current target: ${resolvedCurrentTarget}. ${summaryParts.join(" ")}`.trim();

  const resolvedNextAction = makeNextAction(nextAction, flowState, topics, selectedActivityTypes);

  return {
    currentTarget: resolvedCurrentTarget,
    currentStudyTarget: resolvedCurrentTarget,
    currentTopic: currentTopicTitle,
    currentTopicTitle: currentTopicTitle,
    currentTopicId: resolvedCurrentTopicId,
    groups,
    areas: groups,
    families: groups,
    outline: groups,
    topics: flatTopics,
    entries: flatTopics,
    nextAction: resolvedNextAction,
    summary,
    textSummary: summary,
    isEmpty,
    meaningLine: "Atlas groups curriculum topics by area; each state comes from saved mastery data.",
    assessedCount,
    masteredCount
  };
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export interface AtlasViewOptions {
  readonly topics?: readonly AtlasTopicInput[];
  readonly topicMastery?: readonly AtlasTopicInput[];
  readonly curriculum?: readonly AtlasTopicInput[];
  readonly curriculumTopics?: readonly AtlasTopicInput[];
  readonly mastery?: readonly AtlasTopicInput[];
  readonly flowState?: LearnerFlowState | null;
  readonly currentTarget?: string | null;
  readonly currentTopic?: string | null;
  readonly currentTopicId?: string | null;
  readonly nextAction?: FlowNextAction | null;
  readonly selectedActivityTypes?: readonly string[];
  readonly reviewItems?: readonly FlowReviewItemInput[];
  readonly viewModel?: AtlasViewModel;
  readonly onNextAction?: () => void;
  readonly onBack?: () => void;
  readonly onEmptyAction?: () => void;
  readonly emptyActionLabel?: string;
  readonly nextActionLabel?: string;
}

export function renderAtlasView(
  root: HTMLElement | null,
  {
    topics,
    topicMastery,
    curriculum,
    curriculumTopics,
    mastery,
    flowState,
    currentTarget,
    currentTopic,
    currentTopicId,
    nextAction,
    selectedActivityTypes,
    reviewItems,
    viewModel,
    onNextAction = () => {},
    onBack = () => {},
    onEmptyAction,
    emptyActionLabel = "Back to study activities",
    nextActionLabel
  }: AtlasViewOptions = {}
): AtlasViewModel {
  if (!root) throw new TypeError("An Atlas root element is required.");
  const model = viewModel ?? buildAtlasViewModel({
    topics: (topics ?? topicMastery ?? curriculum ?? curriculumTopics ?? mastery ?? []) as readonly AtlasTopicInput[],
    ...(flowState !== undefined ? { flowState } : {}),
    ...(currentTarget !== undefined ? { currentTarget } : {}),
    ...(currentTopic !== undefined ? { currentTopic } : {}),
    ...(currentTopicId !== undefined ? { currentTopicId } : {}),
    ...(nextAction !== undefined ? { nextAction } : {}),
    ...(selectedActivityTypes !== undefined ? { selectedActivityTypes } : {}),
    ...(reviewItems !== undefined ? { reviewItems } : {})
  });

  root.replaceChildren();
  root.classList.remove("study-launcher", "study-summary", "study-activity-error", "review-later", "mastery-view", "mastery", "mastery-screen");
  root.classList.add("atlas-view", "atlas", "atlas-screen");

  const liveRegion = element("div", "atlas-live-region");
  liveRegion.setAttribute("aria-live", "polite");
  liveRegion.setAttribute("aria-atomic", "true");
  liveRegion.textContent = model.summary;

  const header = element("header", "primer-page-header");
  const breadcrumbs = element("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = element("ol");
  const homeCrumb = element("li");
  const homeLink = element("a", "", "Study");
  homeLink.href = "#view-study";
  homeCrumb.appendChild(homeLink);
  const currentCrumb = element("li", "", "Atlas");
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(
    element("h1", "atlas-title", "Atlas"),
    element("p", "atlas-description", "Navigation and orientation across curriculum topics.")
  );
  header.append(breadcrumbs, heading);
  root.append(header, liveRegion);

  const summary = element("p", "atlas-summary", model.textSummary);
  summary.id = "atlas-summary";
  root.appendChild(summary);

  const currentSection = element("section", "atlas-current-section");
  currentSection.setAttribute("aria-label", "Current location");
  currentSection.append(
    element("h2", "atlas-section-title", "Where you are now"),
    element("p", "atlas-current-target", `Current study target: ${model.currentTarget}`),
    element("p", "atlas-current-topic", `Current topic: ${model.currentTopic ?? "None selected"}`)
  );
  root.appendChild(currentSection);

  const outlineSection = element("section", "atlas-outline-section");
  outlineSection.setAttribute("aria-label", "Topic outline");
  outlineSection.append(element("h2", "atlas-section-title", "Topics by area"));
  const groupList = element("div", "atlas-groups");
  if (model.isEmpty) {
    groupList.append(element("p", "atlas-empty", "No topics to show yet."));
  } else {
    for (const group of model.groups) {
      const groupBlock = element("section", "atlas-group");
      groupBlock.setAttribute("aria-label", group.label);
      groupBlock.append(element("h3", "atlas-group-title", group.label));
      const topicList = element("ul", "atlas-topics");
      topicList.setAttribute("aria-label", `${group.label} topics`);
      for (const topic of group.topics) {
        const item = element("li", "atlas-topic", `${topic.title}: ${topic.state}`);
        if (topic.isCurrent) item.classList.add("atlas-topic-current");
        topicList.appendChild(item);
      }
      groupBlock.appendChild(topicList);
      groupList.appendChild(groupBlock);
    }
  }
  outlineSection.appendChild(groupList);
  root.appendChild(outlineSection);

  const nextSection = element("section", "atlas-next-action-section");
  nextSection.setAttribute("aria-label", "Next action");
  nextSection.append(element("h2", "atlas-section-title", "Next action"));
  const nextButton = element("button", "btn btn-primary atlas-next-action", nextActionLabel ?? model.nextAction.label);
  nextButton.type = "button";
  nextButton.id = "atlas-next-action";
  nextButton.setAttribute("aria-label", nextActionLabel ?? model.nextAction.label);
  nextButton.setAttribute("aria-describedby", "atlas-next-action-detail");
  nextButton.addEventListener("click", onNextAction);
  const nextDetail = element("p", "atlas-next-action-detail", model.nextAction.detail);
  nextDetail.id = "atlas-next-action-detail";
  nextSection.append(nextButton, nextDetail);
  root.appendChild(nextSection);

  const back = element("button", "btn atlas-back", emptyActionLabel);
  back.type = "button";
  back.id = "atlas-back";
  back.setAttribute("aria-label", emptyActionLabel);
  back.addEventListener("click", () => {
    if (onEmptyAction) onEmptyAction();
    else onBack();
  });
  root.appendChild(back);

  return model;
}
