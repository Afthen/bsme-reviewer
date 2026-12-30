import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";

// Keep Bombadil's general browser diagnostics and semantic action generators.
// The test runs in an isolated, disposable browser context against the real
// static application served from the exact PR checkout.
export * from "@antithesishq/bombadil/browser/defaults";

const homeSummaryVisible = extract(
  state => state.document.querySelector(".study-home-summary") !== null
);
const homeNextActionVisible = extract(
  state => state.document.querySelector(".study-home-next-action") !== null
);
const homeMasteryVisible = extract(
  state => state.document.querySelector(".study-home-mastery") !== null
);
const progressSummaryVisible = extract(
  state => state.document.querySelector(".study-progress-summary") !== null
);
const progressSummaryText = extract(
  state => state.document.querySelector(".study-progress-summary")?.textContent ?? ""
);
const masteryDefinitionVisible = extract(
  state => state.document.querySelector(".study-mastery-definition") !== null
);
const masteryDefinitionText = extract(
  state => state.document.querySelector(".study-mastery-definition")?.textContent ?? ""
);
const topicTextAlternativeVisible = extract(
  state => state.document.querySelector(".curriculum-text-alternative") !== null
);
const topicTextAlternativeItemCount = extract(
  state => state.document.querySelectorAll(".curriculum-text-alternative-item").length
);
const studyFeedbackVisible = extract(
  state => state.document.querySelector("#study-feedback") !== null
);
const studyFeedbackText = extract(
  state => state.document.querySelector("#study-feedback")?.textContent ?? ""
);
const workedExampleButtonVisible = extract(
  state => state.document.querySelector("#btn-worked-example") !== null
);
const selfExplanationOpen = extract(
  state => (state.document.querySelector(".study-self-explanation") as HTMLDetailsElement | null)?.open === true
);
const selfExplanationInputVisible = extract(
  state => state.document.querySelector("#self-explanation-input") !== null
);
const answerFeedbackVisible = extract(
  state => state.document.querySelector(".structured-assessment-feedback") !== null
);
const answerFeedbackText = extract(
  state => state.document.querySelector(".structured-assessment-feedback")?.textContent ?? ""
);

const documentTitle = extract(state => state.document.title ?? "");

export const retainsApplicationTitle = always(
  () => documentTitle.current === "Engineering Reviewer & Graph Solver"
);

export const homeScreenShowsNextActionAndMastery = always(() =>
  !homeSummaryVisible.current ||
  (homeNextActionVisible.current && homeMasteryVisible.current)
);

export const progressViewShowsDoneAndLeft = always(() =>
  !progressSummaryVisible.current ||
  (/done/i.test(progressSummaryText.current) && /left/i.test(progressSummaryText.current))
);

export const masteryViewShowsDefinition = always(() =>
  !masteryDefinitionVisible.current ||
  /Mastered/i.test(masteryDefinitionText.current)
);

export const topicScreenTextAlternativeHasEntries = always(() =>
  !topicTextAlternativeVisible.current || topicTextAlternativeItemCount.current > 0
);

export const studyFeedbackHasTextWhenVisible = always(() =>
  !studyFeedbackVisible.current || studyFeedbackText.current.trim().length > 0
);

export const answerFeedbackHasTextWhenVisible = always(() =>
  !answerFeedbackVisible.current || answerFeedbackText.current.trim().length > 0
);

export const workedExampleRevealsSelfExplanation = always(() =>
  !(workedExampleButtonVisible.current && /Worked example/i.test(studyFeedbackText.current)) ||
  (selfExplanationOpen.current && selfExplanationInputVisible.current)
);
