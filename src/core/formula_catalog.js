/**
 * src/core/formula_catalog.js
 * Defines displayable engineering formulas that may or may not be solver-invertible.
 * Solver relations remain in topic.relations; this catalog is their shared display source.
 */

export function defineFormula(spec = {}) {
  const { id, name, canonicalTex, kind = "principle" } = spec;
  if (typeof id !== "string" || !id.trim()) {
    throw new Error("Formula catalog entry requires a non-empty id.");
  }
  if (typeof name !== "string" || !name.trim()) {
    throw new Error(`Formula [${id}] requires a non-empty name.`);
  }
  if (typeof canonicalTex !== "string" || !canonicalTex.trim()) {
    throw new Error(`Formula [${id}] requires canonicalTex.`);
  }
  if (typeof kind !== "string" || !kind.trim()) {
    throw new Error(`Formula [${id}] requires a non-empty kind.`);
  }

  return Object.freeze({ id, name, canonicalTex, kind });
}

/**
 * Assert that every formulaDerivation step points at a real catalog entry.
 * Checks both relation-level derivations and system-specific variant derivations.
 */
export function validateFormulaDerivationReferences(relations = [], formulaCatalog = []) {
  if (!Array.isArray(relations)) throw new TypeError("relations must be an array.");
  if (!Array.isArray(formulaCatalog)) throw new TypeError("formulaCatalog must be an array.");

  const byId = new Map();
  for (const formula of formulaCatalog) {
    if (!formula || typeof formula.id !== "string" || !formula.id.trim()) {
      throw new Error("Formula catalog contains an entry without an id.");
    }
    if (typeof formula.canonicalTex !== "string" || !formula.canonicalTex.trim()) {
      throw new Error(`Formula catalog entry [${formula.id}] has no canonicalTex.`);
    }
    if (byId.has(formula.id)) {
      throw new Error(`Duplicate formula catalog id [${formula.id}].`);
    }
    byId.set(formula.id, formula);
  }

  const missing = [];
  const inspect = (relationId, derivation) => {
    if (!derivation) return;
    if (!Array.isArray(derivation.steps)) {
      throw new Error(`Formula derivation on [${relationId}] must have a steps array.`);
    }
    derivation.steps.forEach((step, index) => {
      const formulaId = step?.formulaId;
      if (typeof formulaId !== "string" || !formulaId.trim()) {
        missing.push(`[${relationId}] step ${index + 1} has no formulaId`);
      } else if (!byId.has(formulaId)) {
        missing.push(`[${relationId}] step ${index + 1} references missing formula [${formulaId}]`);
      }
    });
  };

  for (const relation of relations) {
    if (!relation || typeof relation !== "object") continue;
    inspect(relation.id || "unknown relation", relation.formulaDerivation);
    for (const [variant, spec] of Object.entries(relation.variants || {})) {
      inspect(`${relation.id || "unknown relation"}:${variant}`, spec?.formulaDerivation);
    }
  }

  if (missing.length) {
    throw new Error(`Invalid formula derivation references:\n- ${missing.join("\n- ")}`);
  }
  return true;
}
