import type { LearnerMode } from "@core/study/learning_modes.js";

export interface StudyReadingTopic {
  readonly topicId: string;
  readonly title: string;
  readonly hasLesson: boolean;
  readonly seen: boolean;
}

export interface StudyReadingViewOptions {
  readonly topics: readonly StudyReadingTopic[];
  readonly onOpenLesson: (topicId: string) => void;
  readonly onOpenTopics: () => void;
  readonly onSelectMode?: (mode: LearnerMode) => void;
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

/** Study mode is the lesson and reading surface; practice lives in Review. */
export function renderStudyReadingView(root: HTMLElement | null, options: StudyReadingViewOptions): void {
  if (!root) return;
  root.replaceChildren();
  root.classList.add("study-reading");

  const header = element("header", "study-reading-header primer-page-header");
  const breadcrumbs = element("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const crumbList = element("ol");
  const homeCrumb = element("li");
  homeCrumb.appendChild(element("a", "", "Home")).href = "#view-study";
  const currentCrumb = element("li", "", "Study");
  currentCrumb.setAttribute("aria-current", "page");
  crumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(crumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(
    element("h1", "study-reading-title", "Study"),
    element("p", "study-reading-description", "Read the lesson for a topic. Review is for practice with hints and worked examples. Test is for a graded attempt.")
  );
  header.append(breadcrumbs, heading);
  root.appendChild(header);

  const topicsSection = element("section", "study-reading-topics");
  topicsSection.setAttribute("aria-label", "Selected topics and lessons");
  if (options.topics.length === 0) {
    const empty = element("div", "study-reading-empty primer-blankslate");
    empty.append(
      element("h2", "study-reading-empty-title", "No topics selected"),
      element("p", "study-reading-empty-detail", "Select at least one topic to see its lesson.")
    );
    const choose = element("button", "btn btn-primary study-reading-choose-topics", "Choose topics");
    choose.type = "button";
    choose.addEventListener("click", options.onOpenTopics);
    empty.appendChild(choose);
    topicsSection.appendChild(empty);
  } else {
    for (const topic of options.topics) {
      const card = element("article", "study-reading-topic");
      card.dataset.topicId = topic.topicId;
      const copy = element("div", "study-reading-topic-copy");
      copy.append(
        element("h2", "study-reading-topic-title", topic.title),
        element(
          "p",
          "study-reading-topic-status",
          topic.hasLesson
            ? (topic.seen ? "Lesson seen. Read it again any time." : "Lesson available.")
            : "No lesson is available for this topic yet."
        )
      );
      card.appendChild(copy);
      if (topic.hasLesson) {
        const open = element("button", "btn btn-primary study-reading-open-lesson", "Open lesson");
        open.type = "button";
        open.dataset.lessonTopic = topic.topicId;
        open.setAttribute("aria-label", `Open lesson: ${topic.title}`);
        open.addEventListener("click", () => options.onOpenLesson(topic.topicId));
        card.appendChild(open);
      }
      topicsSection.appendChild(card);
    }
    const choose = element("button", "btn study-reading-choose-topics", "Change topics");
    choose.type = "button";
    choose.addEventListener("click", options.onOpenTopics);
    topicsSection.appendChild(choose);
  }
  root.appendChild(topicsSection);

  if (options.onSelectMode) {
    const modes = element("section", "study-reading-modes");
    modes.setAttribute("aria-label", "Learning modes");
    modes.appendChild(element("h2", "study-reading-modes-title", "Other modes"));
    for (const mode of ["home", "review", "test"] as const) {
      const label = mode === "home" ? "Home" : mode === "review" ? "Review" : "Test";
      const button = element("button", "btn learning-mode-entry-button study-reading-mode", label);
      button.type = "button";
      button.dataset.learningMode = mode;
      button.setAttribute("aria-label", `Open ${label} mode`);
      button.addEventListener("click", () => options.onSelectMode?.(mode));
      modes.appendChild(button);
    }
    root.appendChild(modes);
  }
}
