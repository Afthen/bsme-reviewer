import { createOcticon } from "./octicons.js";

/**
 * MCQ setup screen: mode selection, batch sizing, and standalone Exam timer configuration.
 *
 * This renderer owns setup DOM and input mechanics. MCQ session selection,
 * question-bank statistics, and transition decisions are supplied as data or
 * callbacks by mcq_view.js.
 */
import {
  secondsToDigitBuffer,
  formatDigitBuffer,
  digitBufferToSeconds,
  formatTimeTrimmed
} from "./mcq_timer.js";

export type McqMode = "study" | "exam";

export interface McqSetupSet {
  id: string;
  title: string;
}

export interface McqBatchCountContext {
  mode: McqMode;
  sets: readonly McqSetupSet[];
  totalAvailable: number;
  studyBatchSize: number;
  getSetMax: (set: McqSetupSet) => number;
  getSetCount: (id: string) => number;
  getBatchSteps: (max: number) => readonly number[];
  setStudyBatchSize: (value: number) => void;
  setSetCount: (id: string, value: number) => void;
}

export interface McqSetupContext extends McqBatchCountContext {
  totalSeen: number;
  averageMasteryPercent: number;
  unseen: number;
  getSelectedQuestionCount: () => number;
  getTimerSeconds: (mode: McqMode) => number;
  setTimerSeconds: (mode: McqMode, value: number) => void;
  onModeChange?: (mode: McqMode) => void;
  onStart?: () => void;
}

function buildPillGroup(max: number, currentValue: number, onSelect: (step: number) => void, getBatchSteps: (max: number) => readonly number[]): HTMLDivElement {
  const group = document.createElement("div");
  group.className = "mcq-pill-group";
  for (const step of getBatchSteps(max)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `mcq-count-pill ${currentValue === step ? "active" : ""}`;
    button.textContent = step === max ? "All" : String(step);
    button.addEventListener("click", () => {
      Array.from(group.children).forEach(child => child.classList.remove("active"));
      button.classList.add("active");
      onSelect(step);
    });
    group.appendChild(button);
  }
  return group;
}

export function renderMcqBatchCountSection(context: McqBatchCountContext, onAnyChange: () => void = () => {}): HTMLDivElement {
  const {
    mode, sets, totalAvailable, studyBatchSize, getSetMax, getSetCount,
    getBatchSteps, setStudyBatchSize, setSetCount
  } = context;
  const wrap = document.createElement("div");
  wrap.className = "mcq-pill-rows";

  if (mode === "study") {
    const row = document.createElement("div");
    row.className = "mcq-set-pill-row";
    const label = document.createElement("span");
    label.className = "mcq-set-row-name";
    const firstSet = sets[0];
    label.textContent = sets.length === 1 && firstSet ? firstSet.title : "All Selected Sets";
    const group = buildPillGroup(totalAvailable, studyBatchSize, value => {
      setStudyBatchSize(value);
      onAnyChange();
    }, getBatchSteps);
    row.append(label, group);
    wrap.appendChild(row);
    return wrap;
  }

  for (const set of sets) {
    const max = getSetMax(set);
    const row = document.createElement("div");
    row.className = "mcq-set-pill-row";
    const name = document.createElement("span");
    name.className = "mcq-set-row-name";
    name.textContent = set.title;
    name.title = set.title;
    const group = buildPillGroup(max, getSetCount(set.id), value => {
      setSetCount(set.id, value);
      onAnyChange();
    }, getBatchSteps);
    row.append(name, group);
    wrap.appendChild(row);
  }
  return wrap;
}

function createTimerInputBlock(mode: McqMode, getTimerSeconds: (mode: McqMode) => number, setTimerSeconds: (mode: McqMode, value: number) => void, labelOverride: string | null = null): HTMLDivElement {
  const wrap = document.createElement("div");
  wrap.className = "mcq-timer-field-wrap";

  const getSeconds = () => getTimerSeconds(mode);
  const setSeconds = (value: number): void => {
    const maximum = mode === "study" ? 5999 : 359999;
    setTimerSeconds(mode, Math.max(0, Math.min(maximum, value)));
  };

  let digitBuffer = secondsToDigitBuffer(getSeconds(), mode);
  let isFocused = false;
  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "numeric";
  input.className = `mcq-timer-input ${getSeconds() === 0 ? "is-off" : ""}`;
  input.value = formatTimeTrimmed(getSeconds());
  input.setAttribute("aria-label", labelOverride || (mode === "study" ? "Timer per question" : "Total exam timer"));

  const sublabel = document.createElement("span");
  sublabel.className = "mcq-timer-sublabel";
  sublabel.textContent = mode === "study" ? "per question" : "total";

  input.addEventListener("focus", () => {
    isFocused = true;
    digitBuffer = secondsToDigitBuffer(getSeconds(), mode);
    input.classList.remove("is-off");
    input.value = formatDigitBuffer(digitBuffer, mode);
    queueMicrotask(() => {
      const length = input.value.length;
      input.setSelectionRange(length, length);
    });
  });

  input.addEventListener("keydown", event => {
    if (!isFocused || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      digitBuffer = digitBuffer.slice(1) + event.key;
      input.value = formatDigitBuffer(digitBuffer, mode);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      digitBuffer = "0" + digitBuffer.slice(0, -1);
      input.value = formatDigitBuffer(digitBuffer, mode);
    } else if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      input.blur();
    } else if (event.key !== "Tab") {
      event.preventDefault();
    }
  });

  input.addEventListener("blur", () => {
    isFocused = false;
    setSeconds(digitBufferToSeconds(digitBuffer, mode));
    const saved = getSeconds();
    input.value = formatTimeTrimmed(saved);
    input.classList.toggle("is-off", saved === 0);
  });

  wrap.append(input, sublabel);
  return wrap;
}

export function renderMcqSetupView(stage: HTMLElement, context: McqSetupContext): void {
  const {
    mode, sets, totalAvailable, totalSeen, averageMasteryPercent, unseen,
    getSelectedQuestionCount, getBatchSteps, getSetMax, studyBatchSize,
    getSetCount, setStudyBatchSize, setSetCount, getTimerSeconds,
    setTimerSeconds, onModeChange, onStart
  } = context;
  stage.innerHTML = "";

  const card = document.createElement("div");
  card.className = "mcq-setup-card";

  const header = document.createElement("header");
  header.className = "mcq-setup-header primer-page-header";
  const breadcrumbs = document.createElement("nav");
  breadcrumbs.className = "primer-breadcrumbs";
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = document.createElement("ol");
  const studyCrumb = document.createElement("li");
  const studyLink = document.createElement("a");
  studyLink.href = "#view-study";
  studyLink.textContent = "Study";
  studyCrumb.appendChild(studyLink);
  const currentCrumb = document.createElement("li");
  currentCrumb.textContent = "Multiple choice";
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(studyCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  header.appendChild(breadcrumbs);
  const title = document.createElement("h1");
  title.className = "mcq-setup-title";
  title.textContent = "Quiz Setup";
  const subtitle = document.createElement("p");
  subtitle.className = "mcq-setup-subtitle";
  subtitle.textContent = `${sets.length} set${sets.length === 1 ? "" : "s"} selected · ${totalAvailable} questions (${unseen} unseen · ${averageMasteryPercent}% mastery)`;
  header.append(title, subtitle);
  card.appendChild(header);

  const modeSection = document.createElement("div");
  modeSection.className = "mcq-setup-section";
  const modeLabel = document.createElement("div");
  modeLabel.className = "mcq-setup-label";
  modeLabel.textContent = "Mode";
  const modeGrid = document.createElement("nav");
  modeGrid.className = "mcq-mode-cards primer-underline-nav";
  modeGrid.setAttribute("role", "tablist");
  modeGrid.setAttribute("aria-label", "Multiple-choice mode");
  modeGrid.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const tabs = Array.from(modeGrid.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const currentIndex = tabs.findIndex(tab => tab === event.target);
    if (currentIndex < 0) return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(currentIndex + direction + tabs.length) % tabs.length];
    next?.focus();
    next?.click();
  });
  const modes: Array<{ id: McqMode; title: string; desc: string }> = [
    {
      id: "study",
      title: "Study Mode",
      desc: "One question at a time with instant feedback, mastery status, and keyboard shortcuts."
    },
    {
      id: "exam",
      title: "Exam Mode",
      desc: "Scrollable full sheet with clean letter choices. Grade all answers at the end."
    }
  ];
  modes.forEach(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `mcq-mode-card primer-underline-nav-item ${mode === option.id ? "active" : ""}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(mode === option.id));
    button.tabIndex = mode === option.id ? 0 : -1;
    const modeTitle = document.createElement("span");
    modeTitle.className = "mcq-mode-card-title";
    modeTitle.textContent = option.title;
    button.appendChild(modeTitle);
    button.addEventListener("click", () => {
      if (mode !== option.id) onModeChange?.(option.id);
    });
    modeGrid.appendChild(button);
  });
  modeSection.append(modeLabel, modeGrid);
  card.appendChild(modeSection);

  const countSection = document.createElement("div");
  countSection.className = "mcq-setup-section";
  const countHeader = document.createElement("div");
  countHeader.className = "mcq-setup-section-head";
  const countLabel = document.createElement("span");
  countLabel.className = "mcq-setup-label";
  countLabel.textContent = mode === "study" ? "Questions" : "Questions per Set";
  const totalBadge = document.createElement("span");
  totalBadge.className = "mcq-count-total-badge";
  totalBadge.textContent = `Total: ${getSelectedQuestionCount()}`;
  countHeader.append(countLabel, totalBadge);
  countSection.appendChild(countHeader);
  countSection.appendChild(renderMcqBatchCountSection(context, () => {
    totalBadge.textContent = `Total: ${getSelectedQuestionCount()}`;
  }));
  card.appendChild(countSection);

  const bottomRow = document.createElement("div");
  bottomRow.className = "mcq-setup-bottom";
  const timerWrap = document.createElement("div");
  timerWrap.className = "mcq-setup-timer-group";
  if (mode === "exam") timerWrap.appendChild(createTimerInputBlock(mode, getTimerSeconds, setTimerSeconds));
  const start = document.createElement("button");
  start.type = "button";
  start.className = "btn-generate-next";
  start.disabled = getSelectedQuestionCount() === 0;
  start.textContent = mode === "study" ? "Start Study Session" : "Start Exam";
  start.appendChild(createOcticon("arrow-right"));
  start.addEventListener("click", () => onStart?.());
  if (mode === "exam") bottomRow.append(timerWrap, start);
  else bottomRow.appendChild(start);
  card.appendChild(bottomRow);
  stage.appendChild(card);
}

export function renderMcqLauncherTimerControl(mode: McqMode, seconds: number, onChange: (seconds: number) => void, labelOverride: string | null = null): HTMLDivElement {
  if (!["study", "exam"].includes(mode)) {
    throw new TypeError("MCQ launcher timer mode must be study or exam.");
  }
  return createTimerInputBlock(
    mode,
    () => seconds,
    (_mode, value) => onChange(value),
    labelOverride
  );
}
