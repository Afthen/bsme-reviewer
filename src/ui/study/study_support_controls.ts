import {
  loadStudySupportSettings,
  type StudySupportSettings
} from "@core/study/study_preferences.js";

/** Test mode is graded and never exposes hints or worked examples. */
export function isTestSupportDisabled(document: Document): boolean {
  const body = (document as { body?: { dataset?: Record<string, string | undefined> } }).body;
  return body?.dataset?.learningMode === "test";
}

/** Enable the Hint control only when the learner's hint timing setting allows it. */
export function applyHintTimingAvailability(
  document: Document,
  hasWrongAttempt: boolean,
  settings: StudySupportSettings = loadStudySupportSettings(),
  options: { readonly disabled?: boolean } = {}
): void {
  const testDisabled = options.disabled === true || isTestSupportDisabled(document);
  const hintButton = document.querySelector<HTMLButtonElement>("#btn-hint");
  const workedButton = document.querySelector<HTMLButtonElement>("#btn-worked-example");
  if (hintButton) {
    const blocked = testDisabled || (settings.hintTiming === "after-wrong-answer" && !hasWrongAttempt);
    hintButton.disabled = blocked;
    hintButton.title = testDisabled
      ? "Hints are not available in Test mode."
      : blocked ? "Available after a wrong answer." : "";
  }
  if (workedButton) {
    workedButton.disabled = testDisabled;
    workedButton.title = testDisabled ? "Worked examples are not available in Test mode." : "";
  }
}
