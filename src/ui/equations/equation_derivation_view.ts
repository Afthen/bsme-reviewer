/**
 * Renders a derivation graph by resolving every node against the topic's
 * canonical equation inventory. The UI never stores equation text itself.
 */
import { getDerivationGraph, type EquationEntityLike } from "../../core/knowledge/equation.js";
import type { DerivationDefinition, DerivationEdge, DerivationNode } from "../../core/knowledge/relation_builder.js";

interface RenderableDerivation extends DerivationDefinition {
  readonly title?: string;
  readonly introduction?: string;
  readonly assumptions?: unknown;
  readonly references?: unknown;
}

interface SolutionDerivationLayers {
  readonly principleTex: string;
  readonly applicationTex: string;
  readonly principleDescription?: string;
  readonly applicationDescription?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function renderEquationDerivation(
  derivation: RenderableDerivation | null | undefined,
  equations: readonly EquationEntityLike[] = []
): HTMLElement | null {
  if (!derivation) return null;
  if (!Array.isArray(equations)) {
    throw new TypeError("Equation derivation rendering requires an equation inventory array.");
  }

  const equationsById = new Map(equations.map(equation => [equation.id, equation] as const));
  const graph = getDerivationGraph(derivation);
  const section = document.createElement("section");
  section.className = "formula-derivation equation-derivation";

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

  if (Array.isArray(derivation.assumptions) && derivation.assumptions.length) {
    const assumptions = document.createElement("ul");
    assumptions.className = "formula-derivation-assumptions";
    derivation.assumptions.forEach(value => {
      if (typeof value !== "string" || !value.trim()) return;
      const item = document.createElement("li");
      item.textContent = value;
      assumptions.appendChild(item);
    });
    if (assumptions.children.length) section.appendChild(assumptions);
  }

  const incoming = new Map<string, DerivationEdge[]>(graph.nodes.map(node => [node.id, []]));
  for (const edge of graph.edges) incoming.get(edge.to)?.push(edge);

  graph.nodes.forEach((node: DerivationNode, index: number) => {
    const equation = equationsById.get(node.equationId);
    if (!equation) {
      throw new Error(
        `Derivation "${derivation.title || "untitled"}" references missing equation [${node.equationId}].`
      );
    }

    const stepEl = document.createElement("div");
    stepEl.className = "formula-derivation-step";
    stepEl.dataset.derivationNode = node.id;

    const label = document.createElement("h5");
    label.className = "formula-derivation-step-label";
    label.textContent = readString(node.label) ?? readString(equation.name) ?? `Derivation step ${index + 1}`;
    stepEl.appendChild(label);

    const dependencies = incoming.get(node.id) ?? [];
    if (dependencies.length) {
      const dependencyLine = document.createElement("p");
      dependencyLine.className = "formula-derivation-dependencies";
      dependencyLine.textContent = dependencies.map(edge => {
        const parent = graph.byId.get(edge.from);
        const parentEquation = parent?.equationId ? equationsById.get(parent.equationId) : undefined;
        const parentLabel = readString(parent?.label) ??
          readString(parentEquation?.name) ??
          readString(parent?.equationId) ??
          edge.from;
        const operation = edge.operation ? ` (${edge.operation})` : "";
        return `${parentLabel}${operation}`;
      }).join("; ");
      stepEl.appendChild(dependencyLine);
    }

    const explanation = readString(node.explanation) ?? readString(node.description);
    if (explanation) {
      const explanationEl = document.createElement("p");
      explanationEl.className = "formula-derivation-step-explanation";
      explanationEl.textContent = explanation;
      stepEl.appendChild(explanationEl);
    }

    const equationEl = document.createElement("div");
    equationEl.className = "formula-derivation-equation";
    equationEl.textContent = `$$${equation.canonicalTex ?? ""}$$`;
    stepEl.appendChild(equationEl);
    section.appendChild(stepEl);
  });

  const references = (Array.isArray(derivation.references) ? derivation.references : [])
    .map((reference: unknown) => {
      if (typeof reference === "string") return reference.trim();
      if (!isRecord(reference)) return "";
      const citation = readString(reference.citation);
      const locator = readString(reference.locator);
      return [citation, locator].filter((value): value is string => value !== null).join(" — ");
    })
    .filter((value): value is string => value.length > 0);

  if (references.length) {
    const sourceLine = document.createElement("p");
    sourceLine.className = "formula-derivation-references";
    sourceLine.textContent = `References: ${references.join("; ")}`;
    section.appendChild(sourceLine);
  }

  return section;
}

/**
 * Render the symbolic Principle and Application layers. The numeric Instance
 * remains in problem_view and is produced by the learner-safe numeric renderer.
 */
export function renderSolutionDerivationLayers(
  layers: SolutionDerivationLayers | null | undefined
): HTMLElement | null {
  if (!layers?.principleTex || !layers?.applicationTex) return null;

  const section = document.createElement("section");
  section.className = "solution-derivation-layers";

  const appendLayer = (name: string, tex: string, description?: string): void => {
    const layer = document.createElement("div");
    layer.className = "solution-derivation-layer";

    const heading = document.createElement("h5");
    heading.className = "solution-derivation-layer-label";
    heading.textContent = name;
    layer.appendChild(heading);

    if (description) {
      const note = document.createElement("p");
      note.className = "solution-derivation-layer-description";
      note.textContent = description;
      layer.appendChild(note);
    }

    const equation = document.createElement("div");
    equation.className = "solution-derivation-layer-equation";
    equation.textContent = `$$${tex}$$`;
    layer.appendChild(equation);
    section.appendChild(layer);
  };

  appendLayer("Principle", layers.principleTex, layers.principleDescription);
  appendLayer("Application", layers.applicationTex, layers.applicationDescription);
  return section;
}
