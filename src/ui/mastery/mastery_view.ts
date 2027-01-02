import {
  FLOW_MASTERY_CRITERION,
  FLOW_REVIEW_LIMIT,
  buildMasteryTracking,
  computeLearnerFlowState
} from "@core/study/flow_state.js";
import type {
  FlowMasteryEntry,
  FlowNextAction,
  FlowReviewItemInput,
  FlowTopicMasteryInput
} from "@core/study/flow_state.js";
import { isStudyActivityType } from "@core/study/study_types.js";
import { MELE_TOPIC_SUBJECTS } from "@curriculum/mesl/mele_topic_subject_map.js";
import { computeMeleReadiness } from "@core/mastery/mele_readiness.js";

function percent(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

function meleSubjectLabel(id: string): string {
  switch (id) {
    case "prc-mathematics-economics-basic-sciences":
      return "Math, economics & basic sciences";
    case "prc-machine-design-materials-shop-practice":
      return "Machine design & shop practice";
    case "prc-power-plant-engineering":
      return "Power plant engineering";
    default:
      return id;
  }
}

export interface MasteryTopicInput extends FlowTopicMasteryInput {}

export interface MasteryWeakSpot {
  readonly id: string;
  readonly title: string;
  readonly mastery: number;
  readonly state: FlowMasteryEntry["state"];
  readonly label: string;
  readonly trend: FlowMasteryEntry["trend"];
  readonly reason: string;
}

export interface MasteryViewModel {
  readonly criterion: number;
  readonly meaningLine: string;
  readonly entries: readonly FlowMasteryEntry[];
  readonly averageMastery: number;
  readonly assessedCount: number;
  readonly masteredCount: number;
  readonly weakSpots: readonly MasteryWeakSpot[];
  readonly weakSpotCap: number;
  readonly nextAction: FlowNextAction;
  readonly summary: string;
  readonly isEmpty: boolean;
}

export interface BuildMasteryViewModelOptions {
  readonly topics?: readonly FlowTopicMasteryInput[];
  readonly topicMastery?: readonly FlowTopicMasteryInput[];
  readonly reviewItems?: readonly FlowReviewItemInput[];
  readonly selectedActivityTypes?: readonly string[];
}

function normalizeTopics(input: unknown): {
  topics: readonly FlowTopicMasteryInput[];
  reviewItems: readonly FlowReviewItemInput[];
  selectedActivityTypes: readonly string[];
} {
  if (Array.isArray(input)) {
    return { topics: input as readonly FlowTopicMasteryInput[], reviewItems: [], selectedActivityTypes: ["problem"] };
  }
  const options = (input ?? {}) as BuildMasteryViewModelOptions;
  return {
    topics: (options.topics ?? options.topicMastery ?? []) as readonly FlowTopicMasteryInput[],
    reviewItems: (options.reviewItems ?? []) as readonly FlowReviewItemInput[],
    selectedActivityTypes: options.selectedActivityTypes && options.selectedActivityTypes.length > 0
      ? [...options.selectedActivityTypes]
      : ["problem"]
  };
}

/** Build a typed mastery view model from real persisted mastery data. */
export function buildMasteryViewModel(
  input: readonly FlowTopicMasteryInput[] | BuildMasteryViewModelOptions | null | undefined = []
): MasteryViewModel {
  const { topics, reviewItems, selectedActivityTypes } = normalizeTopics(input);
  const tracking = buildMasteryTracking(topics);
  const flowState = computeLearnerFlowState({
    topicMastery: topics,
    reviewItems,
    selectedActivityTypes: selectedActivityTypes.filter(isStudyActivityType)
  });

  const weakEntries = tracking.entries
    .filter(entry => entry.state !== "not-assessed" && entry.mastery < FLOW_MASTERY_CRITERION)
    .slice()
    .sort((left, right) => left.mastery - right.mastery || left.id.localeCompare(right.id))
    .slice(0, FLOW_REVIEW_LIMIT);

  const weakSpots: MasteryWeakSpot[] = weakEntries.map(entry => {
    const trendNote = entry.trend === "declining"
      ? " Trend is declining."
      : entry.trend === "improving"
        ? " Trend is improving."
        : entry.trend === "stable"
          ? " Trend is stable."
          : "";
    return {
      id: entry.id,
      title: entry.title,
      mastery: entry.mastery,
      state: entry.state,
      label: entry.label,
      trend: entry.trend,
      reason: `${entry.label}; below the ${percent(FLOW_MASTERY_CRITERION)} mastery criterion.${trendNote}`
    };
  });

  return {
    criterion: FLOW_MASTERY_CRITERION,
    meaningLine: `Mastered means reaching at least ${percent(FLOW_MASTERY_CRITERION)} mastery.`,
    entries: tracking.entries,
    averageMastery: tracking.averageMastery,
    assessedCount: tracking.assessedCount,
    masteredCount: tracking.masteredCount,
    weakSpots,
    weakSpotCap: FLOW_REVIEW_LIMIT,
    nextAction: flowState.nextAction,
    summary: tracking.summary,
    isEmpty: tracking.entries.length === 0 || tracking.assessedCount === 0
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

export interface MasteryTestSummary {
  readonly topicId: string;
  readonly title: string;
  readonly mastered: boolean;
  readonly passedTests: number;
  readonly totalTests: number;
  readonly requiredPasses: number;
  readonly criterion: number;
  readonly requiredGapHours: number;
}

export interface MasteryViewOptions {
  readonly testMastery?: readonly MasteryTestSummary[];
  readonly topics?: readonly FlowTopicMasteryInput[];
  readonly topicMastery?: readonly FlowTopicMasteryInput[];
  readonly reviewItems?: readonly FlowReviewItemInput[];
  readonly selectedActivityTypes?: readonly string[];
  readonly viewModel?: MasteryViewModel;
  readonly onNextAction?: () => void;
  readonly onBack?: () => void;
  readonly onEmptyAction?: () => void;
  readonly emptyActionLabel?: string;
  readonly nextActionLabel?: string;
}

/** Render the Mastery surface: state, trend, meaning, weak spots, and one next action. */
export function renderMasteryView(
  root: HTMLElement | null,
  {
    testMastery = [],
    topics,
    topicMastery,
    reviewItems,
    selectedActivityTypes,
    viewModel,
    onNextAction = () => {},
    onBack = () => {},
    onEmptyAction,
    emptyActionLabel = "Back to study activities",
    nextActionLabel
  }: MasteryViewOptions = {}
): MasteryViewModel {
  if (!root) throw new TypeError("A Mastery root element is required.");
  const model = viewModel ?? buildMasteryViewModel({
    topics: (topics ?? topicMastery ?? []) as readonly FlowTopicMasteryInput[],
    reviewItems: (reviewItems ?? []) as readonly FlowReviewItemInput[],
    ...(selectedActivityTypes !== undefined ? { selectedActivityTypes } : {})
  });

  root.replaceChildren();
  root.classList.remove("study-launcher", "study-summary", "study-activity-error", "review-later");
  root.classList.add("mastery-view", "mastery", "mastery-screen");

  const liveRegion = element("div", "mastery-live-region");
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
  const currentCrumb = element("li", "", "Mastery");
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(
    element("h1", "mastery-title", "Mastery"),
    element("p", "mastery-description", "State and trend for each topic, plus what to do next.")
  );
  header.append(breadcrumbs, heading);
  root.append(header, liveRegion);

  const meaning = element("p", "mastery-meaning study-mastery-definition", model.meaningLine);
  meaning.id = "mastery-meaning";
  root.appendChild(meaning);

  const stateSection = element("section", "mastery-state-section");
  stateSection.setAttribute("aria-label", "Mastery state");
  stateSection.append(
    element("h2", "mastery-section-title", "Mastery state"),
    element("p", "mastery-summary", model.summary)
  );
  const entryList = element("ul", "mastery-entries");
  entryList.setAttribute("aria-label", "Topic mastery");
  if (model.entries.length === 0) {
    entryList.append(element("li", "mastery-entry", "No topic mastery recorded yet."));
  } else {
    for (const entry of model.entries) {
      const trendText = entry.trend === "unknown" ? "" : `, ${entry.trend}`;
      entryList.append(element(
        "li",
        "mastery-entry",
        `${entry.title}: ${percent(entry.mastery)} (${entry.label}${trendText})`
      ));
    }
  }
  stateSection.appendChild(entryList);
  root.appendChild(stateSection);

  if (testMastery.length > 0) {
    const testSection = element("section", "mastery-test-mastery-section");
    testSection.setAttribute("aria-label", "Test mastery");
    testSection.append(
      element("h2", "mastery-section-title", "Test mastery"),
      element(
        "p",
        "mastery-summary",
        `A topic is mastered after ${testMastery[0]?.requiredPasses ?? 2} passed Tests at least ${testMastery[0]?.requiredGapHours ?? 24} hours apart, each at ${percent(testMastery[0]?.criterion ?? 0.8)} or more.`
      )
    );
    const testList = element("ul", "mastery-test-mastery-list");
    for (const item of testMastery) {
      const status = item.mastered
        ? "Mastered"
        : `${item.passedTests} of ${item.requiredPasses} passed Tests (${item.totalTests} recorded)`;
      testList.append(element("li", "mastery-test-mastery-entry", `${item.title}: ${status}`));
    }
    testSection.appendChild(testList);
    root.appendChild(testSection);
  }

  const weakSection = element("section", "mastery-weak-spots-section");
  weakSection.setAttribute("aria-label", "Weak spots");
  weakSection.append(element("h2", "mastery-section-title", "Weak spots"));
  const weakList = element("ul", "mastery-weak-spots");
  weakList.setAttribute("aria-label", "Weak spots, worst first");
  if (model.weakSpots.length === 0) {
    weakList.append(element("li", "mastery-weak-spot", "No weak spots identified."));
  } else {
    for (const spot of model.weakSpots) {
      const item = element("li", "mastery-weak-spot");
      item.append(
        element("p", "mastery-weak-spot-title", `${spot.title}: ${percent(spot.mastery)}`),
        element("p", "mastery-weak-spot-reason", spot.reason)
      );
      weakList.appendChild(item);
    }
  }
  weakSection.appendChild(weakList);
  root.appendChild(weakSection);

  const nextSection = element("section", "mastery-next-action-section");
  nextSection.setAttribute("aria-label", "Next action");
  nextSection.append(element("h2", "mastery-section-title", "Next action"));
  const nextButton = element("button", "btn btn-primary mastery-next-action", nextActionLabel ?? model.nextAction.label);
  nextButton.type = "button";
  nextButton.id = "mastery-next-action";
  nextButton.setAttribute("aria-label", nextActionLabel ?? model.nextAction.label);
  nextButton.setAttribute("aria-describedby", "mastery-next-action-detail");
  const nextDetail = element("p", "mastery-next-action-detail", model.nextAction.detail);
  nextDetail.id = "mastery-next-action-detail";
  nextButton.addEventListener("click", onNextAction);
  nextSection.append(nextButton, nextDetail);
  root.appendChild(nextSection);

  const readiness = computeMeleReadiness(model.entries.map(entry => ({
    id: entry.id,
    title: entry.title,
    mastery: entry.mastery,
    hasEvidence: entry.state !== "not-assessed"
  })));
  const readinessSection = element("section", "mastery-mele-readiness-section");
  readinessSection.setAttribute("aria-label", "MELE readiness");
  readinessSection.append(element("h2", "mastery-section-title", "MELE readiness"));
  readinessSection.append(element("p", "mastery-summary", `Readiness: ${percent(readiness.readiness)}`));
  const subjectList = element("ul", "mastery-mele-subjects");
  for (const subject of readiness.subjects) {
    subjectList.append(element(
      "li",
      "mastery-mele-subject",
      `${meleSubjectLabel(subject.id)}: ${percent(subject.averageMastery * subject.coverage)} coverage ${Math.round(subject.coverage * 100)}%`
    ));
  }
  readinessSection.appendChild(subjectList);
  if (readiness.nextTopics.length > 0) {
    readinessSection.append(element("p", "mastery-mele-next", `Next: ${readiness.nextTopics.join(", ")}`));
  }
  root.appendChild(readinessSection);

  const back = element("button", "btn mastery-back", emptyActionLabel);
  back.type = "button";
  back.id = "mastery-back";
  back.setAttribute("aria-label", emptyActionLabel);
  back.addEventListener("click", () => {
    if (onEmptyAction) onEmptyAction();
    else onBack();
  });
  root.appendChild(back);

  return model;
}
