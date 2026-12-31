import { createOcticon } from "@ui/octicons.js";

export interface ReviewLaterViewItem {
  readonly id: string;
  readonly topic: string;
  readonly label: string;
  readonly reason: string;
  readonly dueTiming: string;
}

export interface ReviewLaterViewOptions {
  readonly items: readonly ReviewLaterViewItem[];
  readonly onStartReview: () => void;
  readonly onBack: () => void;
  readonly onEmptyAction?: () => void;
  readonly emptyActionLabel?: string;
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

/** Render the Review later surface: due items with plain reasons and one primary start control. */
export function renderReviewLaterView(
  root: HTMLElement | null,
  {
    items = [],
    onStartReview = () => {},
    onBack = () => {},
    onEmptyAction,
    emptyActionLabel = "Back to study activities"
  }: ReviewLaterViewOptions = {} as ReviewLaterViewOptions
): void {
  if (!root) throw new TypeError("A Review later root element is required.");
  root.replaceChildren();
  root.classList.remove("study-launcher", "study-summary", "study-activity-error");
  root.classList.add("review-later");

  const header = element("header", "primer-page-header");
  const breadcrumbs = element("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = element("ol");
  const homeCrumb = element("li");
  const homeLink = element("a", "", "Study");
  homeLink.href = "#view-study";
  homeCrumb.appendChild(homeLink);
  const currentCrumb = element("li", "", "Review later");
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(
    element("h1", "review-later-title", "Review later"),
    element("p", "review-later-description", "Due items, in review order. Mixed topics stay interleaved.")
  );
  header.append(breadcrumbs, heading);
  root.appendChild(header);

  const list = element("section", "review-later-list");
  list.setAttribute("aria-label", "Due review items");

  if (items.length === 0) {
    const empty = element("p", "review-later-empty", "No items are due for review.");
    list.appendChild(empty);
    const emptyAction = element("button", "btn btn-primary review-later-empty-action", emptyActionLabel);
    emptyAction.type = "button";
    emptyAction.id = "review-later-empty-action";
    emptyAction.setAttribute("aria-label", emptyActionLabel);
    emptyAction.addEventListener("click", () => {
      if (onEmptyAction) onEmptyAction();
      else onBack();
    });
    list.appendChild(emptyAction);
  } else {
    const ul = element("ul", "review-later-items");
    ul.setAttribute("aria-label", "Due review items");
    for (const item of items) {
      const li = element("li", "review-later-item");
      li.append(
        element("p", "review-later-item-topic", item.topic),
        element("p", "review-later-item-label", item.label),
        element("p", "review-later-item-reason", item.reason),
        element("p", "review-later-item-timing", item.dueTiming)
      );
      ul.appendChild(li);
    }
    list.appendChild(ul);

    const start = element("button", "btn btn-primary review-later-start", "Start review session");
    start.type = "button";
    start.id = "review-later-start";
    start.setAttribute("aria-label", "Start review session");
    start.addEventListener("click", onStartReview);
    list.appendChild(start);
  }

  const back = element("button", "btn review-later-back", "Back to study activities");
  back.type = "button";
  back.id = "review-later-back";
  back.setAttribute("aria-label", "Back to study activities");
  back.addEventListener("click", onBack);
  list.appendChild(back);

  root.appendChild(list);
}
