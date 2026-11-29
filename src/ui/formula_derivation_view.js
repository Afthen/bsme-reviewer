/**
 * src/ui/formula_derivation_view.js
 * Renders authored physical derivations by resolving formula IDs against the topic catalog.
 * Equation text is stored once in the catalog; derivation metadata only references it.
 */

export function renderFormulaDerivation(derivation, formulaCatalog = []) {
  if (!derivation || !Array.isArray(derivation.steps) || derivation.steps.length === 0) {
    return null;
  }
  if (!Array.isArray(formulaCatalog)) {
    throw new TypeError("Formula derivation rendering requires a formula catalog array.");
  }

  const formulasById = new Map();
  for (const formula of formulaCatalog) {
    if (!formula || typeof formula.id !== "string" ||
        typeof formula.canonicalTex !== "string" || !formula.canonicalTex.trim()) continue;
    formulasById.set(formula.id, formula);
  }

  const section = document.createElement("section");
  section.className = "formula-derivation";

  const title = document.createElement("h4");
  title.className = "formula-derivation-title";
  title.textContent = derivation.title || "Derivation from first principles";
  section.appendChild(title);

  if (derivation.introduction) {
    const introduction = document.createElement("p");
    introduction.className = "formula-derivation-introduction";
    introduction.textContent = derivation.introduction;
    section.appendChild(introduction);
  }

  if (Array.isArray(derivation.assumptions) && derivation.assumptions.length > 0) {
    const assumptions = document.createElement("ul");
    assumptions.className = "formula-derivation-assumptions";
    derivation.assumptions.forEach(text => {
      if (typeof text !== "string" || !text.trim()) return;
      const item = document.createElement("li");
      item.className = "formula-derivation-assumption";
      item.textContent = text;
      assumptions.appendChild(item);
    });
    if (assumptions.children.length > 0) section.appendChild(assumptions);
  }

  derivation.steps.forEach((step, index) => {
    if (!step || typeof step !== "object") return;
    const formula = formulasById.get(step.formulaId);
    if (!formula) {
      throw new Error(
        `Formula derivation "${derivation.title || "untitled"}" references missing formula [${step.formulaId}].`
      );
    }

    const stepEl = document.createElement("div");
    stepEl.className = "formula-derivation-step";

    const label = document.createElement("h5");
    label.className = "formula-derivation-step-label";
    label.textContent = step.label || formula.name || `Derivation step ${index + 1}`;
    stepEl.appendChild(label);

    if (step.explanation) {
      const explanation = document.createElement("p");
      explanation.className = "formula-derivation-step-explanation";
      explanation.textContent = step.explanation;
      stepEl.appendChild(explanation);
    }

    const equation = document.createElement("div");
    equation.className = "formula-derivation-equation";
    equation.textContent = `$$${formula.canonicalTex}$$`;
    stepEl.appendChild(equation);

    section.appendChild(stepEl);
  });

  const references = (Array.isArray(derivation.references) ? derivation.references : [])
    .map(reference => {
      if (typeof reference === "string") return reference.trim();
      if (!reference || typeof reference !== "object") return "";
      return [reference.citation, reference.locator].filter(Boolean).join(" — ");
    })
    .filter(Boolean);

  if (references.length > 0) {
    const sourceLine = document.createElement("p");
    sourceLine.className = "formula-derivation-references";
    sourceLine.textContent = `References: ${references.join("; ")}`;
    section.appendChild(sourceLine);
  }

  return section;
}
