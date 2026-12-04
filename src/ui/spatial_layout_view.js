/**
 * SVG renderer for validated semantic projections and resolved layout output.
 *
 * This module intentionally imports only the core layout-result validator.
 * It does not know about topic systems, composition definitions, solvers, or
 * the legacy flat spatial-model format.
 */
import { validateSpatialLayoutOutput } from "../core/spatial_layout.js";

const NS = "http://www.w3.org/2000/svg";
const finite = (value, path) => {
  if (!Number.isFinite(value)) throw new SpatialRenderError("non-finite-geometry", path, "Expected a finite coordinate");
};
const positive = (value, path) => {
  finite(value, path);
  if (value <= 0) throw new SpatialRenderError("invalid-geometry", path, "Expected a positive value");
};

export class SpatialRenderError extends TypeError {
  constructor(code, path, message) {
    super(`${message} (at ${path})`);
    this.name = "SpatialRenderError";
    this.code = code;
    this.path = path;
  }
}

function fail(code, path, message) {
  throw new SpatialRenderError(code, path, message);
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[character]);
}

function hashId(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function safeId(value) {
  const readable = String(value).replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 36) || "spatial";
  return `${readable}-${hashId(value)}`;
}

function estimateTextWidth(text, size) {
  let units = 0;
  for (const character of Array.from(String(text))) {
    if (/\p{Mark}/u.test(character)) continue;
    if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60]/u.test(character)) units += 1;
    else if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(character)) units += .68;
    else units += .58;
  }
  return Math.max(size, units * size);
}

function boundsForView(layout, paddingRatio) {
  const bounds = layout.bounds;
  const rawWidth = bounds.maxX - bounds.minX;
  const rawHeight = bounds.maxY - bounds.minY;
  const base = Math.max(rawWidth, rawHeight, 1);
  const width = Math.max(rawWidth, base * .1);
  const height = Math.max(rawHeight, base * .1);
  const padding = base * paddingRatio;
  return {
    minX: (bounds.minX + bounds.maxX - width) / 2 - padding,
    minY: (bounds.minY + bounds.maxY - height) / 2 - padding,
    width: width + 2 * padding,
    height: height + 2 * padding
  };
}

function mapPoint(point, viewBox, yDirection) {
  finite(point.x, "point.x");
  finite(point.y, "point.y");
  return {
    x: point.x - viewBox.minX,
    y: yDirection === "up" ? viewBox.height - (point.y - viewBox.minY) : point.y - viewBox.minY
  };
}

function inside(point, bounds, path) {
  const epsilon = Math.max(1e-9, Math.max(Math.abs(bounds.x), Math.abs(bounds.y), bounds.width, bounds.height) * 1e-10);
  if (point.x < bounds.x - epsilon || point.y < bounds.y - epsilon ||
      point.x > bounds.x + bounds.width + epsilon || point.y > bounds.y + bounds.height + epsilon) {
    fail("geometry-outside-bounds", path, "Domain geometry must fit inside its declared layout bounds");
  }
}

function validateGeometry(node, placement, projection, path) {
  const geometry = placement.geometry;
  if (!geometry || typeof geometry !== "object" || Array.isArray(geometry)) {
    fail("invalid-geometry", path + ".geometry", "A placement requires a geometry object");
  }
  const unit = geometry.unit;
  if (unit !== undefined && unit !== projection.frame.unit) {
    fail("unit-mismatch", path + ".geometry.unit", "Geometry unit must match the projection frame unit");
  }
  switch (geometry.kind) {
    case "circle":
      if (!geometry.center || typeof geometry.center !== "object") fail("invalid-geometry", path + ".geometry.center", "Circle requires a center");
      finite(geometry.center.x, path + ".geometry.center.x");
      finite(geometry.center.y, path + ".geometry.center.y");
      positive(geometry.radius, path + ".geometry.radius");
      inside({ x: geometry.center.x - geometry.radius, y: geometry.center.y - geometry.radius }, placement.bounds, path + ".bounds");
      inside({ x: geometry.center.x + geometry.radius, y: geometry.center.y + geometry.radius }, placement.bounds, path + ".bounds");
      break;
    case "point":
      if (!geometry.position || typeof geometry.position !== "object") fail("invalid-geometry", path + ".geometry.position", "Point requires a position");
      finite(geometry.position.x, path + ".geometry.position.x");
      finite(geometry.position.y, path + ".geometry.position.y");
      inside(geometry.position, placement.bounds, path + ".bounds");
      break;
    case "rectangle":
      positive(placement.bounds.width, path + ".bounds.width");
      positive(placement.bounds.height, path + ".bounds.height");
      for (const key of ["x", "y", "width", "height"]) finite(geometry[key], path + ".geometry." + key);
      if (geometry.x !== placement.bounds.x || geometry.y !== placement.bounds.y ||
          geometry.width !== placement.bounds.width || geometry.height !== placement.bounds.height) {
        fail("geometry-bounds-mismatch", path + ".geometry", "Rectangle geometry must match its resolved placement bounds exactly");
      }
      break;
    case "segment":
      if (!geometry.from || !geometry.to) fail("invalid-geometry", path + ".geometry", "Segment requires endpoints");
      finite(geometry.from.x, path + ".geometry.from.x");
      finite(geometry.from.y, path + ".geometry.from.y");
      finite(geometry.to.x, path + ".geometry.to.x");
      finite(geometry.to.y, path + ".geometry.to.y");
      inside(geometry.from, placement.bounds, path + ".bounds");
      inside(geometry.to, placement.bounds, path + ".bounds");
      break;
    case "polygon":
      if (!Array.isArray(geometry.points) || geometry.points.length < 3) fail("invalid-geometry", path + ".geometry.points", "Polygon requires at least three points");
      geometry.points.forEach((point, index) => {
        finite(point.x, `${path}.geometry.points[${index}].x`);
        finite(point.y, `${path}.geometry.points[${index}].y`);
        inside(point, placement.bounds, path + ".bounds");
      });
      break;
    default:
      fail("unsupported-geometry", path + ".geometry.kind", `Geometry kind [${String(geometry.kind)}] is not supported by the SVG renderer`);
  }
  if (node.label !== undefined && typeof node.label !== "string") {
    fail("invalid-label", path + ".label", "Node labels must be strings");
  }
}

function labelAnchor(node, placement, viewBox, yDirection, fontSize) {
  const geometry = placement.geometry;
  let point;
  if (node.labelPosition) {
    point = { x: node.labelPosition.x, y: node.labelPosition.y };
  } else if (geometry.kind === "circle") {
    point = geometry.center;
  } else if (geometry.kind === "point") {
    point = { x: geometry.position.x, y: geometry.position.y + (yDirection === "up" ? fontSize * 2 : -fontSize * 2) };
  } else {
    point = { x: placement.bounds.x + placement.bounds.width / 2, y: placement.bounds.y + placement.bounds.height / 2 };
  }
  const mapped = mapPoint(point, viewBox, yDirection);
  const offset = Array.isArray(node.labelOffset) ? node.labelOffset : [0, 0];
  finite(offset[0], "node.labelOffset[0]");
  finite(offset[1], "node.labelOffset[1]");
  return { x: mapped.x + offset[0], y: mapped.y + offset[1] };
}

function labelBox(text, x, y, fontSize, anchor) {
  const width = estimateTextWidth(text, fontSize);
  const left = anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return { left, right: left + width, top: y - fontSize, bottom: y + fontSize * .32 };
}

function overlaps(a, b, gap) {
  return a.left < b.right + gap && a.right + gap > b.left &&
    a.top < b.bottom + gap && a.bottom + gap > b.top;
}

function buildLabelElements(projection, placements, viewBox, yDirection, options) {
  const elements = [];
  const diagnostics = [];
  const occupied = [];
  const fontSize = options.fontSize ?? Math.max(4, Math.min(14, Math.min(viewBox.width, viewBox.height) * .045));
  positive(fontSize, "options.fontSize");
  const offsets = [[0, 0], [0, -2], [0, 2], [2, 0], [-2, 0], [2, -2], [-2, -2], [2, 2], [-2, 2],
    [0, -4], [0, 4], [4, 0], [-4, 0], [4, -4], [-4, -4], [4, 4], [-4, 4]];
  const placementById = new Map(placements.map(placement => [placement.id, placement]));
  for (const node of projection.nodes) {
    if (!node.label) continue;
    const placement = placementById.get(node.id);
    const base = labelAnchor(node, placement, viewBox, yDirection, fontSize);
    const anchor = ["start", "middle", "end"].includes(node.labelAnchor) ? node.labelAnchor : "middle";
    let chosen = null, chosenBox = null;
    for (const [dx, dy] of offsets) {
      const point = { x: base.x + dx * fontSize, y: base.y + dy * fontSize };
      const box = labelBox(node.label, point.x, point.y, fontSize, anchor);
      if (box.left >= 3 && box.right <= viewBox.width - 3 && box.top >= 3 && box.bottom <= viewBox.height - 3 &&
          !occupied.some(existing => overlaps(box, existing, fontSize * .2))) {
        chosen = point;
        chosenBox = box;
        break;
      }
    }
    const warning = !chosen;
    if (warning) {
      chosen = base;
      chosenBox = labelBox(node.label, base.x, base.y, fontSize, anchor);
      diagnostics.push({ code: "render.label-overlap", severity: "warning", path: `nodes[${node.id}].label`, message: "No collision-free label position was available." });
    }
    occupied.push(chosenBox);
    if (Math.hypot(chosen.x - base.x, chosen.y - base.y) > .5) {
      elements.push({
        tag: "line",
        attrs: { x1: base.x, y1: base.y, x2: chosen.x, y2: chosen.y, class: "spatial-layout-label-leader", "data-label-for": node.id }
      });
    }
    elements.push({
      tag: "text",
      attrs: {
        x: chosen.x, y: chosen.y, "text-anchor": anchor, class: "spatial-label spatial-layout-label",
        "font-size": fontSize, "data-spatial-label": node.id, "data-overlap-warning": warning ? "true" : undefined
      },
      text: node.label
    });
  }
  return { elements, diagnostics };
}

export function createSpatialSvgPlan(projection, layout, options = {}) {
  validateSpatialLayoutOutput(projection, layout);
  if (!options || typeof options !== "object" || Array.isArray(options)) fail("invalid-options", "options", "Renderer options must be an object");
  const paddingRatio = options.paddingRatio ?? .08;
  finite(paddingRatio, "options.paddingRatio");
  if (paddingRatio < 0 || paddingRatio > .5) fail("invalid-padding", "options.paddingRatio", "Padding ratio must be between 0 and 0.5");
  const viewBox = boundsForView(layout, paddingRatio);
  const yDirection = projection.frame.yDirection ?? (projection.representation.semanticClass === "physical-geometry" ? "up" : "down");
  if (!["up", "down"].includes(yDirection)) fail("unsupported-axis-direction", "projection.frame.yDirection", "Y direction must be up or down");
  const prefix = safeId(options.instanceId ?? projection.id);
  const title = String(options.title ?? projection.title ?? projection.id);
  const description = String(options.description ?? projection.description ?? "");
  const caption = String(options.caption ?? projection.note ?? "");
  const titleId = `${prefix}-title`;
  const descriptionId = `${prefix}-description`;
  const markerId = `${prefix}-arrow`;
  const placementById = new Map(layout.placements.map(placement => [placement.id, placement]));
  const elements = [];

  const edgeById = new Map(layout.edges.map(edge => [edge.id, edge]));
  for (const route of layout.routes) {
    const edge = edgeById.get(route.id);
    const points = route.points.map(point => mapPoint(point, viewBox, yDirection));
    elements.push({
      tag: "polyline",
      attrs: {
        points: points.map(point => `${point.x},${point.y}`).join(" "),
        class: "spatial-layout-route",
        "data-spatial-edge": route.id,
        "marker-end": edge?.directed === true ? `url(#${markerId})` : undefined
      }
    });
  }

  for (const node of projection.nodes) {
    const placement = placementById.get(node.id);
    validateGeometry(node, placement, projection, `nodes[${node.id}]`);
    const geometry = placement.geometry;
    if (geometry.kind === "circle") {
      const center = mapPoint(geometry.center, viewBox, yDirection);
      elements.push({ tag: "circle", attrs: { cx: center.x, cy: center.y, r: geometry.radius, class: "spatial-layout-circle", "data-spatial-node": node.id } });
    } else if (geometry.kind === "point") {
      const point = mapPoint(geometry.position, viewBox, yDirection);
      const radius = options.pointRadius ?? Math.max(1, Math.min(viewBox.width, viewBox.height) * .008);
      positive(radius, "options.pointRadius");
      elements.push({ tag: "circle", attrs: { cx: point.x, cy: point.y, r: radius, class: "spatial-layout-point", "data-spatial-node": node.id } });
    } else if (geometry.kind === "rectangle") {
      const bounds = placement.bounds;
      const topLeft = mapPoint({ x: bounds.x, y: bounds.y }, viewBox, yDirection);
      elements.push({ tag: "rect", attrs: { x: topLeft.x, y: topLeft.y, width: bounds.width, height: bounds.height, rx: options.cornerRadius ?? 3, class: "spatial-layout-node", "data-spatial-node": node.id } });
    } else if (geometry.kind === "segment") {
      const from = mapPoint(geometry.from, viewBox, yDirection), to = mapPoint(geometry.to, viewBox, yDirection);
      elements.push({ tag: "line", attrs: { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: "spatial-layout-segment", "data-spatial-node": node.id } });
    } else if (geometry.kind === "polygon") {
      const points = geometry.points.map(point => mapPoint(point, viewBox, yDirection));
      elements.push({ tag: "polygon", attrs: { points: points.map(point => `${point.x},${point.y}`).join(" "), class: "spatial-layout-polygon", "data-spatial-node": node.id } });
    }
  }

  const labels = buildLabelElements(projection, layout.placements, viewBox, yDirection, options);
  elements.push(...labels.elements);
  const width = options.width ?? 720;
  const height = options.height ?? Math.round(width * viewBox.height / viewBox.width);
  positive(width, "options.width");
  positive(height, "options.height");
  if (options.cornerRadius !== undefined) {
    finite(options.cornerRadius, "options.cornerRadius");
    if (options.cornerRadius < 0) fail("invalid-radius", "options.cornerRadius", "Corner radius cannot be negative");
  }
  if (options.pointRadius !== undefined) positive(options.pointRadius, "options.pointRadius");
  if (options.maxWidth !== undefined) positive(options.maxWidth, "options.maxWidth");
  return Object.freeze({
    id: prefix,
    title,
    description,
    caption,
    titleId,
    descriptionId,
    markerId,
    width,
    height,
    viewBox: Object.freeze({ x: 0, y: 0, width: viewBox.width, height: viewBox.height }),
    semanticClass: projection.representation.semanticClass,
    elements: Object.freeze(elements.map(element => Object.freeze({ ...element, attrs: Object.freeze({ ...element.attrs }) }))),
    diagnostics: Object.freeze(labels.diagnostics.map(item => Object.freeze(item)))
  });
}

function serializeElement(element) {
  const attrs = Object.entries(element.attrs).filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`).join("");
  return `<${element.tag}${attrs}>${element.text === undefined ? "" : escapeXml(element.text)}</${element.tag}>`;
}

/** Pure, deterministic SVG serialization for testing and non-DOM consumers. */
export function serializeSpatialLayoutSvg(projection, layout, options = {}) {
  const plan = createSpatialSvgPlan(projection, layout, options);
  const viewBox = `0 0 ${plan.viewBox.width} ${plan.viewBox.height}`;
  const labelledBy = plan.description ? `${plan.titleId} ${plan.descriptionId}` : plan.titleId;
  const desc = plan.description ? `<desc id="${plan.descriptionId}">${escapeXml(plan.description)}</desc>` : "";
  const caption = plan.caption ? `<figcaption class="spatial-caption">${escapeXml(plan.caption)}</figcaption>` : "";
  const defs = `<defs><marker id="${plan.markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" class="spatial-arrowhead"></path></marker></defs>`;
  const elements = plan.elements.map(serializeElement).join("");
  return `<figure class="spatial-figure spatial-layout-figure" data-spatial-projection="${escapeXml(projection.id)}"><svg class="spatial-scene spatial-layout-scene" viewBox="${viewBox}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="${labelledBy}" data-spatial-semantic-class="${escapeXml(plan.semanticClass)}"><title id="${plan.titleId}">${escapeXml(plan.title)}</title>${desc}${defs}${elements}</svg>${caption}</figure>`;
}

/** DOM renderer; all content is assigned through textContent/setAttribute. */
export function renderSpatialLayoutFigure(projection, layout, options = {}) {
  const plan = createSpatialSvgPlan(projection, layout, options);
  if (typeof document === "undefined") fail("dom-unavailable", "document", "DOM rendering requires a browser document");
  const figure = document.createElement("figure");
  figure.className = "spatial-figure spatial-layout-figure";
  figure.dataset.spatialProjection = projection.id;
  const svg = document.createElementNS(NS, "svg");
  const viewBox = `0 0 ${plan.viewBox.width} ${plan.viewBox.height}`;
  const labelledBy = plan.description ? `${plan.titleId} ${plan.descriptionId}` : plan.titleId;
  for (const [key, value] of Object.entries({
    class: "spatial-scene spatial-layout-scene",
    viewBox,
    width: "100%",
    height: "100%",
    preserveAspectRatio: "xMidYMid meet",
    role: "img",
    "aria-labelledby": labelledBy,
    "data-spatial-semantic-class": plan.semanticClass
  })) svg.setAttribute(key, value);
  const add = (tag, attrs = {}, text) => {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) if (value !== undefined && value !== null) element.setAttribute(key, String(value));
    if (text !== undefined) element.textContent = String(text);
    return element;
  };
  svg.append(add("title", { id: plan.titleId }, plan.title));
  if (plan.description) svg.append(add("desc", { id: plan.descriptionId }, plan.description));
  const defs = add("defs");
  const marker = add("marker", { id: plan.markerId, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
  marker.append(add("path", { d: "M 0 0 L 10 5 L 0 10 z", class: "spatial-arrowhead" }));
  defs.append(marker);
  svg.append(defs);
  for (const element of plan.elements) svg.append(add(element.tag, element.attrs, element.text));
  figure.append(svg);
  if (plan.caption) {
    const caption = document.createElement("figcaption");
    caption.className = "spatial-caption";
    caption.textContent = plan.caption;
    figure.append(caption);
  }
  if (Number.isFinite(options.maxWidth) && options.maxWidth > 0) figure.style.maxWidth = options.maxWidth + "px";
  return figure;
}

/** Expose collision warnings to browser verification without changing the model. */
export function getSpatialRenderDiagnostics(projection, layout, options = {}) {
  return createSpatialSvgPlan(projection, layout, options).diagnostics;
}
