/**
 * Student-facing problem statement composition.
 *
 * Statements are ordered semantic blocks containing typed inline segments.
 * Variable metadata may declare repeated values as a statement series; the
 * generic composer turns those collections into tables at the first member's
 * position. The renderer emits the established HTML-string boundary consumed
 * by problem sessions, derivation audits, and the problem view.
 */
import { CONSTANTS_DB } from "./constants_registry.js";
import { formatGivenValue } from "./dimensions.js";
import { unitToTex } from "../cas/units/definitions.js";

export const PROBLEM_STATEMENT_DOCUMENT_TYPE = "problem-statement";

function normalizeInlineSegments(content) {
  if (!Array.isArray(content)) {
    throw new TypeError("Problem statement inline content must be an ordered segment array.");
  }
  return content.map((segment, index) => {
    if (!segment || typeof segment !== "object" ||
        typeof segment.type !== "string" || !segment.type.trim()) {
      throw new TypeError("Problem statement inline segment " + index + " requires a non-empty type.");
    }
    return { ...segment };
  });
}

export function statementText(text) {
  return { type: "text", text: String(text ?? "") };
}

export function statementMath(tex) {
  return { type: "math", tex: String(tex ?? "") };
}

export function statementVariable(key) {
  return { type: "variable", key: String(key) };
}

export function statementValue(key) {
  return { type: "value", key: String(key) };
}

export function statementUnit(key, { leadingSpace = false } = {}) {
  return { type: "unit", key: String(key), leadingSpace: Boolean(leadingSpace) };
}

export function statementEmphasis(content, variant = "strong") {
  if (!["strong", "em"].includes(variant)) {
    throw new TypeError("Statement emphasis must be strong or em.");
  }
  return {
    type: "emphasis",
    variant,
    content: normalizeInlineSegments(content)
  };
}

export function createProblemStatementDocument(blocks) {
  if (!Array.isArray(blocks)) {
    throw new TypeError("A problem statement document requires an ordered block array.");
  }
  return {
    type: PROBLEM_STATEMENT_DOCUMENT_TYPE,
    blocks: blocks.map((block, index) => {
      if (!block || typeof block !== "object" ||
          typeof block.type !== "string" || !block.type.trim()) {
        throw new TypeError("Problem statement block " + index + " requires a non-empty type.");
      }
      return { ...block };
    })
  };
}

export function isProblemStatementDocument(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    value.type === PROBLEM_STATEMENT_DOCUMENT_TYPE &&
    Array.isArray(value.blocks) &&
    value.blocks.every(block => block && typeof block === "object" &&
      typeof block.type === "string" && block.type.trim())
  );
}

export function statementParagraph(content) {
  return {
    type: "paragraph",
    content: normalizeInlineSegments(content)
  };
}

function normalizeTableCell(cell) {
  if (Array.isArray(cell)) return normalizeInlineSegments(cell);
  if (cell && typeof cell === "object" && typeof cell.type === "string") {
    return normalizeInlineSegments([cell]);
  }
  return [statementText(cell)];
}

export function statementTable({ caption = "", columns = [], rows = [] } = {}) {
  if (typeof caption !== "string" || !Array.isArray(columns) || !Array.isArray(rows)) {
    throw new TypeError("A problem statement table requires a caption, columns, and rows.");
  }
  if (columns.length === 0 || columns.some(column =>
    !column || typeof column.label !== "string" || !column.label.trim())) {
    throw new TypeError("A problem statement table requires labeled columns.");
  }
  if (rows.some(row => !Array.isArray(row) || row.length !== columns.length)) {
    throw new TypeError("Every problem statement table row must match its column count.");
  }
  return {
    type: "table",
    caption,
    columns: columns.map(column => ({ ...column })),
    rows: rows.map(row => row.map(normalizeTableCell))
  };
}

function escapeStatementHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

const inlineRenderers = new Map();
const blockRenderers = new Map();

export function registerProblemStatementInlineRenderer(type, renderer) {
  if (typeof type !== "string" || !type.trim() || typeof renderer !== "function") {
    throw new TypeError("A statement inline renderer requires a type and renderer function.");
  }
  if (inlineRenderers.has(type)) {
    throw new Error("A statement inline renderer is already registered for [" + type + "].");
  }
  inlineRenderers.set(type, renderer);
}

export function registerProblemStatementBlockRenderer(type, renderer) {
  if (typeof type !== "string" || !type.trim() || typeof renderer !== "function") {
    throw new TypeError("A statement block renderer requires a type and renderer function.");
  }
  if (blockRenderers.has(type)) {
    throw new Error("A statement block renderer is already registered for [" + type + "].");
  }
  blockRenderers.set(type, renderer);
}

export function renderProblemStatementInline(segments, context = {}) {
  return normalizeInlineSegments(segments).map((segment, index) => {
    const renderer = inlineRenderers.get(segment.type);
    if (!renderer) {
      throw new TypeError("No problem statement inline renderer is registered for [" + segment.type + "] at index " + index + ".");
    }
    const html = renderer(segment, context);
    if (typeof html !== "string") {
      throw new TypeError("Problem statement inline renderer [" + segment.type + "] must return HTML.");
    }
    return html;
  }).join("");
}

function renderParagraphBlock(block, context) {
  return '<p class="problem-statement-paragraph">' +
    renderProblemStatementInline(block.content, context) + "</p>";
}

function renderTableBlock(block, context) {
  if (!Array.isArray(block.columns) || block.columns.length === 0 ||
      !Array.isArray(block.rows) ||
      block.rows.some(row => !Array.isArray(row) || row.length !== block.columns.length)) {
    throw new TypeError("A table block requires labeled columns and rows with matching widths.");
  }

  const caption = typeof block.caption === "string" ? block.caption : "";
  const headers = block.columns.map(column => {
    if (!column || typeof column.label !== "string" || !column.label.trim()) {
      throw new TypeError("Every problem statement table column requires a label.");
    }
    const align = ["left", "center", "right"].includes(column.align)
      ? ' data-align="' + column.align + '"'
      : "";
    return '<th scope="col"' + align + ">" + escapeStatementHtml(column.label) + "</th>";
  }).join("");

  const rows = block.rows.map(row =>
    "<tr>" + row.map((cell, index) => {
      if (!Array.isArray(cell)) {
        throw new TypeError("Every problem statement table cell requires typed inline segments.");
      }
      const align = ["left", "center", "right"].includes(block.columns[index]?.align)
        ? ' data-align="' + block.columns[index].align + '"'
        : "";
      return "<td" + align + ">" + renderProblemStatementInline(cell, context) + "</td>";
    }).join("") + "</tr>"
  ).join("");

  const captionHtml = caption ? "<caption>" + escapeStatementHtml(caption) + "</caption>" : "";
  const regionLabel = escapeStatementHtml(caption || "Problem statement data table");
  return '<div class="problem-statement-table-scroll" role="region" aria-label="' +
    regionLabel + '" tabindex="0"><table class="problem-statement-table">' +
    captionHtml + "<thead><tr>" + headers + "</tr></thead><tbody>" +
    rows + "</tbody></table></div>";
}

inlineRenderers.set("text", segment => escapeStatementHtml(segment.text));
inlineRenderers.set("math", segment => "$" + String(segment.tex ?? "") + "$");
inlineRenderers.set("variable", (segment, context) => {
  if (!context.formatter) throw new TypeError("A variable segment requires a statement formatter context.");
  return context.formatter.variableHtml(segment.key);
});
inlineRenderers.set("value", (segment, context) => {
  if (!context.formatter) throw new TypeError("A value segment requires a statement formatter context.");
  return context.formatter.valueHtml(segment.key);
});
inlineRenderers.set("unit", (segment, context) => {
  if (!context.formatter) throw new TypeError("A unit segment requires a statement formatter context.");
  return context.formatter.unitHtml(segment.key, segment.leadingSpace);
});
inlineRenderers.set("emphasis", (segment, context) => {
  const content = renderProblemStatementInline(segment.content, context);
  if (segment.variant === "strong") return "<strong>" + content + "</strong>";
  if (segment.variant === "em") return "<em>" + content + "</em>";
  throw new TypeError("Unsupported statement emphasis variant [" + segment.variant + "].");
});

blockRenderers.set("paragraph", renderParagraphBlock);
blockRenderers.set("table", renderTableBlock);

export function renderProblemStatementDocument(statement, context = {}) {
  if (!isProblemStatementDocument(statement)) {
    throw new TypeError("A problem statement document must contain an ordered block array.");
  }
  return statement.blocks.map((block, index) => {
    const renderer = blockRenderers.get(block.type);
    if (!renderer) {
      throw new TypeError("No problem statement renderer is registered for block type [" + block.type + "] at index " + index + ".");
    }
    const html = renderer(block, context);
    if (typeof html !== "string") {
      throw new TypeError("Problem statement renderer [" + block.type + "] must return HTML.");
    }
    return html;
  }).join("\n");
}

function createStatementFormatter(S, varsDb = {}) {
  S._displayNames = S._displayNames || {};
  S._displaySymbols = S._displaySymbols || {};

  const getMeta = key => varsDb[key] || CONSTANTS_DB[key] || {};
  const getPolymorphicMeta = key => {
    const meta = getMeta(key);
    if (!S._displayNames[key]) {
      const names = meta.nameAliases && meta.nameAliases.length > 0
        ? meta.nameAliases
        : [meta.name || key];
      S._displayNames[key] = names[Math.floor(Math.random() * names.length)];
    }
    if (!S._displaySymbols[key]) {
      const symbols = meta.symbolAliases && meta.symbolAliases.length > 0
        ? meta.symbolAliases
        : [meta.symbol || key];
      S._displaySymbols[key] = symbols[Math.floor(Math.random() * symbols.length)];
    }
    return { name: S._displayNames[key], symbol: S._displaySymbols[key] };
  };

  function getUnit(key) {
    const meta = getMeta(key);
    return S._u?.[key] || meta.unit || "";
  }

  function variableHtml(key) {
    const poly = getPolymorphicMeta(key);
    return '<span class="interactive-var" data-var="' + key + '">$' + poly.symbol + "$</span>";
  }

  function unitHtml(key, leadingSpace = false) {
    const meta = getMeta(key);
    const unit = getUnit(key);
    if (!unit || unit === "dimless" || unit === "ratio") return "";
    const unitTex = unitToTex(unit, true, meta.dimension);
    let tex = unitTex;
    if (unit === "%") tex = "\\%";
    else if (!unit.startsWith("°") && leadingSpace) tex = "\\," + unitTex;
    return '<span class="interactive-unit" data-var="' + key + '">$' + tex + "$</span>";
  }

  function valueHtml(key) {
    const meta = getMeta(key);
    const unit = getUnit(key);
    const isScientific = Boolean(S._sciVars && S._sciVars.has(key));
    const formatted = formatGivenValue(S[key], meta, true, unit, { scientific: isScientific });
    return "$" + formatted + "$" + unitHtml(key, true);
  }

  function given(key) {
    const poly = getPolymorphicMeta(key);
    return [
      statementText(poly.name),
      statementText(" ("),
      statementVariable(key),
      statementText(" = "),
      statementValue(key),
      statementText(")")
    ];
  }

  function seriesValue(key) {
    return [
      statementVariable(key),
      statementText(" = "),
      statementValue(key)
    ];
  }

  function goal(key, index, total) {
    const poly = getPolymorphicMeta(key);
    const unit = getUnit(key);
    const segments = [
      statementText(total > 1 ? "(" + (index + 1) + ") " : ""),
      statementEmphasis([statementText(poly.name)], "strong"),
      statementText(" ("),
      statementVariable(key),
      statementText(")")
    ];
    if (unit && unit !== "dimless" && unit !== "ratio") {
      segments.push(statementText(" in "));
      segments.push(statementUnit(key));
    }
    return segments;
  }

  return {
    getMeta,
    getPolymorphicMeta,
    getUnit,
    variableHtml,
    valueHtml,
    unitHtml,
    given,
    seriesValue,
    goal
  };
}

function joinInlineGroups(groups, conjunction = "and", oxfordComma = true) {
  if (groups.length === 0) return [];
  if (groups.length === 1) return [...groups[0]];
  const output = [];
  groups.forEach((group, index) => {
    if (index > 0) {
      const isLast = index === groups.length - 1;
      if (isLast && conjunction !== ",") {
        output.push(statementText(groups.length > 2 && oxfordComma
          ? ", " + conjunction + " "
          : " " + conjunction + " "));
      } else {
        output.push(statementText(", "));
      }
    }
    output.push(...group);
  });
  return output;
}

function getStatementSeries(key, formatter) {
  const series = formatter.getMeta(key).statementSeries;
  return series && typeof series.id === "string" && series.id.trim()
    ? series
    : null;
}

function buildSeriesGroups(givens, formatter) {
  const groups = new Map();
  for (const key of givens) {
    const series = getStatementSeries(key, formatter);
    if (!series) continue;
    if (!groups.has(series.id)) groups.set(series.id, []);
    groups.get(series.id).push(key);
  }
  for (const [id, keys] of groups) {
    if (keys.length < 2) groups.delete(id);
  }
  return groups;
}

function createSeriesTable(id, keys, formatter) {
  const firstSeries = getStatementSeries(keys[0], formatter);
  const label = typeof firstSeries.label === "string" && firstSeries.label.trim()
    ? firstSeries.label
    : id;
  const rowLabel = typeof firstSeries.rowLabel === "string" && firstSeries.rowLabel.trim()
    ? firstSeries.rowLabel
    : "Sample";
  const valueLabel = typeof firstSeries.valueLabel === "string" && firstSeries.valueLabel.trim()
    ? firstSeries.valueLabel
    : "Value";

  for (const key of keys.slice(1)) {
    const series = getStatementSeries(key, formatter);
    if (series.label !== firstSeries.label ||
        series.rowLabel !== firstSeries.rowLabel ||
        series.valueLabel !== firstSeries.valueLabel) {
      throw new TypeError("Statement series [" + id + "] has inconsistent column metadata.");
    }
  }

  const indexed = keys.map((key, order) => ({
    key,
    order,
    index: getStatementSeries(key, formatter).index
  }));
  const hasExplicitIndex = indexed.some(item => item.index !== undefined && item.index !== null);
  if (hasExplicitIndex && !indexed.every(item => Number.isFinite(item.index))) {
    throw new TypeError("Statement series [" + id + "] must provide a numeric index for every member.");
  }
  if (hasExplicitIndex) {
    const uniqueIndexes = new Set(indexed.map(item => item.index));
    if (uniqueIndexes.size !== indexed.length) {
      throw new TypeError("Statement series [" + id + "] contains duplicate indexes.");
    }
    indexed.sort((a, b) => a.index - b.index || a.order - b.order);
  }

  return statementTable({
    caption: label,
    columns: [{ label: rowLabel }, { label: valueLabel }],
    rows: indexed.map(item => [
      [statementText(String(item.index ?? item.order + 1))],
      formatter.seriesValue(item.key)
    ])
  });
}

export function buildProblemStatement(givens, visibleGoals, S, varsDb = {}, topicConfig = {}) {
  if (typeof topicConfig.statementBuilder === "function") {
    const custom = topicConfig.statementBuilder(givens, visibleGoals, S, varsDb, topicConfig);
    if (typeof custom === "string") return custom;
    if (isProblemStatementDocument(custom)) {
      const formatter = createStatementFormatter(S, varsDb);
      return renderProblemStatementDocument(custom, { S, varsDb, formatter });
    }
    throw new TypeError("A custom problem statement builder must return a string or typed statement document.");
  }

  const formatter = createStatementFormatter(S, varsDb);
  const context = { S, varsDb, formatter };
  const givenKeys = Array.isArray(givens) ? givens : [];
  const goalKeys = Array.isArray(visibleGoals) ? visibleGoals : [];
  const goalGroups = goalKeys.map((key, index) => formatter.goal(key, index, goalKeys.length));
  const goalsInline = joinInlineGroups(goalGroups, "and", true);
  const goalsHtml = renderProblemStatementInline(goalsInline, context);
  const systemNoun = topicConfig.noun || (topicConfig.title || "Mechanical") + " system";
  const article = "aeiou".includes((systemNoun[0] || "").toLowerCase()) ? "An" : "A";
  const lead = article + " " + systemNoun + " operates with the following specifications:";

  const seriesGroups = buildSeriesGroups(givenKeys, formatter);
  if (seriesGroups.size === 0) {
    const parts = givenKeys.map(key =>
      renderProblemStatementInline(formatter.given(key), context)
    );
    return lead + " " + parts.join(", ") + ". Determine: " + goalsHtml + ".";
  }

  const blocks = [statementParagraph([statementText(lead)])];
  const pendingParts = [];
  const emittedSeries = new Set();
  const flushParts = () => {
    if (pendingParts.length === 0) return;
    blocks.push(statementParagraph([
      ...joinInlineGroups(pendingParts, ",", false),
      statementText(".")
    ]));
    pendingParts.length = 0;
  };

  for (const key of givenKeys) {
    const series = getStatementSeries(key, formatter);
    if (!series || !seriesGroups.has(series.id)) {
      pendingParts.push(formatter.given(key));
      continue;
    }
    flushParts();
    if (emittedSeries.has(series.id)) continue;
    blocks.push(createSeriesTable(series.id, seriesGroups.get(series.id), formatter));
    emittedSeries.add(series.id);
  }
  flushParts();
  blocks.push(statementParagraph([
    statementText("Determine: "),
    ...goalsInline,
    statementText(".")
  ]));
  return renderProblemStatementDocument(createProblemStatementDocument(blocks), context);
}
