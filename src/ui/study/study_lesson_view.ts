import type { LessonPart, LessonReadingLink } from "@core/study/lesson_gate.js";
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}
function formatLessonNumber(value: number): string {
	if (!Number.isFinite(value)) return "Not a number";
	if (value === 0) return "0";
	const abs = Math.abs(value);
	if (abs >= 100000 || abs < 0.001) return value.toExponential(3).replace(/\.?0+e/, "e");
	return String(Number(value.toPrecision(3)));
}
const CREDIT_NOTE_ID = "study-lesson-credit-note";
export interface StudyLessonViewOptions {
	readonly topicId: string;
	readonly title: string;
	readonly parts: readonly LessonPart[];
	readonly reading?: readonly LessonReadingLink[];
	readonly onComplete: () => void;
	readonly onSkip: () => void;
	readonly onBack: () => void;
}
export function renderStudyLessonView(root: HTMLElement | null, { title, parts, reading, onComplete, onSkip, onBack }: StudyLessonViewOptions): void {
	if (!root) return;
	if (!Array.isArray(parts) || parts.length === 0) return;
	root.replaceChildren();
	root.classList.add("study-lesson");
	let partIndex = 0;
	const header = element("header", "study-lesson-header primer-page-header");
	const breadcrumbs = element("nav", "primer-breadcrumbs");
	breadcrumbs.setAttribute("aria-label", "Breadcrumb");
	const breadcrumbList = element("ol");
	const homeCrumb = element("li");
	const homeLink = element("a", "", "Home");
	homeLink.href = "#view-study";
	homeCrumb.appendChild(homeLink);
	const currentCrumb = element("li", "", "Learn");
	currentCrumb.setAttribute("aria-current", "page");
	breadcrumbList.append(homeCrumb, currentCrumb);
	breadcrumbs.appendChild(breadcrumbList);
	const heading = element("div", "primer-page-header-content");
	heading.append(element("h1", "study-lesson-title", "Learn"), element("p", "study-lesson-topic-title", title));
	header.append(breadcrumbs, heading);
	root.appendChild(header);
	const content = element("article", "study-lesson-content");
	content.setAttribute("aria-label", title);
	root.appendChild(content);
	const creditNote = element(
		"p",
		"study-lesson-credit-note",
		"Reading or skipping this lesson gives no mastery credit. Practice problems are where mastery is measured."
	);
	creditNote.id = CREDIT_NOTE_ID;
	root.appendChild(creditNote);
	if (reading && reading.length > 0) {
		const readingSection = element("section", "study-lesson-reading");
		const readingHeading = element("h2", "study-lesson-reading-heading", "Related reading");
		const readingList = element("ul", "study-lesson-reading-list");
		for (const link of reading) {
			const item = element("li", "study-lesson-reading-item");
			const anchor = element("a", "study-lesson-reading-link", link.label);
			anchor.href = link.url;
			anchor.target = "_blank";
			anchor.rel = "noopener noreferrer";
			item.appendChild(anchor);
			readingList.appendChild(item);
		}
		readingSection.append(readingHeading, readingList);
		root.appendChild(readingSection);
	}
	const controls = element("div", "study-lesson-controls");
	controls.setAttribute("role", "group");
	controls.setAttribute("aria-label", "Lesson controls");
	root.appendChild(controls);
	const skipNotice = element("p", "study-lesson-skip-notice");
	skipNotice.setAttribute("aria-live", "polite");
	skipNotice.setAttribute("aria-atomic", "true");
	let partHeading: HTMLElement | null = null;
	function renderPart(): void {
		content.replaceChildren();
		const part = parts[partIndex]!;
		skipNotice.textContent = "";
		const progress = element("p", "study-lesson-progress", `Part ${partIndex + 1} of ${parts.length}`);
		const titleEl = element("h2", "study-lesson-part-heading", part.heading);
		titleEl.tabIndex = -1;
		partHeading = titleEl;
		content.append(skipNotice, progress, titleEl);
		for (const line of part.body) {
			const p = element("p", "study-lesson-body", line);
			content.appendChild(p);
		}
		if (part.relations && part.relations.length > 0) {
			const relHeading = element("h3", "study-lesson-rel-heading", "Relations");
			content.appendChild(relHeading);
			const list = element("ul", "study-lesson-relations");
			for (const relation of part.relations) {
				const item = element("li", "study-lesson-relation");
				const symbol = element("code", "study-lesson-symbol", relation.symbol);
				const meaning = element("p", "study-lesson-meaning", relation.meaning);
				item.append(symbol, meaning);
				list.appendChild(item);
			}
			content.appendChild(list);
		}
		if (part.steps && part.steps.length > 0) {
			const stepHeading = element("h3", "study-lesson-step-heading", "Worked example");
			content.appendChild(stepHeading);
			const list = element("ol", "study-lesson-steps");
			for (const step of part.steps) {
				const item = element("li", "study-lesson-step");
				const stepLabel = element("span", "study-lesson-step-label", step.step + ".");
				const stepContent = element("span", "study-lesson-step-content", step.content);
				item.append(stepLabel, stepContent);
				list.appendChild(item);
			}
			content.appendChild(list);
		}
		if (part.interactive) {
			const interactive = part.interactive;
			const wrap = element("div", "study-lesson-interactive");
			const label = element("label", "study-lesson-interactive-label", `${interactive.label} (${interactive.unit})`);
			label.htmlFor = "study-lesson-interactive-input";
			const input = element("input", "study-lesson-interactive-input");
			input.id = "study-lesson-interactive-input";
			input.type = "number";
			input.min = String(interactive.min);
			input.max = String(interactive.max);
			input.step = String(interactive.step);
			input.value = String(interactive.initial);
			input.setAttribute("aria-label", `${interactive.label} in ${interactive.unit}`);
			const result = element("output", "study-lesson-interactive-result");
			result.setAttribute("role", "status");
			result.setAttribute("aria-live", "polite");
			const update = (): void => {
				const value = Number(input.value);
				if (!Number.isFinite(value)) {
					result.textContent = "Enter a number.";
					return;
				}
				const calculated = interactive.calculate(value);
				result.textContent = `${interactive.resultLabel}: ${formatLessonNumber(calculated)} ${interactive.resultUnit}`;
			};
			input.addEventListener("input", update);
			update();
			wrap.append(label, input, result);
			content.appendChild(wrap);
		}
		if (part.checks && part.checks.length > 0) {
			const checkHeading = element("h3", "study-lesson-check-heading", "Self-check");
			content.appendChild(checkHeading);
			const checks = element("div", "study-lesson-checks");
			for (const check of part.checks) {
				const item = element("div", "study-lesson-check");
				const question = element("p", "study-lesson-check-question", check.question);
				const options = element("div", "study-lesson-check-options");
				const feedback = element("p", "study-lesson-check-feedback");
				feedback.setAttribute("aria-live", "polite");
				check.options.forEach((option, optionIndex) => {
					const button = element("button", "btn study-lesson-check-option", option);
					button.type = "button";
					button.setAttribute("aria-label", option);
					button.addEventListener("click", () => {
						if (optionIndex === check.answerIndex) {
							button.classList.add("is-correct");
							feedback.textContent = `Correct. ${check.explanation}`;
						} else {
							button.classList.add("is-incorrect");
							feedback.textContent = `Try again. ${check.explanation}`;
						}
					});
					options.appendChild(button);
				});
				item.append(question, options, feedback);
				checks.appendChild(item);
			}
			content.appendChild(checks);
		}
	}
	function updateControls(): void {
		controls.replaceChildren();
		const isLast = partIndex === parts.length - 1;
		const isFirst = partIndex === 0;
		if (!isFirst) {
			const back = element("button", "btn study-lesson-secondary study-lesson-back", "Back to topic");
			back.type = "button";
			back.setAttribute("aria-label", "Back to topic");
			back.addEventListener("click", onBack);
			controls.appendChild(back);
		}
		const skip = element("button", "btn study-lesson-secondary study-lesson-skip", "Skip lesson");
		skip.type = "button";
		skip.setAttribute("aria-label", "Skip lesson");
		skip.setAttribute("aria-describedby", CREDIT_NOTE_ID);
		skip.addEventListener("click", () => {
			skipNotice.textContent = "Lesson skipped. No credit. Starting with problems.";
			onSkip();
		});
		controls.appendChild(skip);
		if (isLast) {
			const finish = element("button", "btn btn-primary study-lesson-primary", "Finish lesson");
			finish.type = "button";
			finish.setAttribute("aria-label", "Finish lesson");
			finish.addEventListener("click", () => {
				skipNotice.textContent = "Lesson seen. Starting with problems.";
				onComplete();
			});
			controls.appendChild(finish);
		} else {
			const next = element("button", "btn btn-primary study-lesson-primary", "Next part");
			next.type = "button";
			next.setAttribute("aria-label", "Next part");
			next.addEventListener("click", () => {
				partIndex += 1;
				renderPart();
				updateControls();
				partHeading?.focus();
			});
			controls.appendChild(next);
		}
	}
	renderPart();
	updateControls();
}
