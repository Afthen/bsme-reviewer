/**
 * SVG-native evidence composition for spatial verification.
 *
 * This is a terminal evidence arrangement only. It never feeds production
 * rendering, domain semantics, layout, or engineering calculations.
 */
const SVG_NS = "http://www.w3.org/2000/svg";
const IDREF_ATTRIBUTES = new Set([
  "aria-labelledby", "aria-describedby", "aria-owns", "aria-controls", "aria-flowto"
]);
const FORBIDDEN_ELEMENTS = new Set([
  "script", "style", "foreignObject", "image", "iframe", "object", "embed",
  "audio", "video", "link", "animate", "animateMotion", "animateTransform", "set"
]);

interface SvgAttribute {
  readonly name: string;
  readonly value: string;
}

interface SvgNodeLike {
  readonly localName?: string | null;
  readonly tagName?: string | null;
  readonly children?: ArrayLike<SvgNodeLike> | null;
  readonly attributes?: ArrayLike<SvgAttribute> | null;
  textContent?: string | null;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  getAttributeNames?(): string[];
  cloneNode(deep?: boolean): SvgNodeLike;
  append(...nodes: SvgNodeLike[]): void;
}

interface SvgDocumentLike {
  createElementNS(namespaceURI: string, qualifiedName: string): SvgNodeLike;
}

interface SvgDiagramInput {
  readonly id?: unknown;
  readonly title?: unknown;
  readonly svg?: unknown;
  readonly order?: unknown;
  readonly metadata?: unknown;
}

interface SvgAtlasLayoutInput {
  readonly columns: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly titleHeight: number;
  readonly titleFontSize: number;
  readonly gap: number;
  readonly padding: number;
}

interface SvgAtlasLimitsInput {
  readonly maxEntriesPerPage: number;
  readonly maxTotalEntries: number;
  readonly maxDimension: number;
  readonly maxArea: number;
  readonly maxSourceElements: number;
  readonly maxTotalSourceElements: number;
  readonly maxSourceDepth: number;
  readonly maxMetadataChars: number;
  readonly maxSourceTextChars: number;
}

interface SvgAtlasOptions {
  readonly atlasId?: unknown;
  readonly diagrams?: readonly SvgDiagramInput[] | null;
  readonly document?: unknown;
  readonly layout?: SvgAtlasLayoutInput | null;
  readonly limits?: SvgAtlasLimitsInput | null;
}

interface ViewBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Reference {
  readonly kind: "fragment";
  readonly value: string;
  readonly path: string;
}

interface AtlasLayout {
  readonly columns: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly titleHeight: number;
  readonly titleFontSize: number;
  readonly gap: number;
  readonly padding: number;
}

interface AtlasLimits {
  readonly maxEntriesPerPage: number;
  readonly maxTotalEntries: number;
  readonly maxDimension: number;
  readonly maxArea: number;
  readonly maxSourceElements: number;
  readonly maxTotalSourceElements: number;
  readonly maxSourceDepth: number;
  readonly maxMetadataChars: number;
  readonly maxSourceTextChars: number;
}

interface AtlasCapacity {
  readonly columns: number;
  readonly rows: number;
  readonly entriesPerPage: number;
}

interface PreparedDiagram {
  readonly id: string;
  readonly title: string;
  readonly order: number;
  readonly metadata: unknown;
  readonly svg: unknown;
}

interface AtlasManifestEntry {
  readonly id: string;
  readonly title: string;
  readonly order: number;
  readonly sourceViewBox: ViewBox;
  readonly atlasViewport: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly sourceElementCount: number;
  readonly sourceIdCount: number;
  readonly sourceTextChars: number;
  readonly svgIdPrefix: string;
  readonly metadata: unknown;
}

interface AtlasPage {
  readonly svg: SvgNodeLike;
  readonly manifest: {
    readonly pageIndex: number;
    readonly width: number;
    readonly height: number;
    readonly viewBox: ViewBox;
    readonly entries: readonly AtlasManifestEntry[];
  };
}

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
function fail(code: string, path: string, message: string): never {
  const error = new TypeError(`${message} (at ${path})`) as TypeError & { code?: string; path?: string };
  error.name = "SpatialSvgAtlasError";
  error.code = code;
  error.path = path;
  throw error;
}

function isSvgDocument(value: unknown): value is SvgDocumentLike {
  return typeof value === "object" && value !== null &&
    "createElementNS" in value && typeof value.createElementNS === "function";
}

function isSvgNodeLike(value: unknown): value is SvgNodeLike {
  return typeof value === "object" && value !== null &&
    "getAttribute" in value && typeof value.getAttribute === "function" &&
    "setAttribute" in value && typeof value.setAttribute === "function" &&
    "removeAttribute" in value && typeof value.removeAttribute === "function" &&
    "cloneNode" in value && typeof value.cloneNode === "function" &&
    "append" in value && typeof value.append === "function";
}

function requireText(value: unknown, path: string): string {
  if (typeof value !== "string" || !value.trim()) fail("invalid-text", path, "Expected non-empty text");
  return value;
}

function requirePositive(value: unknown, path: string): number {
  if (!finite(value) || value <= 0) fail("invalid-layout", path, "Expected a positive finite number");
  return value;
}


function estimatedTextWidth(value: string, fontSize: number): number {
  return Array.from(value).reduce((width, character) => {
    if (/\s/u.test(character)) return width + fontSize * 0.32;
    if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60]/u.test(character)) return width + fontSize;
    if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(character)) return width + fontSize * 0.68;
    return width + fontSize * 0.62;
  }, 0);
}

function wrapTitle(value: string, maxWidth: number, fontSize: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (estimatedTextWidth(candidate, fontSize) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    if (estimatedTextWidth(word, fontSize) <= maxWidth) {
      line = word;
      continue;
    }
    let fragment = "";
    for (const character of Array.from(word)) {
      if (fragment && estimatedTextWidth(fragment + character, fontSize) > maxWidth) {
        lines.push(fragment);
        fragment = character;
      } else fragment += character;
    }
    line = fragment;
  }
  if (line) lines.push(line);
  return lines;
}

function validateSourceStyleScope(svg: SvgNodeLike, path: string): void {
  if (svg.getAttribute("data-spatial-style-contract") !== "presentation-attributes") {
    fail("unsupported-style-scope", path, "Source SVG must declare presentation-attributes styling; document-level stylesheet dependencies are not portable");
  }
  const rootStyle = svg.getAttribute("style") ?? "";
  const layoutProperties = new Set(["display", "width", "height", "aspect-ratio"]);
  for (const declaration of rootStyle.split(";").map(item => item.trim()).filter(Boolean)) {
    const separator = declaration.indexOf(":");
    if (separator <= 0) fail("unsupported-root-style", path, "Source root style contains an invalid CSS declaration");
    const property = declaration.slice(0, separator).trim().toLowerCase();
    if (!layoutProperties.has(property)) {
      fail("unsupported-root-style", path, `Root style property [${property}] would be lost when the atlas replaces source viewport sizing`);
    }
  }
}

function viewBoxOf(svg: SvgNodeLike, path: string): ViewBox {
  const raw = svg.getAttribute("viewBox");
  if (!raw) fail("missing-viewbox", path, "Source SVG requires an explicit viewBox");
  const values = raw.trim().split(/[\s,]+/).map(Number);
  if (values.length !== 4 || values.some(value => !finite(value)) || values[2]! <= 0 || values[3]! <= 0) {
    fail("invalid-viewbox", path, "Source viewBox must contain four finite values with positive extents");
  }
  return { x: values[0]!, y: values[1]!, width: values[2]!, height: values[3]! };
}

function descendants(root: SvgNodeLike, limits: AtlasLimits, path: string): SvgNodeLike[] {
  const nodes: SvgNodeLike[] = [];
  const stack: Array<{ node: SvgNodeLike; depth: number }> = [{ node: root, depth: 0 }];
  while (stack.length) {
    const current = stack.pop()!;
    if (current.depth > limits.maxSourceDepth) {
      fail("source-depth-budget-exceeded", path, `Source nesting exceeds maxSourceDepth [${limits.maxSourceDepth}]`);
    }
    nodes.push(current.node);
    if (nodes.length > limits.maxSourceElements) {
      fail("source-element-budget-exceeded", path, `Source element count exceeds maxSourceElements [${limits.maxSourceElements}]`);
    }
    const children = Array.from(current.node.children ?? []);
    for (let index = children.length - 1; index >= 0; index--) {
      stack.push({ node: children[index]!, depth: current.depth + 1 });
    }
  }
  return nodes;
}

function attributesOf(node: SvgNodeLike): Array<[string, string | null]> {
  if (typeof node.getAttributeNames === "function") {
    return node.getAttributeNames().map(name => [name, node.getAttribute(name)]);
  }
  return Array.from(node.attributes ?? []).map(attribute => [attribute.name, attribute.value]);
}

function safeMetadata(value: unknown, path: string, maxChars: number): unknown {
  if (value === undefined) return null;
  const seen = new WeakSet<object>();
  const inspect = (item: unknown, itemPath: string): void => {
    if (item === null || typeof item === "string" || typeof item === "boolean") return;
    if (typeof item === "number") {
      if (!Number.isFinite(item)) fail("invalid-metadata", itemPath, "Metadata numbers must be finite");
      return;
    }
    if (typeof item !== "object" || seen.has(item)) {
      fail("invalid-metadata", itemPath, "Metadata must contain only finite JSON values without cycles");
    }
    if (!Array.isArray(item) && Object.getPrototypeOf(item) !== Object.prototype && Object.getPrototypeOf(item) !== null) {
      fail("invalid-metadata", itemPath, "Metadata objects must be plain JSON records");
    }
    seen.add(item);
    if (Array.isArray(item)) item.forEach((child, index) => inspect(child, `${itemPath}[${index}]`));
    else for (const [key, child] of Object.entries(item)) inspect(child, `${itemPath}.${key}`);
    seen.delete(item);
  };
  inspect(value, path);
  let encoded: string | undefined;
  try { encoded = JSON.stringify(value); } catch {
    fail("invalid-metadata", path, "Metadata must serialize as JSON");
  }
  if (encoded === undefined) fail("invalid-metadata", path, "Metadata must serialize as JSON");
  if (encoded.length > maxChars) {
    fail("metadata-budget-exceeded", path, `Metadata exceeds maxMetadataChars [${maxChars}]`);
  }
  return JSON.parse(encoded) as unknown;
}

function encodeId(value: unknown): string {
  return Array.from(String(value), char => char.codePointAt(0)!.toString(16)).join("-");
}

function validateAndNamespace(svgInput: unknown, prefix: string, path: string, limits: AtlasLimits) {
  if (!isSvgNodeLike(svgInput) || (svgInput.localName ?? svgInput.tagName)?.toLowerCase() !== "svg") {
    fail("invalid-source-svg", path, "Each source must be an SVG root element");
  }
  const svg = svgInput;
  validateSourceStyleScope(svg, path);
  const viewBox = viewBoxOf(svg, path);
  const nodes = descendants(svg, limits, path);
  let sourceTextChars = 0;
  const ids = new Set<string>();
  const references: Reference[] = [];
  let titleCount = 0;
  let descriptionCount = 0;
  const titleIds = new Set<string>();
  const descriptionIds = new Set<string>();

  for (const [index, node] of nodes.entries()) {
    const name = node.localName ?? node.tagName;
    if (name && FORBIDDEN_ELEMENTS.has(name)) {
      fail("unsupported-element", `${path}.nodes[${index}]`, `SVG element <${name}> is not supported in an evidence atlas`);
    }
    if (name === "title") {
      titleCount++;
      if (node.getAttribute("id")) titleIds.add(node.getAttribute("id")!);
      if (!node.textContent?.trim()) fail("missing-accessibility", `${path}.nodes[${index}]`, "SVG title must contain text");
    }
    if (name === "desc") {
      descriptionCount++;
      if (node.getAttribute("id")) descriptionIds.add(node.getAttribute("id")!);
      if (!node.textContent?.trim()) fail("missing-accessibility", `${path}.nodes[${index}]`, "SVG description must contain text");
    }
    for (const [attribute, rawValue] of attributesOf(node)) {
      const lower = attribute.toLowerCase();
      const value = String(rawValue ?? "");
      sourceTextChars += value.length;
      if (["title", "desc", "text", "tspan"].includes(name ?? "")) sourceTextChars += String(node.textContent ?? "").length;
      if (sourceTextChars > limits.maxSourceTextChars) {
        fail("source-text-budget-exceeded", path, `Source attribute/text content exceeds maxSourceTextChars [${limits.maxSourceTextChars}]`);
      }
      if (lower.startsWith("on")) fail("event-handler", `${path}.nodes[${index}].${attribute}`, "Event-handler attributes are forbidden");
      if (lower === "xml:base") fail("external-base", `${path}.nodes[${index}].${attribute}`, "xml:base is not supported");
      if (lower === "id") {
        if (!value.trim() || ids.has(value)) fail("duplicate-id", `${path}.nodes[${index}].id`, `Duplicate or empty SVG ID [${value}]`);
        ids.add(value);
      }
      if (lower === "href" || lower === "xlink:href") {
        if (!value.startsWith("#") || value.length < 2) {
          fail("external-reference", `${path}.nodes[${index}].${attribute}`, "Only same-document fragment references are supported");
        }
        references.push({ kind: "fragment", value: value.slice(1), path: `${path}.nodes[${index}].${attribute}` });
      }
      if (IDREF_ATTRIBUTES.has(lower)) {
        for (const id of value.trim().split(/\s+/).filter(Boolean)) {
          references.push({ kind: "fragment", value: id, path: `${path}.nodes[${index}].${attribute}` });
        }
      }
      const urlPattern = /url\(\s*([^)]*?)\s*\)/gi;
      for (const match of value.matchAll(urlPattern)) {
        const target = match[1]!.trim().replace(/^["']|["']$/g, "");
        if (!target.startsWith("#") || target.length < 2) {
          fail("external-reference", `${path}.nodes[${index}].${attribute}`, "Only same-document url(#id) references are supported");
        }
        references.push({ kind: "fragment", value: target.slice(1), path: `${path}.nodes[${index}].${attribute}` });
      }
    }
  }

  if (titleCount === 0 || descriptionCount === 0) {
    fail("missing-accessibility", path, "Source SVG must contain both title and desc elements");
  }
  const labelledBy = (svg.getAttribute("aria-labelledby") ?? "").trim().split(/\s+/).filter(Boolean);
  if (svg.getAttribute("role") !== "img" || labelledBy.length < 2) {
    fail("missing-accessibility", path, "Source SVG must expose role=img and title/description through aria-labelledby");
  }
  for (const id of [...titleIds, ...descriptionIds]) {
    if (!labelledBy.includes(id)) fail("missing-accessibility", path, "Source aria-labelledby must include its title and description IDs");
  }
  for (const reference of references) {
    if (!ids.has(reference.value)) fail("unresolved-reference", reference.path, `SVG reference [#${reference.value}] does not resolve within its source diagram`);
  }
  for (const id of labelledBy) {
    if (!ids.has(id)) fail("unresolved-reference", `${path}.aria-labelledby`, `Accessible reference [#${id}] does not resolve within its source diagram`);
  }

  const clone = svg.cloneNode(true);
  const clonedNodes = descendants(clone, limits, path);
  const idMap = new Map([...ids].map(id => [id, `${prefix}${encodeId(id)}`]));
  for (const node of clonedNodes) {
    for (const [attribute, rawValue] of attributesOf(node)) {
      const lower = attribute.toLowerCase();
      const value = String(rawValue ?? "");
      if (lower === "id") {
        node.setAttribute(attribute, idMap.get(value)!);
        continue;
      }
      if (lower === "href" || lower === "xlink:href") {
        node.setAttribute(attribute, `#${idMap.get(value.slice(1))!}`);
        continue;
      }
      if (IDREF_ATTRIBUTES.has(lower)) {
        node.setAttribute(attribute, value.trim().split(/\s+/).filter(Boolean).map(id => idMap.get(id)).join(" "));
        continue;
      }
      if (/url\(/i.test(value)) {
        const rewritten = value.replace(/url\(\s*([^)]*?)\s*\)/gi, (_match, rawTarget: string) => {
          const target = rawTarget.trim().replace(/^["']|["']$/g, "");
          return `url(#${idMap.get(target.slice(1))!})`;
        });
        node.setAttribute(attribute, rewritten);
      }
    }
  }
  return { clone, viewBox, elementCount: nodes.length, idCount: ids.size, textChars: sourceTextChars };
}

function atlasCapacity(layout: AtlasLayout, limits: AtlasLimits): AtlasCapacity {
  const maxColumnsByWidth = Math.floor((limits.maxDimension - 2 * layout.padding + layout.gap) / (layout.cellWidth + layout.gap));
  const columns = Math.min(layout.columns, maxColumnsByWidth);
  if (columns < 1) fail("resource-budget-exceeded", "limits.maxDimension", "One atlas column exceeds the maximum dimension budget");
  const maxRowsByHeight = Math.floor((limits.maxDimension - 2 * layout.padding + layout.gap) / (layout.cellHeight + layout.gap));
  let rows = 0;
  for (let candidate = maxRowsByHeight; candidate >= 1; candidate--) {
    const width = 2 * layout.padding + columns * layout.cellWidth + (columns - 1) * layout.gap;
    const height = 2 * layout.padding + candidate * layout.cellHeight + (candidate - 1) * layout.gap;
    if (width * height <= limits.maxArea) { rows = candidate; break; }
  }
  if (rows < 1) fail("resource-budget-exceeded", "limits.maxArea", "One atlas row exceeds the maximum area budget");
  return { columns, rows, entriesPerPage: Math.min(limits.maxEntriesPerPage, columns * rows) };
}

/**
 * Compose sorted, independently addressable SVGs into deterministic vector
 * atlas pages. Explicit layout/resource budgets prevent unbounded mega-SVGs.
 *
 * diagrams: [{ id, title, svg, order?, metadata? }]
 * layout: { columns, cellWidth, cellHeight, titleHeight, gap, padding }
 * limits: { maxEntriesPerPage, maxDimension, maxArea }
 */
export function composeSpatialSvgAtlas({ atlasId, diagrams, document: documentOption, layout, limits }: SvgAtlasOptions) {
  const validatedAtlasId = requireText(atlasId, "atlasId");
  const documentRef: unknown = documentOption === undefined ? globalThis.document : documentOption;
  if (!isSvgDocument(documentRef)) {
    fail("missing-document", "document", "Atlas composition requires an SVG-capable DOM document");
  }
  if (!Array.isArray(diagrams) || diagrams.length === 0) fail("empty-diagrams", "diagrams", "At least one source diagram is required");
  if (!layout || typeof layout !== "object" || !limits || typeof limits !== "object") {
    fail("missing-budget", "layout", "Explicit atlas layout and resource budgets are required");
  }
  const normalizedLayout: AtlasLayout = {
    columns: layout.columns,
    cellWidth: requirePositive(layout.cellWidth, "layout.cellWidth"),
    cellHeight: requirePositive(layout.cellHeight, "layout.cellHeight"),
    titleHeight: requirePositive(layout.titleHeight, "layout.titleHeight"),
    titleFontSize: requirePositive(layout.titleFontSize, "layout.titleFontSize"),
    gap: layout.gap,
    padding: layout.padding
  };
  if (!Number.isInteger(normalizedLayout.columns) || normalizedLayout.columns < 1) {
    fail("invalid-layout", "layout.columns", "Columns must be a positive integer");
  }
  if (normalizedLayout.titleHeight >= normalizedLayout.cellHeight) {
    fail("invalid-layout", "layout.titleHeight", "Title height must be smaller than cell height");
  }
  if (!finite(normalizedLayout.gap) || normalizedLayout.gap < 0 ||
      !finite(normalizedLayout.padding) || normalizedLayout.padding < 0) {
    fail("invalid-layout", "layout", "Gap and padding must be finite and non-negative");
  }
  const normalizedLimits: AtlasLimits = {
    maxEntriesPerPage: limits.maxEntriesPerPage,
    maxTotalEntries: limits.maxTotalEntries,
    maxDimension: requirePositive(limits.maxDimension, "limits.maxDimension"),
    maxArea: requirePositive(limits.maxArea, "limits.maxArea"),
    maxSourceElements: limits.maxSourceElements,
    maxTotalSourceElements: limits.maxTotalSourceElements,
    maxSourceDepth: limits.maxSourceDepth,
    maxMetadataChars: limits.maxMetadataChars,
    maxSourceTextChars: limits.maxSourceTextChars
  };
  const integerLimitKeys = [
    "maxEntriesPerPage", "maxTotalEntries", "maxSourceElements", "maxTotalSourceElements",
    "maxSourceDepth", "maxMetadataChars", "maxSourceTextChars"
  ] as const;
  for (const key of integerLimitKeys) {
    if (!Number.isInteger(normalizedLimits[key]) || normalizedLimits[key] < 1) {
      fail("invalid-budget", `limits.${key}`, `${key} must be a positive integer`);
    }
  }
  if (diagrams.length > normalizedLimits.maxTotalEntries) {
    fail("total-entry-budget-exceeded", "diagrams", `Diagram count exceeds maxTotalEntries [${normalizedLimits.maxTotalEntries}]`);
  }
  const capacity = atlasCapacity(normalizedLayout, normalizedLimits);
  const seen = new Set<string>();
  const prepared: PreparedDiagram[] = diagrams.map((diagram, index) => {
    const path = `diagrams[${index}]`;
    if (!diagram || typeof diagram !== "object") fail("invalid-diagram", path, "Diagram entry must be an object");
    const id = requireText(diagram.id, `${path}.id`);
    const title = requireText(diagram.title, `${path}.title`);
    if (seen.has(id)) fail("duplicate-diagram-id", `${path}.id`, `Duplicate diagram identity [${id}]`);
    seen.add(id);
    const orderValue = diagram.order ?? 0;
    if (!finite(orderValue)) fail("invalid-order", `${path}.order`, "Diagram order must be finite");
    return {
      id, title, order: orderValue,
      metadata: safeMetadata(diagram.metadata, `${path}.metadata`, normalizedLimits.maxMetadataChars),
      svg: diagram.svg
    };
  }).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  const pages: AtlasPage[] = [];
  let totalSourceElements = 0;
  for (let offset = 0; offset < prepared.length; offset += capacity.entriesPerPage) {
    const entries = prepared.slice(offset, offset + capacity.entriesPerPage);
    const rows = Math.ceil(entries.length / capacity.columns);
    const width = 2 * normalizedLayout.padding + capacity.columns * normalizedLayout.cellWidth +
      (capacity.columns - 1) * normalizedLayout.gap;
    const height = 2 * normalizedLayout.padding + rows * normalizedLayout.cellHeight +
      (rows - 1) * normalizedLayout.gap;
    if (width > normalizedLimits.maxDimension || height > normalizedLimits.maxDimension || width * height > normalizedLimits.maxArea) {
      fail("resource-budget-exceeded", `pages[${pages.length}]`, "Computed atlas page exceeds its declared resource budget");
    }
    const pageIndex = pages.length;
    const pagePrefix = `atlas-${encodeId(validatedAtlasId)}-${pageIndex}-`;
    const root = documentRef.createElementNS(SVG_NS, "svg");
    root.setAttribute("xmlns", SVG_NS);
    root.setAttribute("viewBox", `0 0 ${width} ${height}`);
    root.setAttribute("width", String(width));
    root.setAttribute("height", String(height));
    root.setAttribute("role", "group");
    root.setAttribute("data-spatial-atlas", validatedAtlasId);
    root.setAttribute("data-spatial-atlas-page", String(pageIndex));
    root.setAttribute("aria-labelledby", `${pagePrefix}title ${pagePrefix}description`);
    const titleNode = documentRef.createElementNS(SVG_NS, "title");
    titleNode.setAttribute("id", `${pagePrefix}title`);
    titleNode.textContent = `${validatedAtlasId} — page ${pageIndex + 1}`;
    const descriptionNode = documentRef.createElementNS(SVG_NS, "desc");
    descriptionNode.setAttribute("id", `${pagePrefix}description`);
    descriptionNode.textContent = `Vector-preserving evidence atlas page ${pageIndex + 1} of ${Math.ceil(prepared.length / capacity.entriesPerPage)} containing ${entries.length} diagrams.`;
    root.append(titleNode, descriptionNode);
    const manifestEntries: AtlasManifestEntry[] = [];

    for (const [localIndex, entry] of entries.entries()) {
      const column = localIndex % capacity.columns;
      const row = Math.floor(localIndex / capacity.columns);
      const x = normalizedLayout.padding + column * (normalizedLayout.cellWidth + normalizedLayout.gap);
      const y = normalizedLayout.padding + row * (normalizedLayout.cellHeight + normalizedLayout.gap);
      const group = documentRef.createElementNS(SVG_NS, "g");
      group.setAttribute("data-spatial-atlas-entry", entry.id);
      const frame = documentRef.createElementNS(SVG_NS, "rect");
      frame.setAttribute("x", String(x));
      frame.setAttribute("y", String(y));
      frame.setAttribute("width", String(normalizedLayout.cellWidth));
      frame.setAttribute("height", String(normalizedLayout.cellHeight));
      frame.setAttribute("class", "spatial-atlas-frame");
      const heading = documentRef.createElementNS(SVG_NS, "text");
      const titleX = x + normalizedLayout.padding / 2;
      const titleLines = wrapTitle(entry.title, normalizedLayout.cellWidth - normalizedLayout.padding, normalizedLayout.titleFontSize);
      const lineHeight = normalizedLayout.titleFontSize * 1.2;
      const titleBlockHeight = titleLines.length * lineHeight;
      if (titleBlockHeight > normalizedLayout.titleHeight) {
        fail("title-overflow", `diagrams[${entry.id}].title`, "Wrapped title does not fit the declared title viewport");
      }
      heading.setAttribute("x", String(titleX));
      heading.setAttribute("y", String(y + (normalizedLayout.titleHeight - titleBlockHeight) / 2 + normalizedLayout.titleFontSize));
      heading.setAttribute("font-size", String(normalizedLayout.titleFontSize));
      heading.setAttribute("aria-label", entry.title);
      heading.setAttribute("class", "spatial-atlas-title");
      for (const [lineIndex, line] of titleLines.entries()) {
        const tspan = documentRef.createElementNS(SVG_NS, "tspan");
        tspan.setAttribute("x", String(titleX));
        tspan.setAttribute("dy", String(lineIndex === 0 ? 0 : lineHeight));
        tspan.textContent = line;
        heading.append(tspan);
      }
      const prefix = `${pagePrefix}diagram-${encodeId(entry.id)}-`;
      const validated = validateAndNamespace(entry.svg, prefix, `diagrams[${entry.id}].svg`, normalizedLimits);
      totalSourceElements += validated.elementCount;
      if (totalSourceElements > normalizedLimits.maxTotalSourceElements) {
        fail("total-source-element-budget-exceeded", "diagrams", `Combined source elements exceed maxTotalSourceElements [${normalizedLimits.maxTotalSourceElements}]`);
      }
      const viewport = validated.clone;
      viewport.setAttribute("x", String(x + normalizedLayout.padding / 2));
      viewport.setAttribute("y", String(y + normalizedLayout.titleHeight));
      viewport.setAttribute("width", String(normalizedLayout.cellWidth - normalizedLayout.padding));
      viewport.setAttribute("height", String(normalizedLayout.cellHeight - normalizedLayout.titleHeight - normalizedLayout.padding / 2));
      viewport.setAttribute("preserveAspectRatio", "xMidYMid meet");
      viewport.removeAttribute("style");
      viewport.setAttribute("data-spatial-atlas-source", entry.id);
      group.append(frame, heading, viewport);
      root.append(group);
      manifestEntries.push({
        id: entry.id,
        title: entry.title,
        order: entry.order,
        sourceViewBox: validated.viewBox,
        atlasViewport: {
          x: x + normalizedLayout.padding / 2,
          y: y + normalizedLayout.titleHeight,
          width: normalizedLayout.cellWidth - normalizedLayout.padding,
          height: normalizedLayout.cellHeight - normalizedLayout.titleHeight - normalizedLayout.padding / 2
        },
        sourceElementCount: validated.elementCount,
        sourceIdCount: validated.idCount,
        sourceTextChars: validated.textChars,
        svgIdPrefix: prefix,
        metadata: entry.metadata
      });
    }
    pages.push({
      svg: root,
      manifest: {
        pageIndex,
        width,
        height,
        viewBox: { x: 0, y: 0, width, height },
        entries: manifestEntries
      }
    });
  }

  return {
    manifest: {
      schemaVersion: 1,
      atlasId: validatedAtlasId,
      totalEntries: prepared.length,
      totalSourceElements,
      pageCount: pages.length,
      layout: normalizedLayout,
      limits: normalizedLimits,
      pages: pages.map(page => page.manifest)
    },
    pages
  };
}
