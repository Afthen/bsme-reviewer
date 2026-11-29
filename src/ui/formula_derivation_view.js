/**
 * src/ui/formula_derivation_view.js
 * Renders authored physical derivations for canonical governing relations.
 * This is deliberately separate from the CAS numeric-substitution derivation.
 */

export function renderFormulaDerivation(derivation) {
  if (!derivation || !Array.isArray(derivation.steps) || derivation.steps.length === 0) {
    return null;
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
    const stepEl = document.createElement("div");
    stepEl.className = "formula-derivation-step";

    const label = document.createElement("h5");
    label.className = "formula-derivation-step-label";
    label.textContent = step.label || `Derivation step ${index + 1}`;
    stepEl.appendChild(label);

    if (step.explanation) {
      const explanation = document.createElement("p");
      explanation.className = "formula-derivation-step-explanation";
      explanation.textContent = step.explanation;
      stepEl.appendChild(explanation);
    }

    if (typeof step.tex === "string" && step.tex.trim()) {
      const equation = document.createElement("div");
      equation.className = "formula-derivation-equation";
      equation.textContent = `$$${step.tex}$$`;
      stepEl.appendChild(equation);
    }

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
