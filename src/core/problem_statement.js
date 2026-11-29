/**
 * Student-facing problem statement composition.
 *
 * This module owns wording, polymorphic labels/symbols, and interactive unit
 * markup. It does not choose graph paths or alter the sampled engineering state.
 */
import { CONSTANTS_DB } from "./constants_registry.js";
import { formatGivenValue } from "./dimensions.js";
import { unitToTex } from "../cas/units/definitions.js";

export function buildProblemStatement(givens, visibleGoals, S, varsDb = {}, topicConfig = {}) {
  if (typeof topicConfig.statementBuilder === "function") return topicConfig.statementBuilder(givens, visibleGoals, S, varsDb);

  S._displayNames = S._displayNames || {};
  S._displaySymbols = S._displaySymbols || {};

  const unitSpan = (varKey, tex) => `<span class="interactive-unit" data-var="${varKey}">$${tex}$</span>`;

  function getPolymorphicMeta(v) {
    const meta = varsDb[v] || CONSTANTS_DB[v] || {};
    if (!S._displayNames[v]) {
      const names = meta.nameAliases && meta.nameAliases.length > 0 ? meta.nameAliases : [meta.name || v];
      S._displayNames[v] = names[Math.floor(Math.random() * names.length)];
    }
    if (!S._displaySymbols[v]) {
      const symbols = meta.symbolAliases && meta.symbolAliases.length > 0 ? meta.symbolAliases : [meta.symbol || v];
      S._displaySymbols[v] = symbols[Math.floor(Math.random() * symbols.length)];
    }
    return { name: S._displayNames[v], symbol: S._displaySymbols[v] };
  }

  const parts = givens.map(v => {
    const val = S[v];
    const meta = varsDb[v] || CONSTANTS_DB[v] || {};
    const u = S._u?.[v] || meta.unit || "";
    const poly = getPolymorphicMeta(v);
    const isSci = Boolean(S._sciVars && S._sciVars.has(v));
    const formattedVal = formatGivenValue(val, meta, true, u, { scientific: isSci });
    let valWithUnit = `$${formattedVal}$`;
    if (u && u !== "dimless" && u !== "ratio") {
      const uTex = unitToTex(u, true, meta.dimension);
      if (u === "%") valWithUnit = `$${formattedVal}$${unitSpan(v, "\\%")}`;
      else if (u.startsWith("°")) valWithUnit = `$${formattedVal}$${unitSpan(v, uTex)}`;
      else valWithUnit = `$${formattedVal}$${unitSpan(v, `\\,${uTex}`)}`;
    }
    return `${poly.name}&nbsp;<span class="math-token">(<span class="interactive-var" data-var="${v}">$${poly.symbol}$</span> = ${valWithUnit})</span>`;
  });

  const goalStrings = visibleGoals.map((gVar, idx) => {
    const poly = getPolymorphicMeta(gVar);
    const gMeta = varsDb[gVar] || CONSTANTS_DB[gVar] || {};
    const u = S._u?.[gVar] || gMeta.unit || "";
    let uStr = "";
    if (u && u !== "dimless" && u !== "ratio") uStr = ` in ${unitSpan(gVar, unitToTex(u, true, gMeta.dimension))}`;
    const prefix = visibleGoals.length > 1 ? `(${idx + 1}) ` : "";
    return `${prefix}<strong>${poly.name}</strong>&nbsp;<span class="math-token">(<span class="interactive-var" data-var="${gVar}">$${poly.symbol}$</span>)</span>${uStr}`;
  });

  const systemNoun = topicConfig.noun || `${topicConfig.title || "Mechanical"} system`;
  const article = "aeiou".includes((systemNoun[0] || "").toLowerCase()) ? "An" : "A";
  const goalsFormatted = goalStrings.length > 2
    ? goalStrings.slice(0, -1).join(", ") + ", and " + goalStrings[goalStrings.length - 1]
    : goalStrings.join(" and ");

  return `${article} ${systemNoun} operates with the following specifications: ${parts.join(", ")}. Determine: ${goalsFormatted}.`;
}
