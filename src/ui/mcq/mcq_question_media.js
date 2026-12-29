import { createControlEngineeringDiagramView } from "../../mcq/control_engineering/spatial_diagram.js";
import { renderSpatialSvg } from "../spatial/spatial_svg_renderer.js";
let diagramControlSequence = 0;
/**
 * Shared question-media boundary used by Study, Exam, and graded Summary.
 * Control Engineering diagrams are rendered from hydrated recursive models;
 * other banks retain their existing image-backed media path.
 */
export function renderMcqQuestionMedia(item, documentRef = globalThis.document) {
    if (!documentRef)
        return null;
    if (item.diagram) {
        const wrap = documentRef.createElement("div");
        wrap.className = "mcq-image-wrap mcq-diagram-media";
        const view = createControlEngineeringDiagramView(item.diagram, item.diagramAlt ? { description: item.diagramAlt } : {});
        const stageWidth = documentRef.getElementById("mcq-stage")?.clientWidth || documentRef.documentElement?.clientWidth || 400;
        const labelFontSizeRatio = 16 / stageWidth;
        const figure = renderSpatialSvg({ ...view, labelFontSizeRatio }, {
            document: documentRef,
            className: "spatial-svg-figure mcq-spatial-diagram"
        });
        const syncLabelSize = () => {
            if (typeof figure.querySelector !== "function")
                return;
            const svg = figure.querySelector("svg");
            const renderedWidth = svg?.getBoundingClientRect().width;
            const viewBoxWidth = svg?.viewBox?.baseVal?.width;
            if (!svg || !renderedWidth || !viewBoxWidth)
                return;
            const fontSize = 16 * viewBoxWidth / renderedWidth;
            for (const label of svg.querySelectorAll("text")) {
                label.setAttribute("font-size", String(fontSize));
            }
        };
        syncLabelSize();
        const ResizeObserverRef = documentRef.defaultView?.ResizeObserver;
        if (ResizeObserverRef) {
            const labelSizeObserver = new ResizeObserverRef(syncLabelSize);
            labelSizeObserver.observe(figure);
        }
        const diagramId = item.diagramId || (typeof item.diagram === "object" && item.diagram !== null &&
            "id" in item.diagram && typeof item.diagram.id === "string" ? item.diagram.id : "unknown-diagram");
        figure.dataset.diagramId = diagramId;
        if (item.item?.id !== undefined)
            figure.dataset.questionId = String(item.item.id);
        const controlId = "mcq-diagram-" + (++diagramControlSequence);
        figure.id = controlId + "-content";
        figure.dataset.expandableDiagram = "true";
        const toggle = documentRef.createElement("button");
        toggle.type = "button";
        toggle.className = "mcq-diagram-toggle";
        toggle.textContent = "Expand diagram";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", figure.id);
        toggle.addEventListener("click", () => {
            const expanded = toggle.getAttribute("aria-expanded") !== "true";
            toggle.setAttribute("aria-expanded", String(expanded));
            toggle.textContent = expanded ? "Collapse diagram" : "Expand diagram";
            wrap.classList.toggle("is-expanded", expanded);
        });
        wrap.appendChild(toggle);
        wrap.appendChild(figure);
        return wrap;
    }
    if (!item.imageSrc)
        return null;
    const wrap = documentRef.createElement("div");
    wrap.className = "mcq-image-wrap";
    const img = documentRef.createElement("img");
    img.src = item.imageSrc;
    img.alt = item.imageAlt || "Question diagram";
    img.loading = "lazy";
    wrap.appendChild(img);
    return wrap;
}
