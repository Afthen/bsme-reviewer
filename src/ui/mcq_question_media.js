import { createControlEngineeringDiagramView } from "../mcq/control_engineering/spatial_diagram.js";
import { renderSpatialSvg } from "./spatial_svg_renderer.js";

/**
 * Shared question-media boundary used by Study, Exam, and graded Summary.
 * Control Engineering diagrams are rendered from hydrated recursive models;
 * other banks retain their existing image-backed media path.
 */
export function renderMcqQuestionMedia(item, documentRef = globalThis.document) {
  if (!documentRef) return null;
  if (item.diagram) {
    const wrap = documentRef.createElement("div");
    wrap.className = "mcq-image-wrap";
    const view = createControlEngineeringDiagramView(item.diagram, {
      description: item.diagramAlt
    });
    const figure = renderSpatialSvg(view, {
      document: documentRef,
      className: "spatial-svg-figure mcq-spatial-diagram"
    });
    figure.dataset.diagramId = item.diagramId || item.diagram.id;
    if (item.item?.id !== undefined) figure.dataset.questionId = String(item.item.id);
    wrap.appendChild(figure);
    return wrap;
  }
  if (!item.imageSrc) return null;
  const wrap = documentRef.createElement("div");
  wrap.className = "mcq-image-wrap";
  const img = documentRef.createElement("img");
  img.src = item.imageSrc;
  img.alt = item.imageAlt || "Question diagram";
  img.loading = "lazy";
  wrap.appendChild(img);
  return wrap;
}
