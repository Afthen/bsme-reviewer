import type { AssessmentQuestion, StructuredResponseSpec } from "@core/assessment/assessment_types.js";
import { renderSpatialModel } from "@ui/spatial/spatial_scene_view.js";
import { renderSpatialSvg } from "@ui/spatial/spatial_svg_renderer.js";
import { evaluateAssessmentResponse } from "@core/assessment/assessment_validation.js";
import { renderTopicReferencePanel } from "@ui/topic/topic_reference_view.js";
import { attachUnitClicks, type UnitClickProblem } from "@ui/unit/unit_click_view.js";
import type {
  AssessmentFieldEvaluation,
  AssessmentResponseEvaluation,
  AssessmentResponseSubmission,
  AssessmentStructuredFieldSubmission
} from "@core/assessment/assessment_validation.js";
import { buildWrongAnswerFeedback } from "@core/study/wrong_answer_feedback.js";
import {
  renderWrongAnswerPanel,
  type WrongAnswerWorkedExample
} from "@ui/study/wrong_answer_view.js";
import { applyHintTimingAvailability, isTestSupportDisabled } from "@ui/study/study_support_controls.js";
import { loadStudySupportSettings } from "@core/study/study_preferences.js";

const EVIDENCE_STORAGE_KEY = "bsme.assessmentEvidence.v1";
const DRAFT_STORAGE_KEY = "bsme.assessmentDraft.v1";
const MAX_STORED_DRAFTS = 200;

interface PersistedAssessmentAttempt {
  readonly version: 1;
  readonly questionId: string;
  readonly submittedAt: number;
  readonly submission: AssessmentResponseSubmission;
  readonly evaluation: AssessmentResponseEvaluation;
}

interface PersistedAssessmentDraft {
  readonly version: 1;
  readonly questionId: string;
  readonly activityId: string;
  readonly updatedAt: number;
  readonly submission: Extract<AssessmentResponseSubmission, { readonly kind: "structured" }>;
}

interface FieldControls {
  readonly fieldId: string;
  readonly valueInput: HTMLInputElement | HTMLSelectElement;
  readonly unitInput?: HTMLInputElement;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type StructuredAssessmentSpatialView =
  | (Parameters<typeof renderSpatialSvg>[0] & { readonly kind: "projection-layout" })
  | { readonly kind: "legacy-model"; readonly model: Parameters<typeof renderSpatialModel>[0] };

export interface StructuredAssessmentSpatialRenderers {
  readonly renderSpatialSvg: typeof renderSpatialSvg;
  readonly renderSpatialModel: typeof renderSpatialModel;
}

const defaultStructuredAssessmentSpatialRenderers: StructuredAssessmentSpatialRenderers = {
  renderSpatialSvg,
  renderSpatialModel
};

/**
 * Mount only spatial context. The ordinary problem renderer also replays
 * measurement events and credits inferred prerequisites, which belong to a
 * different evidence path and must not run for structured assessments.
 */
export function renderStructuredAssessmentSpatialContext(
  view: ParentNode,
  spatialView: StructuredAssessmentSpatialView | null | undefined,
  renderers: StructuredAssessmentSpatialRenderers = defaultStructuredAssessmentSpatialRenderers
): void {
  const diagram = view.querySelector<HTMLElement>("#p-spatial-diagram");
  if (!diagram) return;
  diagram.replaceChildren();
  if (spatialView?.kind === "projection-layout") {
    diagram.appendChild(renderers.renderSpatialSvg(spatialView));
  } else if (spatialView?.kind === "legacy-model") {
    diagram.appendChild(renderers.renderSpatialModel(spatialView.model));
  } else if (spatialView != null) {
    throw new TypeError("Unsupported structured-assessment spatial view kind.");
  }
}

function readAttempts(): unknown[] {
  try {
    const raw = globalThis.localStorage?.getItem(EVIDENCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is Record<string, unknown> =>
      isRecord(value) &&
      value.version === 1 &&
      typeof value.questionId === "string" &&
      typeof value.submittedAt === "number" &&
      Number.isFinite(value.submittedAt) &&
      isRecord(value.submission)
    );
  } catch {
    return [];
  }
}

function normalizeStructuredSubmission(
  value: unknown
): Extract<AssessmentResponseSubmission, { readonly kind: "structured" }> | null {
  if (!isRecord(value) || value.kind !== "structured") return null;
  const fields: Record<string, AssessmentStructuredFieldSubmission> = {};
  if (isRecord(value.fields)) {
    for (const [fieldId, raw] of Object.entries(value.fields)) {
      if (!isRecord(raw)) continue;
      if (raw.kind === "numeric") {
        fields[fieldId] = Object.freeze({
          kind: "numeric",
          value: typeof raw.value === "number" && Number.isFinite(raw.value) ? raw.value : Number.NaN,
          ...(typeof raw.unit === "string" ? { unit: raw.unit } : {})
        });
      } else if (raw.kind === "symbolic") {
        fields[fieldId] = Object.freeze({
          kind: "symbolic",
          expression: typeof raw.expression === "string" ? raw.expression : ""
        });
      } else if (raw.kind === "selection") {
        fields[fieldId] = Object.freeze({
          kind: "selection",
          optionId: typeof raw.optionId === "string" ? raw.optionId : ""
        });
      }
    }
  }
  return Object.freeze({ kind: "structured", fields: Object.freeze(fields) });
}

export function restorePersistedAssessmentAttempt(
  question: AssessmentQuestion,
  value: unknown
): PersistedAssessmentAttempt | null {
  if (!isRecord(value) ||
      value.version !== 1 ||
      value.questionId !== question.id ||
      typeof value.submittedAt !== "number" ||
      !Number.isFinite(value.submittedAt) ||
      value.submittedAt < 0 ||
      question.response.kind !== "structured") {
    return null;
  }
  const submission = normalizeStructuredSubmission(value.submission);
  if (!submission) return null;
  const hasStructuredFieldContainer = isRecord(value.submission) && isRecord(value.submission.fields);
  return Object.freeze({
    version: 1,
    questionId: question.id,
    submittedAt: value.submittedAt,
    submission,
    evaluation: evaluateAssessmentResponse(
      question,
      hasStructuredFieldContainer ? submission : value.submission
    )
  });
}

export function persistAssessmentAttempt(attempt: PersistedAssessmentAttempt): boolean {
  try {
    const attempts = readAttempts();
    attempts.push(attempt);
    globalThis.localStorage?.setItem(
      EVIDENCE_STORAGE_KEY,
      JSON.stringify(attempts)
    );
    return true;
  } catch {
    return false;
  }
}

export function restoreLatestPersistedAssessmentAttempt(question: AssessmentQuestion): PersistedAssessmentAttempt | null {
  const attempts = readAttempts();
  for (let index = attempts.length - 1; index >= 0; index--) {
    const attempt = restorePersistedAssessmentAttempt(question, attempts[index]);
    if (attempt) return attempt;
  }
  return null;
}

function readDrafts(): unknown[] {
  try {
    const raw = globalThis.localStorage?.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is Record<string, unknown> =>
      isRecord(value) && value.version === 1 &&
      typeof value.questionId === "string" && typeof value.activityId === "string" &&
      typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt) &&
      isRecord(value.submission)
    ).slice(-MAX_STORED_DRAFTS);
  } catch { return []; }
}
function latestDraft(question: AssessmentQuestion, activityId: string): PersistedAssessmentDraft | null {
  const drafts = readDrafts();
  for (let index = drafts.length - 1; index >= 0; index--) {
    const value = drafts[index];
    if (!isRecord(value) || value.version !== 1 || value.questionId !== question.id ||
        value.activityId !== activityId || typeof value.updatedAt !== "number" ||
        !Number.isFinite(value.updatedAt)) continue;
    const submission = normalizeStructuredSubmission(value.submission);
    if (submission) return { version: 1, questionId: question.id, activityId, updatedAt: value.updatedAt, submission };
  }
  return null;
}
function persistDraft(
  questionId: string,
  activityId: string,
  submission: Extract<AssessmentResponseSubmission, { readonly kind: "structured" }>
): boolean {
  try {
    const drafts = readDrafts().filter(value =>
      !isRecord(value) || value.questionId !== questionId || value.activityId !== activityId
    );
    drafts.push({ version: 1, questionId, activityId, updatedAt: Date.now(), submission } satisfies PersistedAssessmentDraft);
    globalThis.localStorage?.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts.slice(-MAX_STORED_DRAFTS)));
    return true;
  } catch { return false; }
}
function clearDraft(questionId: string, activityId: string): void {
  try {
    const drafts = readDrafts().filter(value =>
      !isRecord(value) || value.questionId !== questionId || value.activityId !== activityId
    );
    globalThis.localStorage?.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Submitted evidence remains valid even if draft cleanup fails.
  }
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

function renderMath(root: HTMLElement): void {
  const renderer = (window as unknown as {
    renderMathInElement?: (
      target: HTMLElement,
      options: {
        delimiters: readonly { left: string; right: string; display: boolean }[];
        throwOnError: boolean;
      }
    ) => void;
  }).renderMathInElement;
  if (typeof renderer !== "function") return;
  renderer(root, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false }
    ],
    throwOnError: false
  });
}

function savedFieldSubmission(
  submission: AssessmentResponseSubmission | null,
  fieldId: string
): AssessmentStructuredFieldSubmission | null {
  if (submission?.kind !== "structured") return null;
  const value = submission.fields[fieldId];
  if (value?.kind === "numeric" && !Number.isFinite(value.value)) return null;
  return value ?? null;
}

interface EvaluationRenderOptions {
  readonly submission: AssessmentResponseSubmission | null;
  readonly wrongAttemptCount: number;
  readonly workedExampleShown: boolean;
  readonly showWorkedExample: boolean;
  readonly focusFeedback: boolean;
  readonly onRetry: () => void;
  readonly onWorkedExample: () => void;
  readonly onMoveOn: () => void;
}

function workedExampleFor(
  question: AssessmentQuestion,
  show: boolean
): WrongAnswerWorkedExample | null {
  if (!show) return null;
  return {
    assumptions: question.premise.assumptions.filter(value => typeof value === "string" && value.trim().length > 0),
    steps: question.solution.steps.map((step, index) => ({
      label: `Step ${index + 1}`,
      explanation: step.explanation
    }))
  };
}

function renderEvaluation(
  target: HTMLElement,
  question: AssessmentQuestion,
  evaluation: AssessmentResponseEvaluation,
  saved: boolean,
  options: EvaluationRenderOptions
): void {
  target.replaceChildren();
  const summary = element("p", "structured-assessment-summary");
  summary.dataset.status = evaluation.status;
  if (evaluation.score !== null) {
    const percentage = Math.round(evaluation.score * 100);
    summary.textContent = evaluation.status === "correct"
      ? "All response fields correct."
      : evaluation.status === "partial"
        ? "Partial credit: " + percentage + "% of the required response fields are correct."
        : percentage + "% of the required response fields are correct.";
  } else {
    summary.textContent = evaluation.feedback;
  }
  target.append(summary);

  if (evaluation.fieldResults && question.response.kind === "structured") {
    const resultById = new Map(evaluation.fieldResults.map(result => [result.fieldId, result]));
    const list = element("ul", "structured-assessment-results");
    for (const field of question.response.fields) {
      const result = resultById.get(field.id);
      if (!result) continue;
      const item = element("li", "structured-assessment-result");
      item.dataset.status = result.status;
      const label = element("strong", undefined, field.label);
      const feedback = element("span", undefined, result.feedback);
      item.append(label, feedback);
      list.append(item);
    }
    target.append(list);
  }

  const wrongAnswer = buildWrongAnswerFeedback(question, evaluation, options.submission);
  if (wrongAnswer) {
    const panel = renderWrongAnswerPanel({
      document: target.ownerDocument,
      feedback: wrongAnswer,
      context: {
        wrongAttemptCount: options.wrongAttemptCount,
        workedExampleShown: options.workedExampleShown,
        workedExampleFrequency: loadStudySupportSettings().workedExampleFrequency
      },
      workedExample: workedExampleFor(question, options.showWorkedExample),
      onRetry: options.onRetry,
      onWorkedExample: options.onWorkedExample,
      onMoveOn: options.onMoveOn
    });
    target.append(panel.element);
    if (options.focusFeedback) panel.element.focus();
  }

  const persistence = element(
    "p",
    "structured-assessment-persistence",
    saved ? "Attempt saved on this device." : "This attempt could not be saved locally."
  );
  target.append(persistence);
}

export function renderStructuredAssessmentView(
  view: HTMLElement,
  question: AssessmentQuestion,
  topicReference: unknown = null,
  currentApplicationId: string | null = null,
  activityId: string | null = null,
  unitClickProblem: UnitClickProblem | null = null
): void {
  if (question.kind !== "structured-multi-step" || question.response.kind !== "structured") {
    throw new TypeError("The structured assessment view requires a structured multi-step question.");
  }
  const testMode = isTestSupportDisabled(document);
  applyHintTimingAvailability(document, false);

  const response: StructuredResponseSpec = question.response;
  const previous = restoreLatestPersistedAssessmentAttempt(question);
  const draftActivityId = activityId ?? question.id;
  const draft = latestDraft(question, draftActivityId);
  const useDraft = Boolean(draft && (!previous || draft.updatedAt > previous.submittedAt));
  const restoredSubmission = useDraft ? draft?.submission ?? null : previous?.submission ?? null;
  const title = view.querySelector<HTMLElement>("#p-title");
  const statement = view.querySelector<HTMLElement>("#p-statement");
  const section = view.querySelector<HTMLElement>(".solution-section");
  const banner = view.querySelector<HTMLElement>("#distractor-banner");
  if (!section || !statement) throw new Error("The problem view is missing its assessment mount points.");

  if (title) title.textContent = "Structured multi-step problem";
  // The shared statement compiler emits trusted semantic HTML (paragraphs,
  // interactive quantity/unit spans, and math tokens). Preserve it so structured
  // assessments render the same learner-facing statement as Problem view.
  statement.innerHTML = question.prompt.stem;
  for (const context of question.prompt.context) {
    statement.append(element("p", "structured-assessment-context", context));
  }
  attachUnitClicks(unitClickProblem, statement);
  let referenceSlot = view.querySelector<HTMLElement>("#p-topic-reference");
  if (topicReference !== null) {
    if (!referenceSlot) {
      referenceSlot = document.createElement("div");
      referenceSlot.id = "p-topic-reference";
      statement.after(referenceSlot);
    }
    renderTopicReferencePanel(referenceSlot, topicReference, currentApplicationId);
  } else {
    referenceSlot?.replaceChildren();
  }
  // Spatial context is mounted by the study-problem orchestrator; this view
  // intentionally replaces the statement and response flow without clearing it.

  const solutionTitle = section.querySelector<HTMLElement>(".solution-title");
  const toggle = section.querySelector<HTMLButtonElement>("#btn-toggle-all");
  if (solutionTitle) solutionTitle.textContent = "Complete each derived quantity";
  if (toggle) toggle.hidden = true;
  if (banner) banner.hidden = true;

  const flow = section.querySelector<HTMLElement>("#p-solution-flow");
  if (!flow) throw new Error("The problem view is missing its response field container.");
  flow.replaceChildren();

  const instructions = element("ul", "structured-assessment-instructions");
  for (const instruction of question.prompt.instructions) {
    instructions.append(element("li", undefined, instruction));
  }
  flow.append(instructions);

  if (question.premise.assumptions.length > 0) {
    const assumptions = element("details", "structured-assessment-assumptions");
    assumptions.append(element("summary", undefined, "Assumptions"));
    const list = element("ul");
    for (const assumption of question.premise.assumptions) {
      list.append(element("li", undefined, assumption));
    }
    assumptions.append(list);
    flow.append(assumptions);
  }

  const form = element("form", "structured-assessment-form");
  form.noValidate = true;
  form.dataset.questionId = question.id;
  form.dataset.activityId = draftActivityId;
  const controls: FieldControls[] = [];
  for (const field of response.fields) {
    const fieldset = element("fieldset", "structured-assessment-field");
    fieldset.dataset.fieldId = field.id;
    if (field.response.kind === "numeric") {
      fieldset.dataset.targetQuantityId = field.response.targetQuantityId;
    }
    const legend = element("legend", undefined, field.label);
    fieldset.append(legend);

    const saved = savedFieldSubmission(restoredSubmission, field.id);
    const valueInput = element("input", "structured-assessment-value");
    valueInput.id = "assessment-" + field.id;
    valueInput.required = true;
    valueInput.autocomplete = "off";
    let unitInput: HTMLInputElement | undefined;

    if (field.response.kind === "numeric") {
      valueInput.type = "number";
      valueInput.step = "any";
      valueInput.inputMode = "decimal";
      valueInput.setAttribute("enterkeyhint", "done");
      valueInput.setAttribute("aria-label", field.label + " value");
      if (saved?.kind === "numeric") valueInput.value = String(saved.value);
      unitInput = element("input", "structured-assessment-unit");
      unitInput.type = "text";
      unitInput.autocomplete = "off";
      unitInput.value = saved?.kind === "numeric" ? saved.unit ?? field.response.unit : field.response.unit;
      unitInput.setAttribute("aria-label", field.label + " unit");
      const inputs = element("div", "structured-assessment-inputs");
      inputs.append(valueInput, unitInput);
      fieldset.append(inputs);
    } else if (field.response.kind === "symbolic") {
      valueInput.type = "text";
      valueInput.placeholder = field.response.canonicalExpression;
      valueInput.setAttribute("aria-label", field.label);
      if (saved?.kind === "symbolic") valueInput.value = saved.expression;
      fieldset.append(valueInput);
    } else {
      const select = element("select", "structured-assessment-selection");
      select.id = "assessment-" + field.id;
      select.required = true;
      select.setAttribute("aria-label", field.label);
      const placeholder = element("option", undefined, "Choose an option");
      placeholder.value = "";
      select.append(placeholder);
      for (const option of field.response.options) {
        const item = element("option", undefined, option.label);
        item.value = option.id;
        select.append(item);
      }
      if (saved?.kind === "selection") select.value = saved.optionId;
      controls.push({ fieldId: field.id, valueInput: select });
      fieldset.append(select);
      form.append(fieldset);
      continue;
    }

    controls.push({
      fieldId: field.id,
      valueInput,
      ...(unitInput ? { unitInput } : {})
    });
    form.append(fieldset);
  }

  const collectSubmission = (): Extract<AssessmentResponseSubmission, { readonly kind: "structured" }> => {
    const fields: Record<string, AssessmentStructuredFieldSubmission> = {};
    for (const field of response.fields) {
      const control = controls.find(item => item.fieldId === field.id);
      if (!control) continue;
      if (field.response.kind === "numeric") {
        const raw = control.valueInput.value.trim();
        const unit = control.unitInput?.value.trim() ?? "";
        fields[field.id] = {
          kind: "numeric",
          value: raw.length > 0 ? Number(raw) : Number.NaN,
          ...(unit.length > 0 ? { unit } : {})
        };
      } else if (field.response.kind === "symbolic") {
        fields[field.id] = { kind: "symbolic", expression: control.valueInput.value };
      } else {
        fields[field.id] = { kind: "selection", optionId: control.valueInput.value };
      }
    }
    return { kind: "structured", fields };
  };
  const saveDraft = () => { persistDraft(question.id, draftActivityId, collectSubmission()); };
  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);
  const submit = element("button", "btn structured-assessment-submit", "Check steps");
  submit.type = "submit";
  form.append(submit);
  const feedback = element("section", "structured-assessment-feedback");
  feedback.setAttribute("aria-live", "polite");
  feedback.setAttribute("aria-atomic", "true");
  feedback.tabIndex = -1;
  form.append(feedback);

  let wrongAttemptCount = 0;
  let workedExampleShown = false;
  let showWorkedExample = false;
  let latestEvaluation: AssessmentResponseEvaluation | null = null;
  let latestSubmission: AssessmentResponseSubmission | null = null;
  let latestSaved = false;

  const applyEvaluationState = (evaluation: AssessmentResponseEvaluation): void => {
    for (const control of controls) {
      const result = evaluation.fieldResults?.find(item => item.fieldId === control.fieldId);
      control.valueInput.classList.toggle("state-correct", result?.status === "correct");
      control.valueInput.classList.toggle("state-wrong", result?.status === "incorrect");
      control.valueInput.classList.toggle("state-partial", result?.status === "invalid");
    }
  };

  function renderLatestEvaluation(focusFeedback: boolean): void {
    if (!latestEvaluation) return;
    renderEvaluation(feedback, question, latestEvaluation, latestSaved, {
      submission: latestSubmission,
      wrongAttemptCount,
      workedExampleShown,
      showWorkedExample,
      focusFeedback,
      onRetry: () => {
        showWorkedExample = false;
        feedback.replaceChildren();
        for (const control of controls) {
          control.valueInput.classList.remove("state-correct", "state-wrong", "state-partial");
        }
        controls[0]?.valueInput.focus();
      },
      onWorkedExample: () => {
        workedExampleShown = true;
        showWorkedExample = true;
        const selfExplanation = document.querySelector<HTMLDetailsElement>(".study-self-explanation");
        if (selfExplanation) selfExplanation.open = true;
        renderLatestEvaluation(true);
      },
      onMoveOn: () => {
        view.dispatchEvent(new CustomEvent("bsme:study-move-on", {
          bubbles: true,
          detail: { activityId: draftActivityId }
        }));
      }
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const submission = collectSubmission();
    const evaluation = evaluateAssessmentResponse(question, submission);
    const attempt: PersistedAssessmentAttempt = {
      version: 1,
      questionId: question.id,
      submittedAt: Date.now(),
      submission,
      evaluation
    };
    const saved = persistAssessmentAttempt(attempt);
    if (saved) clearDraft(question.id, draftActivityId);
    latestEvaluation = evaluation;
    latestSubmission = submission;
    latestSaved = saved;
    const isWrong = evaluation.status === "incorrect" || evaluation.status === "partial" ||
      Boolean(evaluation.fieldResults?.some(result => result.status === "incorrect"));
    if (testMode) {
      wrongAttemptCount = 0;
      workedExampleShown = false;
      showWorkedExample = false;
      applyHintTimingAvailability(document, false);
      feedback.className = "structured-assessment-feedback";
      feedback.replaceChildren(element(
        "p",
        "structured-assessment-test-note",
        "Answer recorded. Results appear at the end of the Test."
      ));
      view.dispatchEvent(new CustomEvent("bsme:assessment-evidence-changed", {
        bubbles: true,
        detail: { questionId: question.id, activityId: draftActivityId, evaluation, saved, testMode: true }
      }));
      return;
    }
    if (isWrong) {
      wrongAttemptCount += 1;
      showWorkedExample = false;
    } else {
      wrongAttemptCount = 0;
      workedExampleShown = false;
      showWorkedExample = false;
    }
    applyHintTimingAvailability(document, isWrong || wrongAttemptCount > 0);
    renderLatestEvaluation(isWrong);
    applyEvaluationState(evaluation);
    view.dispatchEvent(new CustomEvent("bsme:assessment-evidence-changed", {
      bubbles: true,
      detail: { questionId: question.id, activityId: draftActivityId, evaluation, saved }
    }));
  });

  if (previous && !useDraft && !testMode) {
    latestEvaluation = previous.evaluation;
    latestSubmission = previous.submission;
    latestSaved = true;
    const isWrong = previous.evaluation.status === "incorrect" || previous.evaluation.status === "partial" ||
      Boolean(previous.evaluation.fieldResults?.some(result => result.status === "incorrect"));
    wrongAttemptCount = isWrong ? 1 : 0;
    applyHintTimingAvailability(document, isWrong);
    renderLatestEvaluation(false);
    applyEvaluationState(previous.evaluation);
  }
  flow.append(form);
  renderMath(statement);
}
