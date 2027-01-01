export interface StudySecondarySurfacesOptions {
  readonly onOpenReviewLater?: () => void;
  readonly onOpenLearningCheck?: () => void;
  readonly onOpenMastery?: () => void;
  readonly onOpenAtlas?: () => void;
  readonly onOpenMockExam?: () => void;
  readonly onChangeTopicScope?: () => void;
  readonly scopeSummaryId?: string;
  readonly current?: "study" | "review-later" | "learning-check" | "mastery" | "atlas" | "mock-exam";
}

function button(
  label: string,
  id: string,
  className: string,
  onClick: (() => void) | undefined,
  current: boolean
): HTMLButtonElement {
  const node = document.createElement("button");
  node.type = "button";
  node.id = id;
  node.className = `btn study-secondary-surface ${className}`.trim();
  node.textContent = label;
  node.setAttribute("aria-label", label);
  if (current) {
    node.disabled = true;
    node.setAttribute("aria-current", "page");
  }
  if (onClick) node.addEventListener("click", onClick);
  return node;
}

export function renderStudySecondarySurfaces(
  root: HTMLElement | null,
  {
    onOpenReviewLater,
    onOpenLearningCheck,
    onOpenMastery,
    onOpenAtlas,
    onOpenMockExam,
    onChangeTopicScope,
    scopeSummaryId,
    current
  }: StudySecondarySurfacesOptions = {}
): void {
  if (!root) return;
  root.replaceChildren();
  const nav = document.createElement("nav");
  nav.className = "study-secondary-surfaces";
  nav.setAttribute("aria-label", "Secondary surfaces");
  nav.appendChild(button("Review later", "study-open-review-later", "review-later-open", onOpenReviewLater, current === "review-later"));
  nav.appendChild(button("Learning check", "study-open-learning-check", "learning-check-open", onOpenLearningCheck, current === "learning-check"));
  nav.appendChild(button("Mastery", "study-open-mastery", "mastery-open", onOpenMastery, current === "mastery"));
  nav.appendChild(button("Atlas", "study-open-atlas", "atlas-open", onOpenAtlas, current === "atlas"));
  nav.appendChild(button("Mock exam", "study-open-mock-exam", "mock-exam-open", onOpenMockExam, current === "mock-exam"));
  if (onChangeTopicScope) {
    const change = button("Change topic scope", "study-change-topic-scope", "study-launcher-change-scope", onChangeTopicScope, false);
    if (scopeSummaryId) change.setAttribute("aria-describedby", scopeSummaryId);
    nav.appendChild(change);
  }
  root.appendChild(nav);
}
