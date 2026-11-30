/**
 * src/ui/problem_view.js
 * Interactive problem presenter with adaptive relative error checks.
 * Cognitive fading architecture:
 * - Faded steps are literally hidden from solution steps.
 * - Active steps strictly match the goals listed in "Determine: (1)... (N)".
 * - Intermediate synthesis is required from the learner; ancestor equations
 *   are reinforced upon correct submission and penalized upon failure.
 */

import { buildAlignedDerivation } from "../core/derivation.js";
import { renderEquationDerivation } from "./equation_derivation_view.js";
import { targetLabel, fmtSigFig, displayFloorOk } from "../core/dimensions.js";
import { unitToTex, getRegisteredUnitReferences, convertUnitValue } from "../cas/units/index.js";
import { CONSTANTS_DB } from "../core/constants_registry.js";
import {
  recordAttempt, penalizeAncestors, reinforceAncestors, phi
} from "../mastery/index.js";
import { attachTooltips } from "./carousel_view.js";
import { attachUnitClicks } from "./unit_click_view.js";
import { MASTERY_CHANGED_EVENT } from "./mastery_events.js";

export const PROBLEM_SESSION_CHANGED_EVENT = "bsme:problem-session-changed";

function notifyProblemSessionChanged() {
  document.dispatchEvent(new CustomEvent(PROBLEM_SESSION_CHANGED_EVENT));
}

function resolveMeta(varKey, varsDb = {}) {
  return varsDb[varKey] || CONSTANTS_DB[varKey] || { name: varKey, symbol: varKey, unit: "" };
}

// A faded prerequisite can support a real transfer-of-learning observation,
// but it should only be counted once within a generated problem.
function applyAncestorFeedback(activeProblem, ancestorFeedback, success, topicScope, evidenceScale = 1) {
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

  const unseen = [...byId.values()]
    .filter(entry => !activeProblem._masteryFeedbackIds.has(entry.id));
  unseen.forEach(entry => activeProblem._masteryFeedbackIds.add(entry.id));
  if (unseen.length === 0) return;

  if (success) reinforceAncestors(unseen, topicScope);
  else penalizeAncestors(unseen, topicScope);
}

export function renderProblemView(activeProblem, relations = [], topicId = "spur_gears", equations = []) {
  if (!activeProblem) return;

  document.getElementById("p-title").textContent = activeProblem.title;
  document.getElementById("p-statement").innerHTML = activeProblem.statement;

  const flowEl = document.getElementById("p-solution-flow");
  flowEl.innerHTML = "";

  // The faded steps are literally hidden from solution steps.
  // Only active (non-faded) steps are presented to the learner.
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);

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
    chevron.textContent = "▶";

    const meta = resolveMeta(step.targetVar, activeProblem.varsDb);
    const unit = activeProblem.system._u?.[step.targetVar] || meta.unit || "";
    const symSpan = `<span class="interactive-var" data-var="${step.targetVar}">$${activeProblem.system._displaySymbols?.[step.targetVar] || meta.symbol || step.targetVar}$</span>`;
    const unitTex = unit && unit !== "dimless" && unit !== "ratio"
      ? unitToTex(unit, true, meta.dimension)
      : null;
    const labelText = targetLabel(activeProblem.system._displayNames?.[step.targetVar] || meta.name, symSpan, unit, unitTex, step.targetVar);

    const targetSpan = document.createElement("span");
    targetSpan.innerHTML = `Step ${idx + 1}: ${labelText}`;

    labelWrap.appendChild(chevron);
    labelWrap.appendChild(targetSpan);

    const inputWrap = document.createElement("div");
    inputWrap.className = "step-input-wrap";
    const input = document.createElement("input");
    input.type = "number";
    input.inputMode = "decimal";
    input.className = "step-ans-input";
    input.placeholder = "Enter value...";

    const isSciStep = Boolean(
      activeProblem.sciVars?.has(step.targetVar) ||
      (typeof step.expectedVal === "number" && step.expectedVal !== 0 && !displayFloorOk(step.expectedVal))
    );
    if (step.isAnswered) {
      input.value = step.userVal !== undefined
        ? step.userVal
        : fmtSigFig(step.expectedVal, 6, false, { scientific: isSciStep });
      input.classList.add(step.isRevealed ? "state-revealed" : "state-correct");
      input.disabled = true;
      if (step.openedBy) item.classList.add("open");
    } else if (step.draftValue !== undefined) {
      input.value = String(step.draftValue);
    }

    input.addEventListener("input", () => {
      step.draftValue = input.value;
      input.classList.remove("state-partial", "state-wrong", "shake-trigger");
      notifyProblemSessionChanged();
    });

    input.addEventListener("keydown", e => {
      if (e.key === "Enter") checkStepAnswer(idx, input, activeProblem, relations);
    });

    summary.addEventListener("click", e => {
      if (e.target === input || e.target.closest(".interactive-var, .interactive-unit")) return;
      if (item.classList.contains("open")) {
        item.classList.remove("open");
        delete step.openedBy;
      } else if (!step.isAnswered) {
        revealStepAnswer(idx, input, activeProblem, relations, "manual");
      } else {
        item.classList.add("open");
        step.openedBy = "manual";
        refreshStepDerivations(activeProblem, relations);
      }
      updateToggleAllButton(activeProblem);
    });

    inputWrap.appendChild(input);
    summary.appendChild(labelWrap);
    summary.appendChild(inputWrap);

    const body = document.createElement("div");
    body.className = "solution-body";
    const mathDiv = document.createElement("div");
    mathDiv.className = "solution-math-display";
    mathDiv.id = `math-display-${idx}`;
    const equationDerivation = renderEquationDerivation(step.derivation, equations);
    if (equationDerivation) body.appendChild(equationDerivation);
    body.appendChild(mathDiv);

    item.appendChild(summary);
    item.appendChild(body);
    flowEl.appendChild(item);
  });

  refreshStepDerivations(activeProblem, relations);
  renderDistractorBanner(activeProblem);
  updateToggleAllButton(activeProblem);

  if (window.renderMathInElement) {
    window.renderMathInElement(document.getElementById("view-problem"), {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "[", right: "]", display: true },
        { left: "$", right: "$", display: false }
      ],
      output: "html",
      strict: false,
      throwOnError: false
    });
  }

  attachTooltips(activeProblem, relations);
  attachUnitClicks(activeProblem);
}

function refreshStepDerivations(activeProblem, relations) {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const answeredVars = new Set(
    activeProblem.solution.filter(s => s.isAnswered).map(s => s.targetVar)
  );

  const userOverrides = {};
  activeProblem.solution.forEach(s => {
    if (s.isAnswered && s.userVal !== undefined) {
      userOverrides[s.targetVar] = s.userVal;
    }
  });

  activeSteps.forEach((step, idx) => {
    const mathDiv = document.getElementById(`math-display-${idx}`);
    if (mathDiv) {
      mathDiv.innerHTML = buildAlignedDerivation(
        step,
        activeProblem.system,
        activeProblem.allSteps,
        activeProblem.varsDb,
        relations,
        answeredVars,
        activeProblem.givens,
        userOverrides
      );
    }
  });

  if (window.renderMathInElement) {
    window.renderMathInElement(document.getElementById("p-solution-flow"), {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "[", right: "]", display: true },
        { left: "$", right: "$", display: false }
      ],
      output: "html",
      strict: false,
      throwOnError: false
    });
  }
}

export function isAnswerCorrect(value, expected, tolerance) {
  return Number.isFinite(value) && Number.isFinite(expected) &&
    Number.isFinite(tolerance) && tolerance >= 0 &&
    Math.abs(value - expected) <= tolerance;
}

/**
 * Detect registered alternate-unit representations without exposing which
 * representation matched. Quantity-kind and dimensional checks stay in the
 * canonical unit converter.
 */
export function classifyAnswer(value, expected, tolerance, targetUnit, dimension) {
  if (isAnswerCorrect(value, expected, tolerance)) return "correct";
  if (!Number.isFinite(value) || !targetUnit || !dimension) return "incorrect";

  const seen = new Set();
  for (const reference of getRegisteredUnitReferences()) {
    const candidateUnit = reference?.unit;
    if (!candidateUnit || candidateUnit === targetUnit) continue;
    if (reference.dimension && reference.dimension !== dimension) continue;
    const key = `${candidateUnit}|${reference.dimension || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      const converted = convertUnitValue(value, candidateUnit, targetUnit, dimension);
      if (isAnswerCorrect(converted, expected, tolerance)) return "equivalent-unit";
    } catch {
      // The converter rejects dimensionally or semantically incompatible candidates.
    }
  }
  return "incorrect";
}

/** Close only application-opened solution steps; preserve student intent. */
export function closeAutomaticSolutionSteps(steps = []) {
  const closed = [];
  steps.forEach((step, index) => {
    if (step?.openedBy !== "automatic") return;
    delete step.openedBy;
    closed.push(index);
  });
  return closed;
}

function checkStepAnswer(idx, inputEl, activeProblem, relations) {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const step = activeSteps[idx];
  if (!step) return;

  const raw = inputEl.value.trim();
  if (raw === "") return revealStepAnswer(idx, inputEl, activeProblem, relations);

  const topicScope = activeProblem.topicId || "common";

  // Sanitize: strip commas (5,000 -> 5000) and whitespace ("5 000" -> 5000)
  const sanitized = raw.replace(/,/g, "").replace(/\s+/g, "");
  const val = parseFloat(sanitized);
  if (!Number.isFinite(val)) return;

  const meta = resolveMeta(step.targetVar, activeProblem.varsDb);
  const expected = step.expectedVal;
  let tol;

  if (meta.isInteger) {
    tol = 0.5;
  } else if (typeof meta.tolerance === "number") {
    tol = meta.tolerance;
  } else if (expected !== 0 && !displayFloorOk(expected)) {
    tol = phi(-10) * Math.abs(expected);
  } else {
    tol = Math.max(phi(-10) * Math.abs(expected), 1e-4);
  }

  const targetUnit = activeProblem.system._u?.[step.targetVar] || meta.unit || "";
  const answerClass = classifyAnswer(val, expected, tol, targetUnit, meta.dimension);
  const isCorrect = answerClass === "correct";
  const isEquivalentUnit = answerClass === "equivalent-unit";
  inputEl.classList.remove("state-correct", "state-wrong", "state-partial", "shake-trigger");

  if (isCorrect) {
    inputEl.classList.add("state-correct");
    inputEl.disabled = true;
    step.isAnswered = true;
    step.userVal = val;
    delete step.draftValue;

    if (step.systemEqIds) {
      step.systemEqIds.forEach(id => recordAttempt(id, true, topicScope));
    } else {
      recordAttempt(step, true, topicScope);
    }

    (step.nodes || []).forEach(nodeKey => {
      const vMeta = activeProblem.varsDb[nodeKey] || CONSTANTS_DB[nodeKey];
      if (vMeta?.isConstant) {
        recordAttempt(`const_${nodeKey}`, true, topicScope);
      }
    });

    applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], true, topicScope);
    const item = document.getElementById(`step-item-${idx}`);
    if (step.openedBy !== "manual") {
      step.openedBy = "automatic";
      item.classList.add("open");
    }
    for (const candidateIdx of closeAutomaticSolutionSteps(activeSteps)) {
      document.getElementById(`step-item-${candidateIdx}`)?.classList.remove("open");
    }
  } else if (isEquivalentUnit) {
    step.draftValue = raw;
    step.partialAttempts = (step.partialAttempts || 0) + 1;
    inputEl.classList.add("state-partial");
    if (step.systemEqIds) {
      step.systemEqIds.forEach(id => recordAttempt(id, false, topicScope, { partial: true }));
    } else {
      recordAttempt(step, false, topicScope, { partial: true });
    }
    (step.nodes || []).forEach(nodeKey => {
      const vMeta = activeProblem.varsDb[nodeKey] || CONSTANTS_DB[nodeKey];
      if (vMeta?.isConstant) {
        recordAttempt(`const_${nodeKey}`, false, topicScope, { partial: true });
      }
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
    inputEl.classList.add("state-wrong", "shake-trigger");

    if (step.systemEqIds) {
      step.systemEqIds.forEach(id => recordAttempt(id, false, topicScope));
    } else {
      recordAttempt(step, false, topicScope);
    }

    (step.nodes || []).forEach(nodeKey => {
      const vMeta = activeProblem.varsDb[nodeKey] || CONSTANTS_DB[nodeKey];
      if (vMeta?.isConstant) {
        recordAttempt(`const_${nodeKey}`, false, topicScope);
      }
    });

    applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], false, topicScope);
    setTimeout(() => inputEl.classList.remove("shake-trigger"), 400);
  }

  refreshStepDerivations(activeProblem, relations);
  renderDistractorBanner(activeProblem);
  notifyProblemSessionChanged();
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  updateToggleAllButton(activeProblem);
}

function revealStepAnswer(idx, inputEl, activeProblem, relations, openedBy = "automatic") {
  const activeSteps = activeProblem.solution.filter(s => !s.isFaded);
  const step = activeSteps[idx];
  if (!step) return;

  step.isAnswered = true;
  step.isRevealed = true;
  step.openedBy = openedBy;
  step.userVal = step.expectedVal;
  delete step.draftValue;
  const topicScope = activeProblem.topicId || "common";

  const isSciStep = Boolean(
    activeProblem.sciVars?.has(step.targetVar) ||
    (typeof step.expectedVal === "number" && step.expectedVal !== 0 && !displayFloorOk(step.expectedVal))
  );
  inputEl.value = fmtSigFig(step.expectedVal, 6, false, { scientific: isSciStep });
  inputEl.classList.add("state-revealed");
  inputEl.disabled = true;

  if (step.systemEqIds) {
    step.systemEqIds.forEach(id => recordAttempt(id, false, topicScope));
  } else {
    recordAttempt(step, false, topicScope);
  }

  (step.nodes || []).forEach(nodeKey => {
    const vMeta = activeProblem.varsDb[nodeKey] || CONSTANTS_DB[nodeKey];
    if (vMeta?.isConstant) {
      recordAttempt(`const_${nodeKey}`, false, topicScope);
    }
  });

  applyAncestorFeedback(activeProblem, step.fadedAncestorFeedback || step.fadedAncestorEqIds || [], false, topicScope);
  document.getElementById(`step-item-${idx}`).classList.add("open");

  refreshStepDerivations(activeProblem, relations);
  renderDistractorBanner(activeProblem);
  notifyProblemSessionChanged();
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  updateToggleAllButton(activeProblem);
}

function renderDistractorBanner(activeProblem) {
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
        output: "html",
        strict: false,
        throwOnError: false
      });
    }
  } else {
    banner.style.display = "none";
  }
}

function updateToggleAllButton(activeProblem) {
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
