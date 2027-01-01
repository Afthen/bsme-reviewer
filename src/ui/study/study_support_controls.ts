import {
  loadStudySupportSettings,
  type StudySupportSettings
} from "@core/study/study_preferences.js";

/** Enable the Hint control only when the learner's hint timing setting allows it. */
export function applyHintTimingAvailability(
  document: Document,
  hasWrongAttempt: boolean,
  settings: StudySupportSettings = loadStudySupportSettings()
): void {
  const hintButton = document.querySelector<HTMLButtonElement>("#btn-hint");
  if (!hintButton) return;
  const blocked = settings.hintTiming === "after-wrong-answer" && !hasWrongAttempt;
  hintButton.disabled = blocked;
  hintButton.title = blocked ? "Available after a wrong answer." : "";
}
