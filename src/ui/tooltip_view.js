/**
 * Variable hover tooltip, synonym resolution, and navigation to the equation carousel.
 */
import { casToTex } from "../cas/latex.js";
import { openCarouselForVariable } from "./carousel_view.js";
function isTooltipProblem(value) {
    return typeof value === "object" && value !== null &&
        "solution" in value && Array.isArray(value.solution);
}
function normalizeAlphaNumeric(value) {
    let normalized = "";
    for (const character of value) {
        const code = character.codePointAt(0) ?? 0;
        const isDigit = code >= 48 && code <= 57;
        const isUpper = code >= 65 && code <= 90;
        const isLower = code >= 97 && code <= 122;
        if (isDigit || isUpper || isLower)
            normalized += character.toLowerCase();
    }
    return normalized;
}
export function getCleanHumanAliases(meta = {}, varKey = "", primaryName = "") {
    const all = meta.aliases ?? [];
    const primaryLower = primaryName.trim().toLowerCase();
    const keyLower = varKey.trim().toLowerCase();
    const symbol = meta.symbol ?? "";
    const symbolAlpha = normalizeAlphaNumeric(symbol);
    const seen = new Set();
    const result = [];
    for (const alias of all) {
        if (!alias)
            continue;
        const trimmed = alias.trim();
        const lower = trimmed.toLowerCase();
        if (lower === primaryLower)
            continue;
        if (trimmed.startsWith("\\"))
            continue;
        if (lower === keyLower)
            continue;
        if (trimmed === symbol)
            continue;
        const alpha = normalizeAlphaNumeric(trimmed);
        if (alpha === keyLower || alpha === symbolAlpha)
            continue;
        if (trimmed.length <= 3 && !trimmed.includes(" "))
            continue;
        if (!seen.has(lower)) {
            seen.add(lower);
            result.push(trimmed);
        }
    }
    return result;
}
export function attachTooltips(problemOrSystem, maybeSolution = undefined, maybeVarsDb = {}, maybeRelations = []) {
    const tooltip = document.getElementById("tooltip");
    if (!tooltip)
        return;
    let system = {};
    let solution = [];
    let varsDb = {};
    let relations = [];
    let activeProblem = null;
    if (isTooltipProblem(problemOrSystem)) {
        activeProblem = problemOrSystem;
        system = activeProblem.system ?? {};
        solution = activeProblem.solution ?? [];
        varsDb = activeProblem.varsDb ?? {};
        relations = maybeSolution ?? activeProblem.relations ?? [];
    }
    else {
        system = problemOrSystem ?? {};
        solution = maybeSolution ?? [];
        varsDb = maybeVarsDb;
        relations = maybeRelations;
    }
    document.querySelectorAll(".interactive-var").forEach(element => {
        const varKey = element.dataset.var;
        if (!varKey)
            return;
        const meta = varsDb[varKey] ?? {};
        const primaryName = system._names?.[varKey] || meta.name || varKey;
        const dimension = meta.dimension || "Dimensionless";
        const unit = system._u?.[varKey] || meta.unit || "";
        const unitText = unit && unit !== "dimless" && unit !== "ratio" ? ` (${unit})` : "";
        let relationFormulaTex = "";
        let matchedRelationId = null;
        const targetStep = solution.find(step => step.targetVar === varKey);
        if (targetStep) {
            relationFormulaTex = targetStep.canonicalTex ||
                (targetStep.baseFormula ? casToTex(targetStep.baseFormula, varsDb) : "");
            matchedRelationId = targetStep.eqId ?? null;
        }
        else {
            const consumingStep = solution.find(step => step.nodes?.includes(varKey));
            if (consumingStep) {
                relationFormulaTex = consumingStep.canonicalTex ||
                    (consumingStep.baseFormula ? casToTex(consumingStep.baseFormula, varsDb) : "");
                matchedRelationId = consumingStep.eqId ?? null;
            }
            else {
                const fallbackRelation = relations.find(relation => relation.nodes?.includes(varKey));
                if (fallbackRelation) {
                    relationFormulaTex = fallbackRelation.canonicalTex ||
                        (fallbackRelation.baseFormula ? casToTex(fallbackRelation.baseFormula, varsDb) : "");
                    matchedRelationId = fallbackRelation.id ?? null;
                }
            }
        }
        const humanAliases = getCleanHumanAliases(meta, varKey, primaryName);
        element.addEventListener("click", event => {
            event.stopPropagation();
            tooltip.style.display = "none";
            openCarouselForVariable(varKey, relations, varsDb, system, matchedRelationId);
        });
        element.addEventListener("mouseenter", () => {
            const formulaHtml = relationFormulaTex ? `
        <div class="tt-formula-box">$$${relationFormulaTex}$$</div>
      ` : "";
            const aliasesHtml = humanAliases.length > 0 ? `
        <div class="tt-section-label">Aliases / Synonyms:</div>
        <div class="tt-aliases-list">
          ${humanAliases.map(alias => `<div class="tt-alias-item">• ${alias}</div>`).join("")}
        </div>
      ` : "";
            tooltip.innerHTML = `
        <div class="tt-header">
          <div class="tt-name">${primaryName}</div>
          <div class="tt-dim">${dimension}${unitText}</div>
        </div>
        <div class="tt-symbol">$${meta.symbol || varKey}$</div>
        ${formulaHtml}
        ${aliasesHtml}
      `;
            tooltip.style.display = "block";
            window.renderMathInElement?.(tooltip, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false }
                ],
                throwOnError: false
            });
        });
        element.addEventListener("mousemove", event => {
            const tooltipWidth = tooltip.offsetWidth || 300;
            const tooltipHeight = tooltip.offsetHeight || 180;
            let left = event.clientX + 14;
            let top = event.clientY + 14;
            if (left + tooltipWidth > window.innerWidth - 12) {
                left = event.clientX - tooltipWidth - 12;
            }
            if (top + tooltipHeight > window.innerHeight - 12) {
                top = event.clientY - tooltipHeight - 12;
            }
            tooltip.style.left = `${Math.max(8, left)}px`;
            tooltip.style.top = `${Math.max(8, top)}px`;
        });
        element.addEventListener("mouseleave", () => {
            tooltip.style.display = "none";
        });
    });
}
