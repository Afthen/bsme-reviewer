import type { SpatialProjection, SpatialLayoutResult } from "../../core/spatial/spatial_layout.js";
import { validateSpatialLayoutResult, validateSpatialProjection } from "../../core/spatial/spatial_layout.js";
import type { SpatialPoint } from "../../core/spatial/spatial_geometry.js";
import { getSpatialGeometryBounds } from "../../core/spatial/spatial_geometry.js";

type PlainRecord = Record<string, unknown>;
type TextAnchor = "start" | "middle" | "end";
interface NormalizedBounds { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }
export interface SpatialSvgRenderInput {
  readonly projection: SpatialProjection;
  readonly layout: SpatialLayoutResult;
  readonly title: string;
  readonly description: string;
  readonly caption?: string;
  readonly nodeLabels?: Readonly<Record<string, string>>;
  readonly edgeLabels?: Readonly<Record<string, string>>;
  readonly paddingRatio?: number;
  readonly labelFontSizeRatio?: number;
}
interface SpatialSvgRenderOptions { readonly document?: Document; readonly className?: string }
interface LabelRect { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
interface SpatialSvgLabelPlan {
  readonly id: string; readonly text: string; readonly x: number; readonly y: number;
  readonly anchor: TextAnchor; readonly fontSize: number;
}
type InputGeometry =
  | { readonly kind: "circle"; readonly center: SpatialPoint; readonly radius: number }
  | { readonly kind: "point"; readonly position: SpatialPoint }
  | { readonly kind: "rectangle"; readonly x: number; readonly y: number; readonly width: number; readonly height: number }
  | { readonly kind: "polygon"; readonly points: readonly SpatialPoint[] }
  | { readonly kind: "polyline"; readonly points: readonly SpatialPoint[] }
  | { readonly kind: "line"; readonly from: SpatialPoint; readonly to: SpatialPoint }
  | { readonly kind: "arrow"; readonly from: SpatialPoint; readonly to: SpatialPoint };
type RenderedGeometry =
  | { readonly kind: "circle"; readonly cx: number; readonly cy: number; readonly r: number }
  | { readonly kind: "point"; readonly cx: number; readonly cy: number; readonly r: number }
  | { readonly kind: "rectangle"; readonly x: number; readonly y: number; readonly width: number; readonly height: number }
  | { readonly kind: "polygon"; readonly points: readonly SpatialPoint[] }
  | { readonly kind: "polyline"; readonly points: readonly SpatialPoint[] }
  | { readonly kind: "line"; readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number }
  | { readonly kind: "arrow"; readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number };
interface SpatialSvgNodePlan { readonly id: string; readonly geometry: RenderedGeometry; readonly label: SpatialSvgLabelPlan | null; readonly visualClass?: string }
interface SpatialSvgEdgePlan { readonly id: string; readonly points: readonly SpatialPoint[]; readonly label: SpatialSvgLabelPlan | null; readonly directed: boolean; readonly visualClass?: string }
type SpatialSvgAnnotationPlan =
  | { readonly id: string; readonly kind: "label"; readonly label: SpatialSvgLabelPlan }
  | { readonly id: string; readonly kind: "leader"; readonly from: SpatialPoint; readonly to: SpatialPoint }
  | { readonly id: string; readonly kind: "dimension"; readonly a: SpatialPoint; readonly b: SpatialPoint; readonly da: SpatialPoint; readonly db: SpatialPoint; readonly label: SpatialSvgLabelPlan };
interface SpatialSvgDiagnostic { readonly code: string; readonly path: string; readonly relatedPath?: string; readonly severity: "warning" }
export interface SpatialSvgRenderPlan {
  readonly schemaVersion: 1; readonly projectionId: string; readonly title: string; readonly description: string;
  readonly caption: string; readonly yDirection: "up" | "down";
  readonly viewBox: Readonly<{ x: number; y: number; width: number; height: number }>;
  readonly nodes: readonly SpatialSvgNodePlan[]; readonly edges: readonly SpatialSvgEdgePlan[];
  readonly annotations: readonly SpatialSvgAnnotationPlan[]; readonly diagnostics: readonly SpatialSvgDiagnostic[];
}
type SvgElement = SVGElement & { setAttribute(name: string, value: string | number): void };

/**
 * Terminal SVG projection for validated semantic projections and spatial layouts.
 *
 * This module owns presentation only. It does not import topic systems,
 * composition, domain adapters, solvers, or the legacy spatial model.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const preserveStrokePixels = (element: SvgElement): void => element.setAttribute("vector-effect", "non-scaling-stroke");
let renderInstanceSequence: number = 0;
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const plain = (value: unknown): value is PlainRecord => Boolean(value) && typeof value === "object" && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export class SpatialSvgRenderError extends TypeError {
  readonly code: string;
  readonly path: string;
  constructor(code: string, path: string, message: string) {
    super(`${message} (at ${path})`);
    this.name = "SpatialSvgRenderError";
    this.code = code;
    this.path = path;
  }
}

function fail(code: string, path: string, message: string): never {
  throw new SpatialSvgRenderError(code, path, message);
}

function text(value: unknown, path: string, { optional = false }: { optional?: boolean } = {}): string {
  if (optional && value === undefined) return "";
  if (typeof value !== "string" || (!optional && !value.trim())) {
    fail("invalid-text", path, "Expected non-empty text");
  }
  return value;
}

function finitePoint(point: unknown, path: string): asserts point is SpatialPoint {
  if (!plain(point) || !finite(point.x) || !finite(point.y)) {
    fail("invalid-coordinate", path, "Expected a point with finite x and y coordinates");
  }
}

function encodeId(value: string): string {
  return Array.from(String(value), char => char.codePointAt(0)?.toString(16) ?? "0").join("-");
}

function estimateTextWidth(value: string, size: number): number {
  let units = 0;
  for (const char of Array.from(value)) {
    if (/\p{Mark}/u.test(char)) continue;
    if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60]/u.test(char)) units += 1;
    else if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(char)) units += 0.68;
    else units += 0.58;
  }
  return Math.max(size, units * size);
}

function rectForLabel(label: SpatialSvgLabelPlan): LabelRect {
  const width = estimateTextWidth(label.text, label.fontSize);
  const left = label.anchor === "start" ? label.x : label.anchor === "end" ? label.x - width : label.x - width / 2;
  return { left, right: left + width, top: label.y - label.fontSize * 0.8, bottom: label.y + label.fontSize * 0.3 };
}

function overlaps(a: LabelRect, b: LabelRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function svgY(y: number, yDirection: "up" | "down"): number {
  return yDirection === "up" ? -y : y;
}

function normalizeBounds(bounds: SpatialLayoutResult["bounds"]): NormalizedBounds {
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  if (![width, height].every(finite) || width < 0 || height < 0) {
    fail("invalid-bounds", "layout.bounds", "Layout bounds must have finite non-negative extents");
  }
  const span = Math.max(width, height, 1);
  const safeWidth = width === 0 ? span * 0.02 : width;
  const safeHeight = height === 0 ? span * 0.02 : height;
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  return {
    minX: centerX - safeWidth / 2,
    maxX: centerX + safeWidth / 2,
    minY: centerY - safeHeight / 2,
    maxY: centerY + safeHeight / 2
  };
}

function validateLabels(value: unknown, path: string): Record<string, string> {
  if (value === undefined) return {};
  if (!plain(value)) fail("invalid-labels", path, "Labels must be a plain object keyed by stable IDs");
  const labels: Record<string, string> = {};
  for (const [key, label] of Object.entries(value)) labels[key] = text(label, `${path}.${key}`);
  return labels;
}

/**
 * Build a deterministic, DOM-independent SVG render plan. Geometry coordinates
 * are only transformed for the SVG y-axis convention; physical values are not
 * scaled independently or modified.
 */
export function createSpatialSvgRenderPlan(input: SpatialSvgRenderInput): SpatialSvgRenderPlan {
  if (!plain(input)) fail("invalid-input", "input", "Renderer input must be a plain object");
  const { projection, layout } = input;
  validateSpatialProjection(projection);
  const semanticClass = projection.representation.semanticClass;
  const requiredFeatures = semanticClass === "schematic-topology" ? ["routes-every-edge"] : [];
  validateSpatialLayoutResult(layout, projection, { requiredFeatures });

  const title = text(input.title, "title");
  const description = text(input.description, "description");
  const caption = text(input.caption, "caption", { optional: true });
  const yDirection = projection.frame.yDirection;
  if (yDirection !== "up" && yDirection !== "down") {
    fail("unsupported-axis-direction", "projection.frame.yDirection", "The projection must explicitly declare yDirection as up or down");
  }
  if ((semanticClass === "physical-geometry" && yDirection !== "up") ||
      (semanticClass === "schematic-topology" && yDirection !== "down")) {
    fail("axis-semantics-mismatch", "projection.frame.yDirection", "Physical Cartesian frames use y-up; schematic layout frames use y-down");
  }

  const nodeLabels = validateLabels(input.nodeLabels, "nodeLabels");
  const edgeLabels = validateLabels(input.edgeLabels, "edgeLabels");
  const paddingRatio = input.paddingRatio ?? 0.06;
  if (!finite(paddingRatio) || paddingRatio < 0 || paddingRatio > 0.25) {
    fail("invalid-padding", "paddingRatio", "Padding ratio must be finite and between 0 and 0.25");
  }
  const normalized = normalizeBounds(layout.bounds);
  const span = Math.max(normalized.maxX - normalized.minX, normalized.maxY - normalized.minY, 1);
  const labelFontSizeRatio = input.labelFontSizeRatio;
  if (labelFontSizeRatio !== undefined &&
      (!finite(labelFontSizeRatio) || labelFontSizeRatio < 0.005 || labelFontSizeRatio > 0.08)) {
    fail("invalid-label-font-size", "labelFontSizeRatio", "Label font-size ratio must be finite and between 0.005 and 0.08");
  }
  const margin = span * paddingRatio;
  const minX = normalized.minX - margin;
  const maxX = normalized.maxX + margin;
  const minY = normalized.minY - margin;
  const maxY = normalized.maxY + margin;
  let viewBox = {
    x: minX,
    y: yDirection === "up" ? -maxY : minY,
    width: maxX - minX,
    height: maxY - minY
  };
  // SVG scales uniformly to the available width; sizing from viewBox width
  // keeps learner-facing text at a stable CSS-pixel size across diagram extents.
  const consistentLabelFontSize = labelFontSizeRatio === undefined ? null : viewBox.width * labelFontSizeRatio;
  const toPoint = (point: SpatialPoint): SpatialPoint => ({ x: point.x, y: svgY(point.y, yDirection) });

  const nodesById = new Map(projection.nodes.map(node => [node.id, node]));
  const placementsById = new Map(layout.placements.map(placement => [placement.id, placement]));
  const diagnostics: SpatialSvgDiagnostic[] = [];
  const labels: SpatialSvgLabelPlan[] = [];
  const nodes: SpatialSvgNodePlan[] = layout.placements.map(placement => {
    const source = nodesById.get(placement.id);
    if (!source) fail("unresolved-node", `projection.nodes.${placement.id}`, "Layout placement has no source projection node");
    const geometry = placement.geometry as unknown as InputGeometry;
    const path = `layout.placements[${placement.id}].geometry`;
    if (!["circle", "point", "rectangle", "polygon", "polyline", "line", "arrow"].includes(geometry?.kind)) {
      fail("unsupported-geometry", path, `Geometry kind [${geometry?.kind}] is not supported by this SVG renderer`);
    }
    let rendered: RenderedGeometry;
    let anchor: SpatialPoint;
    let labelAnchor: TextAnchor = "middle";
    let defaultFont: number;
    getSpatialGeometryBounds(geometry, path);
    if (geometry.kind === "circle") {
      const center = toPoint(geometry.center);
      rendered = { kind: "circle", cx: center.x, cy: center.y, r: geometry.radius };
      anchor = { x: center.x, y: center.y - geometry.radius * 0.55 };
      defaultFont = semanticClass === "physical-geometry"
        ? Math.min(span * 0.04, geometry.radius * 0.45)
        : Math.min(span * 0.02, geometry.radius * 0.34);
    } else if (geometry.kind === "point") {
      const position = toPoint(geometry.position);
      rendered = { kind: "point", cx: position.x, cy: position.y, r: span * 0.008 };
      anchor = { x: position.x + span * 0.025, y: position.y - span * 0.02 };
      labelAnchor = "start";
      defaultFont = semanticClass === "physical-geometry" ? span * 0.04 : span * 0.02;
    } else if (geometry.kind === "rectangle") {
      rendered = {
        kind: "rectangle",
        x: geometry.x,
        y: yDirection === "up" ? -geometry.y - geometry.height : geometry.y,
        width: geometry.width,
        height: geometry.height
      };
      anchor = { x: geometry.x + geometry.width / 2, y: svgY(geometry.y + geometry.height / 2, yDirection) };
      defaultFont = Math.min(geometry.height * 0.34, geometry.width / Math.max(1, (nodeLabels[placement.id] ?? source.label ?? placement.id).length * 0.72));
    } else if (geometry.kind === "polygon" || geometry.kind === "polyline") {
      const points = geometry.points.map(toPoint);
      rendered = { kind: geometry.kind, points };
      anchor = {
        x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
        y: points.reduce((sum, point) => sum + point.y, 0) / points.length
      };
      defaultFont = span * 0.04;
    } else if (geometry.kind === "line" || geometry.kind === "arrow") {
      const from = toPoint(geometry.from), to = toPoint(geometry.to);
      rendered = { kind: geometry.kind, x1: from.x, y1: from.y, x2: to.x, y2: to.y };
      anchor = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - span * 0.012 };
      defaultFont = span * 0.04;
    } else {
      const unsupportedKind = String((placement.geometry as PlainRecord).kind);
      fail("unsupported-geometry", path, `Geometry kind [${unsupportedKind}] is not supported by this SVG renderer`);
    }

    let label: SpatialSvgLabelPlan | null = null;
    if (source.showLabel !== false) {
      const labelText = nodeLabels[placement.id] ?? source.label ?? placement.id;
      text(labelText, `nodeLabels.${placement.id}`);
      label = {
        id: `node-${placement.id}`,
        text: labelText,
        x: anchor.x,
        y: anchor.y,
        anchor: labelAnchor,
        fontSize: consistentLabelFontSize ?? Math.max(
          semanticClass === "physical-geometry" ? span * 0.025 : span * 0.008,
          Math.min(defaultFont, span * (semanticClass === "physical-geometry" ? 0.06 : 0.04))
        )
      };
      labels.push(label);
    }
    const visualClass = source.visualClass;
    if (visualClass !== undefined && (typeof visualClass !== "string" || !/^[a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9-]*)*$/.test(visualClass))) {
      fail("invalid-visual-class", `projection.nodes[${placement.id}].visualClass`, "Visual classes must be one safe CSS class token");
    }
    return { id: placement.id, geometry: rendered, label, ...(visualClass ? { visualClass } : {}) };
  });

  const edges: SpatialSvgEdgePlan[] = [];
  const routesById = new Map(layout.routes.map(route => [route.id, route]));
  for (const edge of layout.edges) {
    let points: SpatialPoint[] = [];
    if (semanticClass === "schematic-topology") {
      const route = routesById.get(edge.id);
      if (!route) fail("incomplete-routes", `layout.routes.${edge.id}`, "Every schematic edge must have a validated route");
      points = route.points.map(toPoint);
    } else {
      const from = placementsById.get(edge.from)?.geometry;
      const to = placementsById.get(edge.to)?.geometry;
      if (from?.kind !== "circle" || to?.kind !== "circle") {
        fail("unsupported-physical-edge", `projection.edges.${edge.id}`, "Physical relation rendering currently requires circle-to-circle endpoints");
      }
      const fromCircle = from as unknown as Extract<InputGeometry, { kind: "circle" }>;
      const toCircle = to as unknown as Extract<InputGeometry, { kind: "circle" }>;
      points = [toPoint(fromCircle.center), toPoint(toCircle.center)];
    }
    const labelValue: unknown = edgeLabels[edge.id] ?? edge["label"] ?? "";
    const labelText = labelValue ? text(labelValue, `edgeLabels.${edge.id}`) : "";
    const midpoint = points[Math.floor(points.length / 2)];
    if (!midpoint) fail("empty-edge-route", `layout.edges.${edge.id}`, "Rendered edge requires at least one point");
    const edgeLabel: SpatialSvgLabelPlan | null = labelText ? {
      id: `edge-${edge.id}`, text: labelText, x: midpoint.x, y: midpoint.y - span * 0.012,
      anchor: "middle", fontSize: consistentLabelFontSize ?? span * 0.018
    } : null;
    if (edgeLabel) labels.push(edgeLabel);
    const visualClass = edge.visualClass;
    const visualClassTokens = typeof visualClass === "string" ? visualClass.split(/\s+/) : [];
    if (visualClass !== undefined && (
      typeof visualClass !== "string" ||
      !visualClass.trim() ||
      visualClass.trim() !== visualClass ||
      visualClassTokens.some(token => !/^[a-z][a-z0-9-]*$/.test(token))
    )) {
      fail("invalid-visual-class", `projection.edges[${edge.id}].visualClass`, "Visual classes must be whitespace-separated safe CSS class tokens");
    }
    if (edge.directed !== undefined && typeof edge.directed !== "boolean") {
      fail("invalid-edge-direction", `projection.edges[${edge.id}].directed`, "Edge directed must be boolean when supplied");
    }
    edges.push({ id: edge.id, points, label: edgeLabel, directed: semanticClass === "schematic-topology" && edge.directed !== false, ...(visualClass ? { visualClass } : {}) });
  }

  const annotations: SpatialSvgAnnotationPlan[] = [];
  const sourceAnnotations = (projection.annotations ?? []) as readonly PlainRecord[];
  if (!Array.isArray(sourceAnnotations)) fail("invalid-annotations", "projection.annotations", "Annotations must be an array");
  for (let index = 0; index < sourceAnnotations.length; index++) {
    const annotation = sourceAnnotations[index]!;
    const path = `projection.annotations[${index}]`;
    if (!plain(annotation) || typeof annotation.id !== "string" || !annotation.id.trim()) {
      fail("invalid-annotation", path, "Annotations require a stable ID");
    }
    if (annotation.kind === "label") {
      text(annotation.text, `${path}.text`);
      finitePoint(annotation.position, `${path}.position`);
      const position = toPoint(annotation.position as SpatialPoint);
      const annotationId = annotation.id as string;
      const annotationText = text(annotation.text, `${path}.text`);
      const offset = plain(annotation.offset) ? annotation.offset : {};
      const anchorValue = annotation.anchor ?? "middle";
      const fontSizeValue: unknown = consistentLabelFontSize ?? annotation.fontSize ?? span * 0.02;
      const label = {
        id: annotationId, text: annotationText,
        x: position.x + ((offset.x ?? 0) as number),
        y: position.y + ((offset.y ?? 0) as number),
        anchor: anchorValue as TextAnchor,
        fontSize: fontSizeValue as number
      };
      if (!["start", "middle", "end"].includes(String(label.anchor)) || !finite(label.x) || !finite(label.y) || !finite(label.fontSize) || label.fontSize <= 0) {
        fail("invalid-annotation", path, "Label annotation presentation values are invalid");
      }
      labels.push(label);
      annotations.push({ id: annotationId, kind: "label", label });
      if (annotation.leaderFrom !== undefined) {
        finitePoint(annotation.leaderFrom, `${path}.leaderFrom`);
        annotations.push({ id: annotationId, kind: "leader", from: toPoint(annotation.leaderFrom), to: { x: label.x, y: label.y } });
      }
    } else if (annotation.kind === "dimension") {
      finitePoint(annotation.from, `${path}.from`);
      finitePoint(annotation.to, `${path}.to`);
      const from = annotation.from as SpatialPoint;
      const to = annotation.to as SpatialPoint;
      const dimensionLabel = text(annotation.label, `${path}.label`);
      const dx = to.x - from.x, dy = to.y - from.y;
      const length = Math.hypot(dx, dy);
      if (!finite(length) || length === 0) fail("invalid-dimension", path, "Dimension endpoints must be distinct finite points");
      const offset = annotation.offset ?? 0;
      if (!finite(offset)) fail("invalid-dimension", `${path}.offset`, "Dimension offset must be finite");
      const ox = -dy / length * offset, oy = dx / length * offset;
      const a = toPoint(from), b = toPoint(to);
      const da = toPoint({ x: from.x + ox, y: from.y + oy });
      const db = toPoint({ x: to.x + ox, y: to.y + oy });
      const label: SpatialSvgLabelPlan = {
        id: `${annotation.id}-label`, text: dimensionLabel,
        x: (da.x + db.x) / 2, y: (da.y + db.y) / 2 - span * 0.012,
        anchor: "middle", fontSize: consistentLabelFontSize ?? span * 0.018
      };
      labels.push(label);
      annotations.push({ id: annotation.id as string, kind: "dimension", a, b, da, db, label });
    } else {
      fail("unsupported-annotation", path, `Annotation kind [${annotation.kind}] is unsupported`);
    }
  }

  // Layout bounds enclose semantic nodes, but annotations and routed edges
  // are presentation geometry and may intentionally extend beyond them.
  // Expand the terminal viewport to include every rendered item instead of
  // clipping a valid dimension/leader or reporting it as an unusable view.
  let contentMinX = Infinity, contentMaxX = -Infinity;
  let contentMinY = Infinity, contentMaxY = -Infinity;
  const includePoint = (point: SpatialPoint): void => {
    contentMinX = Math.min(contentMinX, point.x);
    contentMaxX = Math.max(contentMaxX, point.x);
    contentMinY = Math.min(contentMinY, point.y);
    contentMaxY = Math.max(contentMaxY, point.y);
  };
  for (const edge of edges) for (const point of edge.points) includePoint(point);
  for (const annotation of annotations) {
    if (annotation.kind === "leader") {
      includePoint(annotation.from);
      includePoint(annotation.to);
    } else if (annotation.kind === "dimension") {
      includePoint(annotation.a);
      includePoint(annotation.b);
      includePoint(annotation.da);
      includePoint(annotation.db);
    }
  }
  for (const label of labels) {
    const rect = rectForLabel(label);
    contentMinX = Math.min(contentMinX, rect.left);
    contentMaxX = Math.max(contentMaxX, rect.right);
    contentMinY = Math.min(contentMinY, rect.top);
    contentMaxY = Math.max(contentMaxY, rect.bottom);
  }
  if (Number.isFinite(contentMinX)) {
    const contentPadding = span * 0.02;
    const left = Math.min(viewBox.x, contentMinX - contentPadding);
    const top = Math.min(viewBox.y, contentMinY - contentPadding);
    const right = Math.max(viewBox.x + viewBox.width, contentMaxX + contentPadding);
    const bottom = Math.max(viewBox.y + viewBox.height, contentMaxY + contentPadding);
    viewBox = { x: left, y: top, width: right - left, height: bottom - top };
  }

  for (let index = 0; index < labels.length; index++) {
    const currentLabel = labels[index]!;
    const rect = rectForLabel(currentLabel);
    for (let other = 0; other < index; other++) {
      const otherLabel = labels[other]!;
      if (overlaps(rect, rectForLabel(otherLabel))) {
        diagnostics.push({
          code: "label-overlap",
          path: currentLabel.id,
          relatedPath: otherLabel.id,
          severity: "warning"
        });
      }
    }
    const inBounds = rect.left >= viewBox.x && rect.right <= viewBox.x + viewBox.width &&
      rect.top >= viewBox.y && rect.bottom <= viewBox.y + viewBox.height;
    if (!inBounds) diagnostics.push({ code: "label-outside-view", path: currentLabel.id, severity: "warning" });
  }

  return {
    schemaVersion: 1,
    projectionId: projection.id,
    title,
    description,
    caption,
    yDirection,
    viewBox,
    nodes,
    edges,
    annotations,
    diagnostics
  };
}

/** Render a validated render plan into an accessible SVG figure. */
export function renderSpatialSvg(input: SpatialSvgRenderInput, { document: documentRef = globalThis.document, className = "spatial-svg-figure" }: SpatialSvgRenderOptions = {}): HTMLElement {
  if (!documentRef || typeof documentRef.createElement !== "function" ||
      typeof documentRef.createElementNS !== "function") {
    fail("missing-document", "document", "SVG rendering requires a DOM document");
  }
  const plan = createSpatialSvgRenderPlan(input);
  const markerSize = plan.viewBox.width * 0.02;
  const prefix = `spatial-svg-${encodeId(plan.projectionId)}-${++renderInstanceSequence}`;
  const figure = documentRef.createElement("figure");
  figure.className = className;
  figure.dataset.spatialProjection = plan.projectionId;

  const svg = documentRef.createElementNS(SVG_NS, "svg") as SvgElement;
  svg.setAttribute("class", "spatial-svg-scene");
  svg.setAttribute("data-spatial-style-contract", "presentation-attributes");
  svg.setAttribute("viewBox", [plan.viewBox.x, plan.viewBox.y, plan.viewBox.width, plan.viewBox.height].join(" "));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("width", "100%");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-labelledby", `${prefix}-title ${prefix}-description`);
  svg.style.display = "block";
  svg.style.width = "100%";
  svg.style.height = "auto";
  svg.style.aspectRatio = `${plan.viewBox.width} / ${plan.viewBox.height}`;

  const title = documentRef.createElementNS(SVG_NS, "title") as SvgElement;
  title.setAttribute("id", `${prefix}-title`);
  title.textContent = plan.title;
  const description = documentRef.createElementNS(SVG_NS, "desc") as SvgElement;
  description.setAttribute("id", `${prefix}-description`);
  description.textContent = plan.description;
  svg.append(title, description);

  if (plan.edges.some(edge => edge.points.length > 1) || plan.nodes.some(node => node.geometry.kind === "arrow") || plan.annotations.some(item => item.kind === "dimension")) {
    const defs = documentRef.createElementNS(SVG_NS, "defs") as SvgElement;
    const marker = documentRef.createElementNS(SVG_NS, "marker") as SvgElement;
    marker.setAttribute("id", `${prefix}-arrow`);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "9");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerUnits", "userSpaceOnUse");
    marker.setAttribute("markerWidth", String(markerSize));
    marker.setAttribute("markerHeight", String(markerSize));
    marker.setAttribute("orient", "auto-start-reverse");
    const arrow = documentRef.createElementNS(SVG_NS, "path") as SvgElement;
    arrow.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
    arrow.setAttribute("fill", "#57606a");
    arrow.setAttribute("class", "spatial-svg-arrowhead");
    marker.append(arrow);
    defs.append(marker);
    svg.append(defs);
  }

  for (const edge of plan.edges) {
    const polyline = documentRef.createElementNS(SVG_NS, "polyline") as SvgElement;
    polyline.setAttribute("data-spatial-edge", edge.id);
    polyline.setAttribute("points", edge.points.map(point => `${point.x},${point.y}`).join(" "));
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", "#57606a");
    polyline.setAttribute("stroke-width", "1.5");
    polyline.setAttribute("stroke-linejoin", "round");
    polyline.setAttribute("stroke-linecap", "round");
    polyline.setAttribute("class", ["spatial-svg-edge", edge.visualClass].filter(Boolean).join(" "));
    if (edge.directed) polyline.setAttribute("marker-end", `url(#${prefix}-arrow)`);
    preserveStrokePixels(polyline);
    svg.append(polyline);
  }

  for (const annotation of plan.annotations) {
    if (annotation.kind === "leader") {
      const line = documentRef.createElementNS(SVG_NS, "line") as SvgElement;
      line.setAttribute("x1", annotation.from.x);
      line.setAttribute("y1", annotation.from.y);
      line.setAttribute("x2", annotation.to.x);
      line.setAttribute("y2", annotation.to.y);
      line.setAttribute("class", "spatial-svg-leader");
      line.setAttribute("stroke", "#6e7781");
      line.setAttribute("stroke-width", "0.4");
      line.setAttribute("fill", "none");
      line.setAttribute("data-leader-for", annotation.id);
      preserveStrokePixels(line);
      svg.append(line);
    } else if (annotation.kind === "dimension") {
      const segments: Array<{ a: SpatialPoint; b: SpatialPoint; className: string }> = [
        { a: annotation.a, b: annotation.da, className: "spatial-svg-extension" },
        { a: annotation.b, b: annotation.db, className: "spatial-svg-extension" },
        { a: annotation.da, b: annotation.db, className: "spatial-svg-dimension" }
      ];
      for (const { a, b, className } of segments) {
        const line = documentRef.createElementNS(SVG_NS, "line") as SvgElement;
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.setAttribute("class", className);
        line.setAttribute("stroke", className === "spatial-svg-dimension" ? "#6e7781" : "#6e7781");
        line.setAttribute("stroke-width", className === "spatial-svg-dimension" ? "0.5" : "0.4");
        line.setAttribute("fill", "none");
        if (className === "spatial-svg-dimension") {
          line.setAttribute("marker-start", `url(#${prefix}-arrow)`);
          line.setAttribute("marker-end", `url(#${prefix}-arrow)`);
        }
        preserveStrokePixels(line);
        svg.append(line);
      }
    }
  }

  for (const node of plan.nodes) {
    const geometry = node.geometry;
    let shape: SvgElement;
    if (geometry.kind === "circle" || geometry.kind === "point") {
      shape = documentRef.createElementNS(SVG_NS, "circle") as SvgElement;
      shape.setAttribute("cx", geometry.cx);
      shape.setAttribute("cy", geometry.cy);
      shape.setAttribute("r", geometry.r);
      shape.setAttribute("class", [geometry.kind === "circle" ? "spatial-svg-physical-circle" : "spatial-svg-point", node.visualClass].filter(Boolean).join(" "));
      shape.setAttribute("fill", geometry.kind === "circle" ? "none" : "#cf222e");
      shape.setAttribute("stroke", geometry.kind === "circle" ? "#0969da" : "none");
      shape.setAttribute("stroke-width", "0.5");
    } else if (geometry.kind === "rectangle") {
      shape = documentRef.createElementNS(SVG_NS, "rect") as SvgElement;
      shape.setAttribute("x", geometry.x);
      shape.setAttribute("y", geometry.y);
      shape.setAttribute("width", geometry.width);
      shape.setAttribute("height", geometry.height);
      shape.setAttribute("rx", Math.min(geometry.height * 0.12, geometry.width * 0.08));
      shape.setAttribute("class", ["spatial-svg-node", node.visualClass].filter(Boolean).join(" "));
      shape.setAttribute("fill", "#ddf4ff");
      shape.setAttribute("stroke", "#0969da");
      shape.setAttribute("stroke-width", "1.5");
    } else if (geometry.kind === "polygon" || geometry.kind === "polyline") {
      shape = documentRef.createElementNS(SVG_NS, geometry.kind) as SvgElement;
      shape.setAttribute("points", geometry.points.map(point => point.x + "," + point.y).join(" "));
      shape.setAttribute("class", [geometry.kind === "polygon" ? "spatial-svg-polygon" : "spatial-svg-polyline", node.visualClass].filter(Boolean).join(" "));
      shape.setAttribute("fill", geometry.kind === "polygon" ? "#ddf4ff" : "none");
      shape.setAttribute("stroke", geometry.kind === "polygon" ? "#0969da" : "#57606a");
      shape.setAttribute("stroke-width", "1.5");
      shape.setAttribute("stroke-linejoin", "round");
      shape.setAttribute("stroke-linecap", "round");
    } else {
      shape = documentRef.createElementNS(SVG_NS, "line") as SvgElement;
      shape.setAttribute("x1", geometry.x1);
      shape.setAttribute("y1", geometry.y1);
      shape.setAttribute("x2", geometry.x2);
      shape.setAttribute("y2", geometry.y2);
      shape.setAttribute("class", [geometry.kind === "arrow" ? "spatial-svg-arrow" : "spatial-svg-line", node.visualClass].filter(Boolean).join(" "));
      shape.setAttribute("fill", "none");
      shape.setAttribute("stroke", geometry.kind === "arrow" ? "#cf222e" : "#57606a");
      shape.setAttribute("stroke-width", "1.5");
      shape.setAttribute("stroke-linecap", "round");
      if (geometry.kind === "arrow") shape.setAttribute("marker-end", `url(#${prefix}-arrow)`);
    }
    shape.setAttribute("data-spatial-node", node.id);
    preserveStrokePixels(shape);
    svg.append(shape);
  }

  const renderLabels: SpatialSvgLabelPlan[] = [
    ...plan.nodes.flatMap(node => node.label ? [node.label] : []),
    ...plan.edges.flatMap(edge => edge.label ? [edge.label] : []),
    ...plan.annotations.flatMap(item => item.kind === "leader" ? [] : [item.label])
  ];
  for (const label of renderLabels) {
    const element = documentRef.createElementNS(SVG_NS, "text") as SvgElement;
    element.setAttribute("x", label.x);
    element.setAttribute("y", label.y);
    element.setAttribute("text-anchor", label.anchor);
    element.setAttribute("font-size", label.fontSize);
    element.setAttribute("font-family", "system-ui, sans-serif");
    element.setAttribute("font-weight", "600");
    element.setAttribute("fill", "#24292f");
    element.setAttribute("paint-order", "stroke");
    element.setAttribute("stroke", "white");
    element.setAttribute("stroke-width", "0.45");
    element.setAttribute("stroke-linejoin", "round");
    element.setAttribute("class", "spatial-svg-label");
    element.setAttribute("data-spatial-label", label.id);
    preserveStrokePixels(element);
    const warning = plan.diagnostics.some(item => item.path === label.id);
    if (warning) element.setAttribute("data-overlap-warning", "true");
    element.textContent = label.text;
    svg.append(element);
  }

  figure.append(svg);
  if (plan.caption) {
    const caption = documentRef.createElement("figcaption");
    caption.className = "spatial-svg-caption";
    caption.textContent = plan.caption;
    figure.append(caption);
  }
  figure.dataset.spatialDiagnostics = String(plan.diagnostics.length);
  return figure;
}
