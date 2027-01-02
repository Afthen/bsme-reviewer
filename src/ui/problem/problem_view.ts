/**
 * src/ui/problem/problem_view.js
 * Interactive problem presenter with adaptive relative error checks.
 * Cognitive fading architecture:
 * - Faded steps are literally hidden from solution steps.
 * - Active steps strictly match the goals listed in "Determine: (1)... (N)".
 * - Intermediate synthesis is required from the learner; ancestor equations
 *   are reinforced upon correct submission and penalized upon failure.
 */

import type { VariableMetadata, VariableDatabase } from "@cas/algebra.js";
import type { EquationEntityLike } from "@core/knowledge/equation.js";
import type { DerivationDefinition } from "@core/knowledge/relation_builder.js";
import type { ProblemStep, GeneratedProblem, ProblemSystem, LearnerDerivation } from "@core/problem/problem_types.js";
import type { ParsedAnswerInput } from "@core/assessment/numeric_answer_input.js";
import type { AlignedDerivationResult } from "@core/knowledge/derivation.js";
import type { MeasurementSource } from "@mastery/types.js";
import { createOcticon } from "@ui/octicons.js";
import { buildAlignedDerivationWithAnalysis } from "@core/knowledge/derivation.js";
import { renderEquationDerivation, renderSolutionDerivationLayers } from "@ui/equations/equation_derivation_view.js";
import { buildSolutionDerivationLayers } from "@core/knowledge/solution_derivation.js";
import { targetLabel, fmtSigFig, displayFloorOk } from "@core/physics/dimensions.js";
import { unitToTex, getRegisteredUnitReferences, getUnitAtomBag, parseUnitToSemanticAST, convertUnitValue, isCanonicalScaleFactor } from "@cas/units/index.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";
import { createProblemMeasurementEventId } from "@core/problem/problem_session.js";
import { parseAnswerInput } from "@core/assessment/numeric_answer_input.js";
export { parseAnswerInput };
import {
  recordAttempt, penalizeAncestors, reinforceAncestors,
  NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER, NUMERIC_TOLERANCE_ABSOLUTE_FLOOR,
  WRONG_VARIABLE_CORRECT_UNIT_CREDIT, WRONG_VARIABLE_WRONG_UNIT_CREDIT,
  WRONG_VARIABLE_ROLE_SCALE_ANOTHER_REQUIRED, WRONG_VARIABLE_ROLE_SCALE_GIVEN,
  WRONG_VARIABLE_ROLE_SCALE_DAG_CONNECTED, EQUIVALENT_UNIT_PARTIAL_CREDIT,
  getUnitConversionFactorFlags, setUnitConversionFactorFlag
} from "@mastery/index.js";
import { attachTooltips } from "@ui/carousel_view.js";
import { attachUnitClicks } from "@ui/unit/unit_click_view.js";
import { MASTERY_CHANGED_EVENT } from "@ui/mastery/mastery_events.js";
import { renderSpatialModel } from "@ui/spatial/spatial_scene_view.js";
import { renderSpatialSvg } from "@ui/spatial/spatial_svg_renderer.js";
import { renderTopicReferencePanel } from "@ui/topic/topic_reference_view.js";
import {
  findLearnerAvailableDerivation,
  getInferablePrerequisiteChain,
  getLearnerVisibleEquationDerivation,
  projectLearnerKnowledge
} from "@core/study/learner_knowledge.js";
import { renderWrongAnswerPanel } from "@ui/study/wrong_answer_view.js";
import { applyHintTimingAvailability, isTestSupportDisabled } from "@ui/study/study_support_controls.js";
import { loadStudySupportSettings } from "@core/study/study_preferences.js";


type ProblemVariableMetadata = VariableMetadata & {
  readonly isConstant?: boolean;
  readonly isInteger?: boolean;
  readonly tolerance?: number;
};
type ProblemVariableDatabase = Readonly<Record<string, ProblemVariableMetadata | undefined>>;
interface ProblemViewStep extends ProblemStep {
  readonly expectedVal: number;
  isFaded?: boolean;
  isAnswered?: boolean;
  isRevealed?: boolean;
  isInferred?: boolean;
  openedBy?: "automatic" | "manual";
  userVal?: number;
  draftValue?: string;
  draftStatus?: "partial" | "wrong";
  draftFeedback?: string;
  wrongAttempts?: number;
  partialAttempts?: number;
  partialCredit?: number;
  systemEqIds?: readonly string[];
  fadedAncestorEqIds?: readonly string[];
  fadedAncestorFeedback?: readonly (string | { readonly id?: string; readonly masteryId?: string; readonly weight?: number })[];
  _pendingPrerequisiteInference?: boolean;
};
type ProblemSystemView = ProblemSystem & {
  readonly sys?: string;
  readonly _u?: Readonly<Record<string, string>>;
  readonly _displaySymbols?: Readonly<Record<string, string>>;
  readonly _displayNames?: Readonly<Record<string, string>>;
};
type ProblemMeasurementEvent = {
  readonly eventId: string;
  readonly targets: readonly string[];
  readonly success: boolean;
  readonly partial?: boolean;
  readonly topicScope: string;
  readonly source: MeasurementSource;
  readonly diagnostic?: unknown;
};
type ProblemSpatialView =
  | ({ readonly kind: "projection-layout" } & Parameters<typeof renderSpatialSvg>[0])
  | { readonly kind: "legacy-model"; readonly model: Parameters<typeof renderSpatialModel>[0] };
interface ProblemViewModel extends GeneratedProblem {
  readonly title: string;
  readonly topicId: string;
  readonly statement: string;
  solution: ProblemViewStep[];
  readonly allSteps?: readonly ProblemViewStep[];
  readonly varsDb: ProblemVariableDatabase;
  readonly system: ProblemSystemView;
  readonly sciVars?: ReadonlySet<string>;
  readonly distractors?: readonly string[];
  readonly versionNote?: string;
  _pendingMeasurementEvents?: ProblemMeasurementEvent[];
  _masteryFeedbackIds?: Set<string>;
  spatialView?: ProblemSpatialView;
}
type AncestorFeedback = string | { readonly id?: string; readonly masteryId?: string; readonly weight?: number };
type ConversionFlagContext = {
  readonly equationId: string;
  readonly targetVar: string;
  readonly targetUnit: string;
  readonly systemMode: string;
  readonly unitFrame: Readonly<Record<string, string>>;
};
type VariableAnswerResult =
  | { readonly status: "correct-variable"; readonly variable: string }
  | { readonly status: "wrong-variable"; readonly variable: string; readonly role: "another-required" | "given" | "dag-connected"; readonly unitClass: "correct" | "equivalent-unit"; readonly credit: number };
type UnitConversionFlag = ReturnType<typeof getUnitConversionFactorFlags>[number];
type MeasurementOptions = { readonly targets: readonly string[]; readonly success: boolean; readonly partial?: boolean; readonly source?: MeasurementSource; readonly diagnostic?: unknown; readonly fingerprint?: unknown };

export const PROBLEM_SESSION_CHANGED_EVENT = "bsme:problem-session-changed";

// Alternative equation choices belong only to the live view, never to saved problem data.
const sessionDerivationOverrides = new WeakMap<ProblemViewStep, LearnerDerivation>();
const sessionAvoidedFactors = new WeakMap<ProblemViewStep, UnitConversionFlag[]>();

function notifyProblemSessionChanged() {
  const detail = { persisted: true };
  document.dispatchEvent(new CustomEvent(PROBLEM_SESSION_CHANGED_EVENT, { detail }));
  return detail.persisted === true;
}

function stepMasteryTargets(step: ProblemViewStep, includeConstants: boolean, activeProblem: ProblemViewModel) {
  const targets = Array.isArray(step.systemEqIds) && step.systemEqIds.length
    ? [...step.systemEqIds]
    : [step.masteryId || step.eqId || step.id];
  if (targets.some(target => typeof target !== "string" || !target.trim())) {
    throw new TypeError("A measured problem step requires canonical mastery identities.");
  }
  if (includeConstants) {
    for (const nodeKey of step.nodes || []) {
      const meta = activeProblem.varsDb?.[nodeKey] || CONSTANTS_DB[nodeKey as keyof typeof CONSTANTS_DB];
      if (meta?.isConstant) targets.push(`const_${nodeKey}`);
    }
  }
  return [...new Set(targets)];
}

function replayPendingMeasurementEvents(activeProblem: ProblemViewModel) {
  const pending = Array.isArray(activeProblem?._pendingMeasurementEvents)
    ? activeProblem._pendingMeasurementEvents
    : [];
  for (const event of [...pending]) {
    try {
      for (const target of event.targets) {
        recordAttempt(target, event.success, null, {
          eventId: event.eventId,
          partial: event.partial === true,
          measurement: {
            source: event.source,
            diagnostic: event.diagnostic
          }
        });
      }
      activeProblem._pendingMeasurementEvents =
        pending.filter(item => item.eventId !== event.eventId);
      notifyProblemSessionChanged();
    } catch (error) {
      console.error("Pending mastery measurement could not be replayed:", error);
      break;
    }
  }
}

function recordProblemMeasurement(activeProblem: ProblemViewModel, step: ProblemViewStep, stepIndex: number, {
  targets,
  success,
  partial = false,
  source = "direct-numerical",
  diagnostic = null,
  fingerprint = source
}: MeasurementOptions): boolean {
  const eventId = createProblemMeasurementEventId(
    activeProblem, step, stepIndex, source, fingerprint
  );
  if (!Array.isArray(activeProblem._pendingMeasurementEvents)) {
    activeProblem._pendingMeasurementEvents = [];
  }
  activeProblem._pendingMeasurementEvents.push({
    eventId,
    targets,
    success: Boolean(success),
    partial: Boolean(partial),
    topicScope: activeProblem.topicId || "common",
    source,
    diagnostic
  });
  if (!notifyProblemSessionChanged()) {
    activeProblem._pendingMeasurementEvents =
      activeProblem._pendingMeasurementEvents.filter(item => item.eventId !== eventId);
    console.error("Mastery evidence was not recorded because its pending identity could not be persisted.");
    return false;
  }
  replayPendingMeasurementEvents(activeProblem);
  return true;
}

function resolveMeta(varKey: string, varsDb: ProblemVariableDatabase = {}): ProblemVariableMetadata {
  return varsDb[varKey] || CONSTANTS_DB[varKey as keyof typeof CONSTANTS_DB] || { name: varKey, symbol: varKey, unit: "" };
}

// A faded prerequisite can support a real transfer-of-learning observation,
// but it should only be counted once within a generated problem.
function applyAncestorFeedback(activeProblem: ProblemViewModel, ancestorFeedback: readonly AncestorFeedback[], success: boolean, topicScope: string, evidenceScale = 1) {
  if (!Array.isArray(ancestorFeedback) || ancestorFeedback.length === 0) return;
  if (!(activeProblem._masteryFeedbackIds instanceof Set)) {
    activeProblem._masteryFeedbackIds = new Set();
  }

  const byId = new Map();
  for (const entry of ancestorFeedback) {
    const id = typeof entry === "string" ? entry : (entry?.id || entry?.masteryId);
    if (!id) continue;
    const baseWeight = typeof entry === "string"
      ? 1
      : (Number.isFinite(entry.weight) ? Math.max(0, entry.weight) : 1);
    const weight = baseWeight * (success ? 1 : Math.max(0, evidenceScale));
    const prior = byId.get(id);
    if (!prior || weight > prior.weight) byId.set(id, { id, weight });
  }

  const feedbackIds = activeProblem._masteryFeedbackIds ?? new Set<string>();
  activeProblem._masteryFeedbackIds = feedbackIds;
  const unseen = [...byId.values()]
    .filter(entry => !feedbackIds.has(entry.id));
  unseen.forEach(entry => feedbackIds.add(entry.id));
  if (unseen.length === 0) return;

  if (success) reinforceAncestors(unseen, null);
  else penalizeAncestors(unseen, null);
}

function renderProblemCode(referenceSlot: HTMLElement, code: string | undefined, versionNote?: string): void {
  let codeSlot = document.getElementById("p-problem-code");
  if (!codeSlot) {
    codeSlot = document.createElement("div");
    codeSlot.id = "p-problem-code";
    codeSlot.className = "problem-code-line";
    referenceSlot.after(codeSlot);
  }
  codeSlot.replaceChildren();
  if (!code) return;
  const label = document.createElement("span");
  label.textContent = "Problem code: ";
  const codeText = document.createElement("code");
  codeText.id = "p-problem-code-text";
  codeText.textContent = code;
  codeText.style.userSelect = "all";
  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "btn problem-code-copy";
  copyButton.textContent = "Copy link";
  copyButton.setAttribute("aria-label", "Copy the link to this exact problem");
  copyButton.addEventListener("click", () => {
    const link = `${location.origin}${location.pathname}?problem=${encodeURIComponent(code)}`;
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (clipboard && typeof clipboard.writeText === "function") {
      void clipboard.writeText(link).then(() => {
        copyButton.textContent = "Link copied";
      }).catch(() => {
        copyButton.textContent = "Copy failed";
      });
    }
  });
  codeSlot.append(label, codeText, document.createTextNode(" "), copyButton);
  if (versionNote) {
    const note = document.createElement("div");
    note.className = "problem-code-note";
    note.textContent = versionNote;
    codeSlot.appendChild(note);
  }
}

export function renderProblemView(activeProblem: ProblemViewModel, relations: readonly EquationEntityLike[] = [], topicId = "spur_gears", equations: readonly EquationEntityLike[] = [], topicReference: unknown = null): void {
  if (!activeProblem) return;
  replayPendingMeasurementEvents(activeProblem);
  for (const [index, step] of activeProblem.solution.entries()) {
    if (!step._pendingPrerequisiteInference || !step.isAnswered || step.isRevealed) continue;
    const inferred = creditInferredPrerequisites(
      step, activeProblem, relations, activeProblem.topicId || "common"
    );
    if (inferred !== null) {
      delete step._pendingPrerequisiteInference;
      notifyProblemSessionChanged();
    }
  }

  const titleEl = document.getElementById("p-title");
  const statementEl = document.getElementById("p-statement");
  if (!titleEl || !statementEl) return;
  titleEl.textContent = activeProblem.title;
  statementEl.innerHTML = activeProblem.statement;
  let referenceSlot = document.getElementById("p-topic-reference");
  if (!referenceSlot) {
    referenceSlot = document.createElement("div");
    referenceSlot.id = "p-topic-reference";
    statementEl.after(referenceSlot);
  }
  if (!referenceSlot) return;
  const applicationReference = activeProblem.system.shaft_application;
  if (topicReference) {
    renderTopicReferencePanel(referenceSlot, topicReference, typeof applicationReference === "string" ? applicationReference : null);
  } else {
    referenceSlot.replaceChildren();
  }
  renderProblemCode(referenceSlot, activeProblem.problemCode, activeProblem.versionNote);
  const spatialSlot = document.getElementById("p-spatial-diagram");
  if (spatialSlot) {
    spatialSlot.replaceChildren();
    const spatialView = activeProblem.spatialView;
    if (spatialView?.kind === "projection-layout") {
      // A declared recursive view must render through its validated projection/layout pair;
      // renderer failure is surfaced rather than silently falling back to the legacy model.
      spatialSlot.appendChild(renderSpatialSvg(spatialView));
    } else if (spatialView?.kind === "legacy-model") {
      spatialSlot.appendChild(renderSpatialModel(spatialView.model));
    } else if (spatialView != null) {
      throw new TypeError("Unsupported spatial view kind.");
    }
  }

  const flowEl = document.getElementById("p-solution-flow");
  if (!flowEl) return;
  flowEl.innerHTML = "";

  // The faded steps are literally hidden from solution steps.
  // Only active (non-faded) steps are presented to the learner.
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  applyHintTimingAvailability(
    document,
    activeProblem.solution.some(step => (step.wrongAttempts ?? 0) > 0)
  );

  activeSteps.forEach((step, idx) => {
    const item = document.createElement("div");
    item.className = "solution-item";
    item.id = `step-item-${idx}`;

    const summary = document.createElement("div");
    summary.className = "solution-summary";

    const labelWrap = document.createElement("div");
    labelWrap.className = "step-label-wrap";
    const chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.appendChild(createOcticon("chevron-right"));

    const meta = resolveMeta(step.targetVar, activeProblem.varsDb);
    const unit = activeProblem.system._u?.[step.targetVar] || meta.unit || "";
    const symSpan = `<span class="interactive-var" data-var="${step.targetVar}">$${activeProblem.system._displaySymbols?.[step.targetVar] || meta.symbol || step.targetVar}$</span>`;
    const unitTex = unit && unit !== "dimless" && unit !== "ratio"
      ? unitToTex(unit, true, meta.dimension)
      : null;
    const labelText = targetLabel(activeProblem.system._displayNames?.[step.targetVar] || meta.name || step.targetVar, symSpan, unit, unitTex, step.targetVar);

    const targetSpan = document.createElement("span");
    targetSpan.innerHTML = `Step ${idx + 1}: ${labelText}`;

    labelWrap.appendChild(chevron);
    labelWrap.appendChild(targetSpan);

    const inputWrap = document.createElement("div");
    inputWrap.className = "step-input-wrap";
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.className = "step-ans-input";
    const requiredAnswerUnit = activeProblem.system._u?.[step.targetVar] || meta.unit || "";
    const requiresExplicitUnit = requiredAnswerUnit && !["dimless", "ratio"].includes(requiredAnswerUnit);
    input.placeholder = requiresExplicitUnit ? "Value in " + requiredAnswerUnit : "Enter value...";
    input.title = requiresExplicitUnit
      ? "Enter the answer in " + requiredAnswerUnit + ". Alternate units are not accepted."
      : "To label a different quantity, enter its symbol followed by = and the value.";
    if (requiresExplicitUnit) input.setAttribute("data-required-unit", requiredAnswerUnit);
    input.setAttribute("aria-label", "Answer for " + (activeProblem.system._displayNames?.[step.targetVar] || meta.name || step.targetVar)
      + (requiresExplicitUnit ? " in " + requiredAnswerUnit : ""));

    const isSciStep = Boolean(
      activeProblem.sciVars?.has(step.targetVar) ||
      (typeof step.expectedVal === "number" && step.expectedVal !== 0 && !displayFloorOk(step.expectedVal))
    );
    if (step.isAnswered) {
      input.value = step.userVal !== undefined
        ? String(step.userVal)
        : fmtSigFig(step.expectedVal, 6, false, { scientific: isSciStep });
      input.classList.add(step.isRevealed ? "state-revealed" : "state-correct");
      input.disabled = true;
      if (step.openedBy) item.classList.add("open");
    } else if (step.draftValue !== undefined) {
      input.value = String(step.draftValue);
      if (step.draftStatus === "wrong") input.classList.add("state-wrong");
      else if (step.draftStatus === "partial") input.classList.add("state-partial");
    }

    input.addEventListener("input", () => {
      step.draftValue = input.value;
      delete step.draftStatus;
      delete step.draftFeedback;
      input.classList.remove("state-partial", "state-wrong", "shake-trigger");
      input.parentElement?.querySelector(".answer-feedback")?.remove();
      input.removeAttribute("aria-describedby");
      notifyProblemSessionChanged();
    });

    input.enterKeyHint = "done";
    input.addEventListener("keydown", e => {
      if (e.isComposing || (e.key !== "Enter" && e.key !== "NumpadEnter")) return;
      e.preventDefault();
      checkStepAnswer(idx, input, activeProblem, relations, equations);
    });

    summary.addEventListener("click", e => {
      const target = e.target;
      if (target instanceof Element && (target === input || target.closest(".interactive-var, .interactive-unit"))) return;
      if (item.classList.contains("open")) {
        item.classList.remove("open");
        delete step.openedBy;
      } else if (!step.isAnswered) {
        revealStepAnswer(idx, input, activeProblem, relations, "manual", equations);
      } else {
        item?.classList.add("open");
        step.openedBy = "manual";
        refreshStepDerivations(activeProblem, relations, equations);
      }
      updateToggleAllButton(activeProblem);
    });

    inputWrap.appendChild(input);
    if (step.draftFeedback) {
      const feedback = document.createElement("span");
      feedback.className = "answer-feedback answer-feedback-partial";
      feedback.id = `answer-feedback-${idx}`;
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      feedback.textContent = step.draftFeedback;
      input.setAttribute("aria-describedby", feedback.id);
      inputWrap.appendChild(feedback);
    }
    summary.appendChild(labelWrap);
    summary.appendChild(inputWrap);

    const body = document.createElement("div");
    body.className = "solution-body";
    const mathDiv = document.createElement("div");
    mathDiv.className = "solution-math-display";
    mathDiv.id = `math-display-${idx}`;
    body.appendChild(mathDiv);

    item.appendChild(summary);
    item.appendChild(body);
    flowEl.appendChild(item);
  });

  refreshStepDerivations(activeProblem, relations, equations);
  renderDistractorBanner(activeProblem);
  updateToggleAllButton(activeProblem);

  const problemRoot = document.getElementById("view-problem");
  if (window.renderMathInElement && problemRoot) {
    window.renderMathInElement(problemRoot, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "[", right: "]", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }

  attachTooltips(activeProblem, relations);
  attachUnitClicks({
    system: { _displayNames: { ...activeProblem.system._displayNames }, _u: { ...activeProblem.system._u } },
    varsDb: Object.fromEntries(Object.entries(activeProblem.varsDb).filter((entry): entry is [string, ProblemVariableMetadata] => Boolean(entry[1])))
  });
}

function conversionFlagContext(activeProblem: ProblemViewModel, step: ProblemViewStep, derivation: ProblemStep | null | undefined): ConversionFlagContext {
  const targetVar = step.targetVar;
  const meta = resolveMeta(targetVar, activeProblem.varsDb);
  const unitFrame: Record<string, string> = Object.fromEntries(
    Object.entries(activeProblem.system?._u || {}).sort(([a], [b]) => a.localeCompare(b))
  );
  return {
    equationId: derivation?.id || step.eqId || step.id || "generated",
    targetVar,
    targetUnit: activeProblem.system?._u?.[targetVar] || meta.unit || "",
    systemMode: activeProblem.system?.sys || "SI",
    unitFrame
  };
}

function conversionFlagId(context: ConversionFlagContext, factorIndex: number, factorValue: number): string {
  return "unit-factor:" + JSON.stringify([
    context.equationId,
    context.targetVar,
    context.targetUnit,
    context.systemMode,
    Object.entries(context.unitFrame),
    factorIndex,
    Number(factorValue).toPrecision(12)
  ]);
}

function renderConversionFactorFeedback(
  body: HTMLElement,
  derivationResult: AlignedDerivationResult,
  step: ProblemViewStep,
  activeProblem: ProblemViewModel,
  derivation: ProblemStep,
  relations: readonly EquationEntityLike[],
  knownVariables: ReadonlySet<string>,
  equations: readonly EquationEntityLike[]
): void {
  body.querySelector(".conversion-factor-feedback")?.remove();
  const context = conversionFlagContext(activeProblem, step, derivation);
  const factors = (derivationResult.conversionScalars || [])
    .map((value, factorIndex) => ({ value, factorIndex }))
    .filter(({ value }) => Number.isFinite(value) && !isCanonicalScaleFactor(value));
  const currentFlags = getUnitConversionFactorFlags(context);
  const avoidedFlags = sessionAvoidedFactors.get(step) || [];

  const hasAlternateOverride = Boolean(sessionDerivationOverrides.get(step));
  if (factors.length === 0 && avoidedFlags.length === 0 && !hasAlternateOverride) return;

  const panel = document.createElement("section");
  panel.className = "conversion-factor-feedback";
  panel.setAttribute("aria-label", "Conversion factor feedback");

  if (factors.length > 0) {
    const heading = document.createElement("strong");
    heading.className = "conversion-factor-heading";
    heading.textContent = "Non-canonical conversion factors";
    panel.appendChild(heading);

    for (const factor of factors) {
      const id = conversionFlagId(context, factor.factorIndex, factor.value);
      const existing = currentFlags.find(flag => flag.id === id);
      const row = document.createElement("div");
      row.className = "conversion-factor-row";
      const value = document.createElement("span");
      value.className = "conversion-factor-value";
      value.textContent = "× " + Number(factor.value).toPrecision(6);
      const action = document.createElement("button");
      action.type = "button";
      action.className = "conversion-factor-action";
      action.textContent = existing ? "Unflag factor" : "Flag factor";
      action.setAttribute("aria-pressed", existing ? "true" : "false");
      action.addEventListener("click", () => {
        const saved = setUnitConversionFactorFlag({
          id,
          factorIndex: factor.factorIndex,
          factorValue: factor.value,
          context
        }, !existing);
        if (saved) refreshStepDerivations(activeProblem, relations, equations);
      });
      row.append(value, action);
      panel.appendChild(row);
    }
  }

  if (avoidedFlags.length > 0) {
    const note = document.createElement("p");
    note.className = "conversion-factor-note";
    note.textContent = "This alternative route was selected to avoid factors flagged on the previous route.";
    panel.appendChild(note);

    avoidedFlags.forEach(flag => {
      const row = document.createElement("div");
      row.className = "conversion-factor-row conversion-factor-avoided";
      const value = document.createElement("span");
      value.className = "conversion-factor-value";
      value.textContent = "Avoided factor × " + Number(flag.factorValue).toPrecision(6);
      const action = document.createElement("button");
      action.type = "button";
      action.className = "conversion-factor-action";
      action.textContent = "Unflag factor";
      action.addEventListener("click", () => {
        setUnitConversionFactorFlag(flag, false);
        sessionAvoidedFactors.set(step, avoidedFlags.filter(item => item.id !== flag.id));
        refreshStepDerivations(activeProblem, relations, equations);
      });
      row.append(value, action);
      panel.appendChild(row);
    });

  }
  if (hasAlternateOverride) {
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "conversion-factor-restore";
    restore.textContent = "Return to generated solution";
    restore.addEventListener("click", () => {
      sessionDerivationOverrides.delete(step);
      sessionAvoidedFactors.delete(step);
      refreshStepDerivations(activeProblem, relations, equations);
    });
    panel.appendChild(restore);
  }

  if (currentFlags.length > 0) {
    const findAnother = document.createElement("button");
    findAnother.type = "button";
    findAnother.className = "conversion-factor-find";
    findAnother.textContent = "Find another solution";
    findAnother.addEventListener("click", () => {
      const remembered = [...avoidedFlags, ...currentFlags]
        .filter((flag, index, all) => all.findIndex(item => item.id === flag.id) === index);
      const excludedValues = [...new Set(remembered.map(flag => flag.factorValue))];
      const excludedEquations = [
        context.equationId,
        ...remembered.map(flag => flag.context.equationId)
      ];
      const alternative = findLearnerAvailableDerivation({
        step,
        knownVariables,
        relations,
        varsDb: activeProblem.varsDb,
        system: activeProblem.system,
        excludedConversionFactors: excludedValues,
        excludedEquationIds: excludedEquations
      });
      panel.querySelector(".conversion-factor-status")?.remove();
      if (!alternative) {
        const status = document.createElement("p");
        status.className = "conversion-factor-status";
        status.setAttribute("role", "status");
        status.textContent = "No available equation path avoids all flagged factors in this unit frame.";
        panel.appendChild(status);
        return;
      }
      sessionDerivationOverrides.set(step, alternative);
      sessionAvoidedFactors.set(step, remembered);
      refreshStepDerivations(activeProblem, relations, equations);
    });
    panel.appendChild(findAnother);
  }

  body.appendChild(panel);
}

function refreshStepDerivations(activeProblem: ProblemViewModel, relations: readonly EquationEntityLike[], equations: readonly EquationEntityLike[] = relations): void {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const answeredVars = new Set(
    activeProblem.solution.filter(s => s.isAnswered).map(s => s.targetVar)
  );
  const knownVariables = new Set([...(activeProblem.givens || []), ...answeredVars]);
  const learnerSystem = projectLearnerKnowledge({
    system: activeProblem.system,
    varsDb: activeProblem.varsDb,
    knownVariables
  });

  const userOverrides: Record<string, number> = {};
  activeProblem.solution.forEach(s => {
    if (s.isAnswered && s.userVal !== undefined) {
      userOverrides[s.targetVar] = s.userVal;
    }
  });

  activeSteps.forEach((step, idx) => {
    const mathDiv = document.getElementById(`math-display-${idx}`);
    if (mathDiv) {
      const learnerDerivation = sessionDerivationOverrides.get(step) || findLearnerAvailableDerivation({
        step,
        knownVariables,
        relations,
        varsDb: activeProblem.varsDb,
        system: activeProblem.system
      });
      const selectedDerivation = learnerDerivation || step;
      const visibleEquationDerivation = getLearnerVisibleEquationDerivation(step, learnerDerivation);
      const body = mathDiv.parentElement;
      body?.querySelector(".equation-derivation")?.remove();
      body?.querySelector(".solution-derivation-layers")?.remove();
      body?.querySelector(".solution-derivation-instance-label")?.remove();
      body?.querySelector(".conversion-factor-feedback")?.remove();
      if (visibleEquationDerivation && body) {
        const graph = renderEquationDerivation(visibleEquationDerivation, equations);
        if (graph) body.insertBefore(graph, mathDiv);
      }

      const solutionLayers = buildSolutionDerivationLayers({
        step: selectedDerivation,
        derivation: visibleEquationDerivation,
        equations,
        relations,
        // The composer needs only the active unit-system selector. Learner
        // knowledge is supplied separately and never inferred from ground truth.
        system: activeProblem.system?.sys ? { sys: activeProblem.system.sys } : {},
        varsDb: activeProblem.varsDb,
        knownVariables
      });
      const instanceStep = solutionLayers?.instanceStep || {
        ...selectedDerivation,
        suppressTargetResultUntilKnown: true
      };
      if (solutionLayers && body) {
        const layersView = renderSolutionDerivationLayers(solutionLayers);
        if (layersView) body.insertBefore(layersView, mathDiv);
        const instanceLabel = document.createElement("h5");
        instanceLabel.className = "solution-derivation-instance-label";
        instanceLabel.textContent = "Instance";
        body.insertBefore(instanceLabel, mathDiv);
      }

      const derivationResult = buildAlignedDerivationWithAnalysis(
        instanceStep,
        learnerSystem,
        activeProblem.allSteps,
        activeProblem.varsDb,
        relations,
        answeredVars,
        activeProblem.givens,
        userOverrides
      );
      mathDiv.innerHTML = derivationResult.tex;
      if (body) {
        renderConversionFactorFeedback(
          body,
          derivationResult,
          step,
          activeProblem,
          selectedDerivation,
          relations,
          knownVariables,
          equations
        );
      }
    }
  });

  const solutionFlow = document.getElementById("p-solution-flow");
  if (window.renderMathInElement && solutionFlow) {
    window.renderMathInElement(solutionFlow, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "[", right: "]", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

export function isAnswerCorrect(value: number, expected: number, tolerance: number): boolean {
  return Number.isFinite(value) && Number.isFinite(expected) &&
    Number.isFinite(tolerance) && tolerance >= 0 &&
    Math.abs(value - expected) <= tolerance;
}

/**
 * Detect registered alternate-unit representations without exposing which
 * representation matched. Quantity-kind and dimensional checks stay in the
 * canonical unit converter.
 */
function sameDimensionMap(a: Readonly<Record<string, number>> = {}, b: Readonly<Record<string, number>> = {}): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every(key => Math.abs((a[key] || 0) - (b[key] || 0)) < 1e-12);
}

const compoundRatioCandidateCache = new Map();

function compoundRatioCandidates(targetUnit: string, references: ReturnType<typeof getRegisteredUnitReferences>): string[] {
  const cacheKey = String(targetUnit);
  if (compoundRatioCandidateCache.has(cacheKey)) return compoundRatioCandidateCache.get(cacheKey);
  const parts = String(targetUnit).split("/");
  if (parts.length !== 2) {
    compoundRatioCandidateCache.set(cacheKey, []);
    return [];
  }
  const numeratorUnit = parts[0];
  const denominatorUnit = parts[1];
  if (!numeratorUnit || !denominatorUnit) return [];
  let numeratorDimension: Readonly<Record<string, number>>;
  let denominatorDimension: Readonly<Record<string, number>>;
  try {
    numeratorDimension = getUnitAtomBag(numeratorUnit).dimMap;
    denominatorDimension = getUnitAtomBag(denominatorUnit).dimMap;
  } catch {
    return [];
  }

  const matchingUnits = (dimensionMap: Readonly<Record<string, number>>) => references.filter(reference => {
    if (!reference?.unit || reference.unit.includes("/")) return false;
    try {
      return sameDimensionMap(
        getUnitAtomBag(reference.unit, reference.dimension || undefined).dimMap,
        dimensionMap
      );
    } catch {
      return false;
    }
  });

  const numerators = matchingUnits(numeratorDimension);
  const denominators = matchingUnits(denominatorDimension);
  const candidates = new Set<string>();
  for (const numerator of numerators) {
    for (const denominator of denominators) {
      candidates.add(numerator.unit + "/" + denominator.unit);
    }
  }
  const result = [...candidates];
  compoundRatioCandidateCache.set(cacheKey, result);
  return result;
}

/** Canonical semantic identity of a registered unit frame, independent of aliases. */
function unitFrameSignature(unit: string, dimension?: string): string {
  const factors = parseUnitToSemanticAST(unit, dimension)
    .map(factor => ({ base: factor.base, prefix: factor.prefix || null, power: factor.power }))
    .sort((a, b) => a.base.localeCompare(b.base)
      || String(a.prefix).localeCompare(String(b.prefix))
      || a.power - b.power);
  const bag = getUnitAtomBag(unit, dimension);
  if (bag.isUnknown) throw new Error("Unknown unit frame: " + unit);
  return JSON.stringify({ factors, kind: bag.kind, quantityKind: bag.quantityKind });
}
/**
 * Classify numeric input against the required answer frame.
 * Dimensioned quantities require the requested registered unit frame explicitly.
 * The only alternate-frame warning is the dimensionless ratio/percentage bridge.
 */
export function classifyAnswer(value: number, expected: number, tolerance: number, targetUnit: string, dimension: string | undefined, submittedUnit = ""): "correct" | "incorrect" | "equivalent-unit" {
  if (!Number.isFinite(value) || !targetUnit) return "incorrect";

  const isPercentUnit = (unit: string) => unit === "%" || unit === "\\%";
  const isRatioUnit = (unit: string) => !unit || unit === "dimless" || unit === "ratio";
  const targetIsPercent = isPercentUnit(targetUnit);
  const targetIsRatio = isRatioUnit(targetUnit);
  let targetIsDimensionless = targetIsPercent || targetIsRatio;
  if (!targetIsDimensionless) {
    try {
      targetIsDimensionless = Object.keys(getUnitAtomBag(targetUnit, dimension).dimMap).length === 0;
    } catch {
      return "incorrect";
    }
  }

  // Ratio/percentage is a deliberate dimensionless representation exception.
  if (targetIsDimensionless && submittedUnit) {
    if (targetIsPercent && isRatioUnit(submittedUnit)) {
      return isAnswerCorrect(value * 100, expected, tolerance) ? "equivalent-unit" : "incorrect";
    }
    if (targetIsRatio && isPercentUnit(submittedUnit)) {
      return isAnswerCorrect(value / 100, expected, tolerance) ? "equivalent-unit" : "incorrect";
    }
  }

  if (!submittedUnit) {
    if (!targetIsDimensionless) return "incorrect";
    if (targetIsPercent && !isAnswerCorrect(value, expected, tolerance)
      && isAnswerCorrect(value * 100, expected, tolerance)) return "equivalent-unit";
    return isAnswerCorrect(value, expected, tolerance) ? "correct" : "incorrect";
  }

  // For dimensioned answers, representation identity is part of correctness.
  // Validate the submitted frame, but never convert an alternate frame into full credit.
  if (!targetIsDimensionless) {
    try {
      if (unitFrameSignature(submittedUnit, dimension) !== unitFrameSignature(targetUnit, dimension)) return "incorrect";
      convertUnitValue(value, submittedUnit, targetUnit, dimension);
      return isAnswerCorrect(value, expected, tolerance) ? "correct" : "incorrect";
    } catch {
      return "incorrect";
    }
  }

  // A dimensionless target may still be represented by an explicitly registered
  // dimensionless unit. Exact target-frame values are correct; other units fail.
  try {
    if (unitFrameSignature(submittedUnit, dimension) !== unitFrameSignature(targetUnit, dimension)) return "incorrect";
    convertUnitValue(value, submittedUnit, targetUnit, dimension);
    return isAnswerCorrect(value, expected, tolerance) ? "correct" : "incorrect";
  } catch {
    return "incorrect";
  }
}

/**
 * Grade an explicitly named alternate variable without rewarding numerical
 * coincidence. The named variable must exist in this generated problem and
 * the submitted value/unit must match that variable's actual solved value.
 */
export function classifyVariableAnswer(parsed: ParsedAnswerInput, step: ProblemViewStep, problem: ProblemViewModel, tolerance: number): VariableAnswerResult | null {
  if (!parsed?.variable) return null;
  const token = parsed.variable.toLocaleLowerCase();
  const matches = Object.keys(problem.varsDb || {}).filter(key => {
    const meta = problem.varsDb[key] || {};
    const aliases = [key, meta.symbol, meta.name,
      problem.system._displaySymbols?.[key], problem.system._displayNames?.[key]
    ].filter(Boolean);
    return aliases.some(alias => String(alias).toLocaleLowerCase() === token);
  });
  if (matches.length !== 1) return null;
  const variable = matches[0];
  if (!variable) return null;
  if (variable === step.targetVar) return { status: "correct-variable", variable };
  const meta = problem.varsDb[variable] || {};
  const expectedValue = problem.system?.[variable];
  if (typeof expectedValue !== "number" || !Number.isFinite(expectedValue)) return null;

  // Only variables in the target's actual solver-DAG component are eligible.
  const connected = new Set([step.targetVar]);
  const relations = problem.solverRelations || [];
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const relation of relations) {
      const nodes = relation.nodes || [];
      if (!nodes.some(node => connected.has(node))) continue;
      for (const node of nodes) {
        if (!connected.has(node)) {
          connected.add(node);
          expanded = true;
        }
      }
    }
  }
  if (!connected.has(variable)) return null;
  const variableUnit = problem.system._u?.[variable] || meta.unit || "";
  const variableTolerance = meta.isInteger
    ? 0.5
    : typeof meta.tolerance === "number"
      ? meta.tolerance
      : expectedValue !== 0 && !displayFloorOk(expectedValue)
        ? NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER * Math.abs(expectedValue)
        : Math.max(NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER * Math.abs(expectedValue), NUMERIC_TOLERANCE_ABSOLUTE_FLOOR);
  const unitClass = classifyAnswer(
    parsed.value, expectedValue, variableTolerance,
    variableUnit || "dimless", meta.dimension, parsed.unit || ""
  );
  if (unitClass === "incorrect") return null;

  const required = new Set<string>((problem.solution || []).map(item => item.targetVar));
  const given = new Set<string>(problem.givens || []);
  const role = required.has(variable) ? "another-required"
    : given.has(variable) ? "given" : "dag-connected";
  const base = unitClass === "correct"
    ? WRONG_VARIABLE_CORRECT_UNIT_CREDIT
    : WRONG_VARIABLE_WRONG_UNIT_CREDIT;
  const roleScale = role === "another-required"
    ? WRONG_VARIABLE_ROLE_SCALE_ANOTHER_REQUIRED
    : role === "given"
      ? WRONG_VARIABLE_ROLE_SCALE_GIVEN
      : WRONG_VARIABLE_ROLE_SCALE_DAG_CONNECTED;
  return { status: "wrong-variable", variable, role, unitClass, credit: base * roleScale };
}

/** Close only application-opened solution steps; preserve student intent. */
export function closeAutomaticSolutionSteps(steps: ProblemViewStep[] = [], preserveIndex = -1): number[] {
  const closed: number[] = [];
  steps.forEach((step, index) => {
    if (index === preserveIndex || step?.openedBy !== "automatic") return;
    delete step.openedBy;
    closed.push(index);
  });
  return closed;
}

function creditInferredPrerequisites(step: ProblemViewStep, activeProblem: ProblemViewModel, relations: readonly EquationEntityLike[], topicScope: string): ProblemViewStep[] | null {
  const known = new Set<string>([
    ...(activeProblem.givens || []),
    ...(activeProblem.solution || []).filter(item => item.isAnswered).map(item => item.targetVar)
  ]);
  known.delete(step.targetVar);
  const inferredAncestors = getInferablePrerequisiteChain({
    step,
    allSteps: (activeProblem.solution || []).filter(item => !item.isFaded),
    knownVariables: known,
    relations,
    varsDb: activeProblem.varsDb,
    system: activeProblem.system
  });
  if (!inferredAncestors.length) return [];

  const visibleByIndex = new Map<number, ProblemViewStep>(
    activeProblem.solution.filter(item => item.stepIdx !== undefined && !item.isFaded).map(item => [item.stepIdx as number, item])
  );
  const inferred: ProblemViewStep[] = inferredAncestors
    .map(ancestor => ancestor.stepIdx === undefined ? undefined : visibleByIndex.get(ancestor.stepIdx))
    .filter((item): item is ProblemViewStep => Boolean(item && !item.isAnswered));

  for (const ancestor of inferred) {
    ancestor.isAnswered = true;
    ancestor.isInferred = true;
    ancestor.userVal = ancestor.expectedVal;
    delete ancestor.draftValue;
    delete ancestor.draftStatus;
    delete ancestor.draftFeedback;
    const inferredIndex = activeProblem.solution.indexOf(ancestor);
    const recorded = recordProblemMeasurement(activeProblem, ancestor, inferredIndex, {
      targets: stepMasteryTargets(ancestor, false, activeProblem),
      success: true,
      source: "inferred-prerequisite",
      fingerprint: "inferred"
    });
    if (!recorded) {
      ancestor.isAnswered = false;
      delete ancestor.isInferred;
      delete ancestor.userVal;
      return null;
    }
    applyAncestorFeedback(
      activeProblem,
      ancestor.fadedAncestorFeedback || ancestor.fadedAncestorEqIds || [],
      true,
      topicScope
    );
  }
  return inferred;
}

function checkStepAnswer(idx: number, inputEl: HTMLInputElement, activeProblem: ProblemViewModel, relations: readonly EquationEntityLike[], equations: readonly EquationEntityLike[] = relations): void {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const step = activeSteps[idx];
  if (!step) return;

  const raw = inputEl.value.trim();
  if (raw === "") return revealStepAnswer(idx, inputEl, activeProblem, relations, "automatic", equations);

  const topicScope = activeProblem.topicId || "common";

  const parsedAnswer = parseAnswerInput(raw);
  if (!parsedAnswer) return;
  const { value: val, unit: submittedUnit } = parsedAnswer;

  const meta = resolveMeta(step.targetVar, activeProblem.varsDb);
  const expected = step.expectedVal;
  let tol;

  if (meta.isInteger) {
    tol = 0.5;
  } else if (typeof meta.tolerance === "number") {
    tol = meta.tolerance;
  } else if (expected !== 0 && !displayFloorOk(expected)) {
    tol = NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER * Math.abs(expected);
  } else {
    tol = Math.max(NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER * Math.abs(expected), NUMERIC_TOLERANCE_ABSOLUTE_FLOOR);
  }

  const targetUnit = activeProblem.system._u?.[step.targetVar] || meta.unit || "";
  const answerClass = classifyAnswer(val, expected, tol, targetUnit, meta.dimension, submittedUnit);
  const variableResult = classifyVariableAnswer(parsedAnswer, step, activeProblem, tol);
  const isCorrect = answerClass === "correct" && (!parsedAnswer.variable || variableResult?.status === "correct-variable");
  const isEquivalentUnit = answerClass === "equivalent-unit" || variableResult?.status === "wrong-variable";
  inputEl.classList.remove("state-correct", "state-wrong", "state-partial", "shake-trigger");

  if (isCorrect) {
    inputEl.classList.add("state-correct");
    inputEl.disabled = true;
    const correctFeedback = document.createElement("span");
    correctFeedback.className = "answer-feedback answer-feedback-correct";
    correctFeedback.id = `answer-feedback-${idx}`;
    correctFeedback.setAttribute("role", "status");
    correctFeedback.setAttribute("aria-live", "polite");
    correctFeedback.textContent = "Correct: your value and unit match the required answer.";
    inputEl.parentElement?.querySelector(".answer-feedback")?.remove();
    inputEl.insertAdjacentElement("afterend", correctFeedback);
    inputEl.setAttribute("aria-describedby", correctFeedback.id);
    step.isAnswered = true;
    step.userVal = val;
    delete step.draftValue;
    delete step.draftStatus;
    delete step.draftFeedback;

    step._pendingPrerequisiteInference = true;
    recordProblemMeasurement(activeProblem, step, idx, {
      targets: stepMasteryTargets(step, true, activeProblem),
      success: true,
      source: "direct-numerical",
      fingerprint: raw
    });

    applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], true, topicScope);
    const inferredPrerequisites = creditInferredPrerequisites(
      step, activeProblem, relations, topicScope
    );
    if (inferredPrerequisites !== null) {
      delete step._pendingPrerequisiteInference;
      notifyProblemSessionChanged();
    }
    (inferredPrerequisites || []).forEach(inferred => {
      const inferredIndex = activeSteps.indexOf(inferred);
      const inferredInput = document.querySelector<HTMLInputElement>(`#step-item-${inferredIndex} .step-ans-input`);
      if (!inferredInput) return;
      const isSci = Boolean(activeProblem.sciVars?.has(inferred.targetVar));
      inferredInput.value = fmtSigFig(inferred.expectedVal, 6, false, { scientific: isSci });
      inferredInput.disabled = true;
      inferredInput.classList.remove("state-wrong", "state-partial", "shake-trigger");
      inferredInput.classList.add("state-correct");
      inferredInput.removeAttribute("aria-describedby");
      const feedback = document.createElement("span");
      feedback.className = "answer-feedback answer-feedback-inferred";
      feedback.id = `answer-feedback-inferred-${inferredIndex}`;
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      feedback.textContent = "Correct — this prerequisite is necessarily demonstrated by your result for the dependent step.";
      inferredInput.parentElement?.querySelector(".answer-feedback")?.remove();
      inferredInput.insertAdjacentElement("afterend", feedback);
      inferredInput.setAttribute("aria-describedby", feedback.id);
    });
    const item = document.getElementById(`step-item-${idx}`);
    if (step.openedBy !== "manual") {
      step.openedBy = "automatic";
      item?.classList.add("open");
    }
    for (const candidateIdx of closeAutomaticSolutionSteps(activeSteps, idx)) {
      document.getElementById(`step-item-${candidateIdx}`)?.classList.remove("open");
    }
  } else if (isEquivalentUnit) {
    step.draftValue = raw;
    step.draftStatus = "partial";
    step.partialAttempts = (step.partialAttempts || 0) + 1;
    inputEl.classList.add("state-partial");
    if (variableResult?.status === "wrong-variable") {
      step.partialCredit = variableResult.credit;
      const otherMeta = resolveMeta(variableResult.variable, activeProblem.varsDb);
      const roleLabel = variableResult.role === "another-required" ? "another required variable"
        : variableResult.role === "given" ? "a given in this problem"
        : "a related variable not used in this problem";
      const feedback = document.createElement("span");
      feedback.className = "answer-feedback answer-feedback-partial";
      feedback.id = `answer-feedback-${idx}`;
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      const unitNote = variableResult.unitClass === "equivalent-unit" ? " It also uses a different but compatible unit scale." : "";
      feedback.textContent = `That value matches ${otherMeta.name || variableResult.variable} (${roleLabel}), not ${meta.name || step.targetVar}.${unitNote} Partial credit: ${(variableResult.credit * 100).toFixed(1)}%.`;
      step.draftFeedback = feedback.textContent;
      inputEl.parentElement?.querySelector(".answer-feedback")?.remove();
      inputEl.insertAdjacentElement("afterend", feedback);
      inputEl.setAttribute("aria-describedby", feedback.id);
    } else {
      step.partialCredit = EQUIVALENT_UNIT_PARTIAL_CREDIT;
      inputEl.parentElement?.querySelector(".answer-feedback")?.remove();
      const feedback = document.createElement("span");
      feedback.className = "answer-feedback answer-feedback-partial";
      feedback.id = `answer-feedback-${idx}`;
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      feedback.textContent = `The value is correct after unit conversion, but the submitted unit scale differs from the requested unit. Partial credit: ${(EQUIVALENT_UNIT_PARTIAL_CREDIT * 100).toFixed(1)}%.`;
      step.draftFeedback = feedback.textContent;
      inputEl.insertAdjacentElement("afterend", feedback);
      inputEl.setAttribute("aria-describedby", feedback.id);
    }
    const diagnostics = [];
    if (variableResult?.status === "wrong-variable") {
      diagnostics.push({ code: "wrong-variable", role: variableResult.role });
    }
    if (answerClass === "equivalent-unit") diagnostics.push({ code: "equivalent-unit" });
    recordProblemMeasurement(activeProblem, step, idx, {
      targets: stepMasteryTargets(step, true, activeProblem),
      success: false,
      partial: true,
      source: "direct-numerical",
      diagnostic: diagnostics,
      fingerprint: raw
    });
    applyAncestorFeedback(
      activeProblem,
      step.fadedAncestorFeedback || step.fadedAncestorEqIds || [],
      false,
      topicScope,
      0.5
    );
  } else {
    step.draftValue = raw;
    step.draftStatus = "wrong";
    delete step.draftFeedback;
    step.wrongAttempts = (step.wrongAttempts ?? 0) + 1;
    applyHintTimingAvailability(document, true);
    if (isTestSupportDisabled(document)) {
      inputEl.parentElement?.querySelector(".answer-feedback")?.remove();
      const recorded = document.createElement("span");
      recorded.className = "answer-feedback answer-feedback-recorded";
      recorded.id = `answer-feedback-${idx}`;
      recorded.setAttribute("role", "status");
      recorded.setAttribute("aria-live", "polite");
      recorded.textContent = "Answer recorded. Results appear at the end of the Test.";
      inputEl.insertAdjacentElement("afterend", recorded);
      inputEl.setAttribute("aria-describedby", recorded.id);
      recordProblemMeasurement(activeProblem, step, idx, {
        targets: stepMasteryTargets(step, true, activeProblem),
        success: false,
        source: "direct-numerical",
        diagnostic: [{ code: "unknown" }],
        fingerprint: raw
      });
      applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], false, topicScope);
      refreshStepDerivations(activeProblem, relations, equations);
      renderDistractorBanner(activeProblem);
      notifyProblemSessionChanged();
      document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      updateToggleAllButton(activeProblem);
      return;
    }
    inputEl.classList.add("state-wrong", "shake-trigger");
    inputEl.parentElement?.querySelector(".answer-feedback")?.remove();
    const quantityName = meta.name || step.targetVar;
    const principle = typeof step.principle === "string" && step.principle.trim()
      ? step.principle.trim()
      : `the governing relation for ${quantityName}`;
    const explanation = `Your value for ${quantityName} does not match ${principle}. Check the given values, the calculation, and the units.`;
    let panel: ReturnType<typeof renderWrongAnswerPanel> | null = null;
    panel = renderWrongAnswerPanel({
      document,
      feedback: {
        fieldId: null,
        principle: `Governing relation for ${quantityName}`,
        explanation
      },
      context: {
        wrongAttemptCount: step.wrongAttempts,
        workedExampleFrequency: loadStudySupportSettings().workedExampleFrequency
      },
      onRetry: () => {
        inputEl.classList.remove("state-wrong", "shake-trigger");
        panel?.element.remove();
        inputEl.removeAttribute("aria-describedby");
        inputEl.focus();
      },
      onWorkedExample: () => {
        document.getElementById("btn-worked-example")?.click();
      },
      onMoveOn: () => {
        const activityId = document.querySelector<HTMLButtonElement>("#btn-generate-next")?.dataset.studyActivityId;
        const moved = new CustomEvent("bsme:study-move-on", {
          bubbles: true,
          detail: activityId ? { activityId } : {}
        });
        document.dispatchEvent(moved);
      }
    });
    const wrongFeedback = panel.element;
    wrongFeedback.id = `answer-feedback-${idx}`;
    wrongFeedback.classList.add("answer-feedback", "answer-feedback-wrong");
    inputEl.insertAdjacentElement("afterend", wrongFeedback);
    inputEl.setAttribute("aria-describedby", wrongFeedback.id);
    wrongFeedback.focus();

    const diagnostics = [{ code: "unknown" }];
    recordProblemMeasurement(activeProblem, step, idx, {
      targets: stepMasteryTargets(step, true, activeProblem),
      success: false,
      source: "direct-numerical",
      diagnostic: diagnostics,
      fingerprint: raw
    });

    applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], false, topicScope);
    setTimeout(() => inputEl.classList.remove("shake-trigger"), 400);
  }

  refreshStepDerivations(activeProblem, relations, equations);
  renderDistractorBanner(activeProblem);
  notifyProblemSessionChanged();
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  updateToggleAllButton(activeProblem);
}

function revealStepAnswer(idx: number, inputEl: HTMLInputElement, activeProblem: ProblemViewModel, relations: readonly EquationEntityLike[], openedBy: "automatic" | "manual" = "automatic", equations: readonly EquationEntityLike[] = relations): void {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const step = activeSteps[idx];
  if (!step) return;

  step.isAnswered = true;
  step.isRevealed = true;
  step.openedBy = openedBy;
  step.userVal = step.expectedVal;
  delete step.draftValue;
  delete step.draftStatus;
  delete step.draftFeedback;
  const topicScope = activeProblem.topicId || "common";

  const isSciStep = Boolean(
    activeProblem.sciVars?.has(step.targetVar) ||
    (typeof step.expectedVal === "number" && step.expectedVal !== 0 && !displayFloorOk(step.expectedVal))
  );
  inputEl.value = fmtSigFig(step.expectedVal, 6, false, { scientific: isSciStep });
  inputEl.classList.add("state-revealed");
  inputEl.disabled = true;

  recordProblemMeasurement(activeProblem, step, idx, {
    targets: stepMasteryTargets(step, true, activeProblem),
    success: false,
    source: "answer-reveal",
    fingerprint: "revealed"
  });

  applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], false, topicScope);
  document.getElementById(`step-item-${idx}`)?.classList.add("open");

  refreshStepDerivations(activeProblem, relations, equations);
  renderDistractorBanner(activeProblem);
  notifyProblemSessionChanged();
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  updateToggleAllButton(activeProblem);
}

function renderDistractorBanner(activeProblem: ProblemViewModel): void {
  const banner = document.getElementById("distractor-banner");
  if (!banner) return;

  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const allCompleted = activeSteps.every(s => s.isAnswered);
  if (allCompleted && activeProblem.distractors && activeProblem.distractors.length > 0) {
    const list = activeProblem.distractors.map(v => {
      const meta = resolveMeta(v, activeProblem.varsDb);
      return `<strong>${meta.name} ($${meta.symbol}$)</strong>`;
    }).join(", ");

    banner.style.display = "block";
    banner.innerHTML = `<strong>Exam Tip (Distractor Variable Detected):</strong> Notice that ${list} was given in the specifications but was not needed in the solution path. Board exams often supply extra parameters to test whether you choose the correct relations.`;

    if (window.renderMathInElement) {
      window.renderMathInElement(banner, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
  } else {
    banner.style.display = "none";
  }
}

function updateToggleAllButton(activeProblem: ProblemViewModel): void {
  const btn = document.getElementById("btn-toggle-all");
  const items = document.querySelectorAll(".solution-item");
  if (!btn || items.length === 0) return;

  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const allCompleted = activeSteps.every(s => s.isAnswered);
  const openCount = Array.from(items).filter(it => it.classList.contains("open")).length;

  if (openCount === 0 && !allCompleted) {
    btn.style.display = "none";
  } else if (!allCompleted) {
    btn.style.display = "inline-flex";
    btn.innerHTML = `<span style="cursor: pointer; border-bottom: 1px dotted var(--text-muted);">Collapse All</span>`;
    btn.onclick = () => {
      items.forEach(it => it.classList.remove("open"));
      updateToggleAllButton(activeProblem);
    };
  } else {
    btn.style.display = "inline-flex";
    const allOpen = openCount === items.length;
    btn.innerHTML = allOpen
      ? `<span style="cursor: pointer; border-bottom: 1px dotted var(--text-muted);">Collapse All</span>`
      : `<span style="cursor: pointer; border-bottom: 1px dotted var(--text-muted);">Expand All</span>`;
    btn.onclick = () => {
      items.forEach(it => allOpen ? it.classList.remove("open") : it.classList.add("open"));
      updateToggleAllButton(activeProblem);
    };
  }
}
