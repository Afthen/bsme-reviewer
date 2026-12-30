import type { SkipFlow } from "@core/study/flow_state.js";

export const SKIP_PROBLEM_SHORTCUT = "Alt+S";
export const SKIP_PROBLEM_BUTTON_ID = "btn-skip-problem";
export const SKIP_PROBLEM_STATUS_ID = "study-skip-status";

export interface ProblemSkipControlServices {
  readonly button: HTMLButtonElement | null;
  readonly status: HTMLElement | null;
  readonly isAvailable: () => boolean;
  readonly onSkip: () => SkipFlow | null;
  readonly keyTarget?: Document;
}

export function showSkipNotice(status: HTMLElement | null, notice: string): void {
  if (!status) return;
  status.textContent = notice;
  status.hidden = false;
}

export function hideSkipNotice(status: HTMLElement | null): void {
  if (!status) return;
  status.textContent = "";
  status.hidden = true;
}

function isSkipShortcut(event: KeyboardEvent): boolean {
  if (!event.altKey || event.ctrlKey || event.metaKey) return false;
  return event.key === "s" || event.key === "S";
}

export function bindProblemSkipControl(services: ProblemSkipControlServices): () => void {
  const { button, status, isAvailable, onSkip } = services;
  const keyTarget = services.keyTarget ?? document;
  const runSkip = (): void => {
    if (!isAvailable()) return;
    const flow = onSkip();
    if (flow) showSkipNotice(status, flow.notice);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat || !isSkipShortcut(event) || !isAvailable()) return;
    event.preventDefault();
    runSkip();
  };
  button?.addEventListener("click", runSkip);
  keyTarget.addEventListener("keydown", onKeyDown);
  return () => {
    button?.removeEventListener("click", runSkip);
    keyTarget.removeEventListener("keydown", onKeyDown);
  };
}
