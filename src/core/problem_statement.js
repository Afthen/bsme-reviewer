/**
 * Student-facing problem statement composition.
 *
 * Problem statements are ordered content documents. Variable metadata can
 * declare repeated values as a statement series; the generic composer turns
 * those series into table blocks at the first member's position. Topic-authored
 * builders may compose the same paragraph/table blocks in any order.
 *
 * This module owns wording, polymorphic labels/symbols, and interactive unit
 * markup. It does not choose graph paths or alter the sampled engineering state.
 */
import { CONSTANTS_DB } from "./constants_registry.js";
import { formatGivenValue } from "./dimensions.js";
import { unitToTex } from "../cas/units/definitions.js";

export const PROBLEM_STATEMENT_DOCUMENT_TYPE = "problem-statement";

export function createProblemStatementDocument(blocks) {
  if (!Array.isArray(blocks)) {
    throw new TypeError("A problem statement document requires an ordered block array.");
  }
  return {
    type: PROBLEM_STATEMENT_DOCUMENT_TYPE,
    blocks: blocks.map((block, index) => {
      if (!block || typeof block !== "object" || typeof block.type !== "string" || !block.type.trim()) {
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

export function statementParagraph(html) {
  if (typeof html !== "string") {
    throw new TypeError("A problem statement paragraph requires HTML content.");
  }
  return { type: "paragraph", html };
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
    rows: rows.map(row => row.map(cell =>
      cell && typeof cell === "object" ? { ...cell } : { text: String(cell ?? "") }
    ))
  };
}

const statementBlockRenderers = new Map();

function escapeStatementHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderStatementParagraph(block) {
  if (typeof block.html === "string") {
    return `<p class="problem-statement-paragraph">${block.html}</p>`;
  }
  if (typeof block.text === "string") {
    return `<p class="problem-statement-paragraph">${escapeStatementHtml(block.text)}</p>`;
  }
  throw new TypeError("A paragraph block requires HTML or text content.");
}

function renderStatementCell(cell) {
  if (cell && typeof cell === "object") {
    if (typeof cell.html === "string") return cell.html;
    if (typeof cell.text === "string") return escapeStatementHtml(cell.text);
  }
  return escapeStatementHtml(cell);
}

function renderStatementTable(block) {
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
      ? ` data-align="${column.align}"`
      : "";
    return `<th scope="col"${align}>${escapeStatementHtml(column.label)}</th>`;
  }).join("");

  const rows = block.rows.map(row =>
    `<tr>${row.map((cell, index) => {
      const align = ["left", "center", "right"].includes(block.columns[index]?.align)
        ? ` data-align="${block.columns[index].align}"`
        : "";
      return `<td${align}>${renderStatementCell(cell)}</td>`;
    }).join("")}</tr>`
  ).join("");

  const captionHtml = caption ? `<caption>${escapeStatementHtml(caption)}</caption>` : "";
  const regionLabel = escapeStatementHtml(caption || "Problem statement data table");
  return `<div class="problem-statement-table-scroll" role="region" aria-label="${regionLabel}" tabindex="0"><table class="problem-statement-table">${captionHtml}<thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

statementBlockRenderers.set("paragraph", renderStatementParagraph);
statementBlockRenderers.set("table", renderStatementTable);

export function registerProblemStatementBlockRenderer(type, renderer) {
  if (typeof type !== "string" || !type.trim() || typeof renderer !== "function") {
    throw new TypeError("A statement block renderer requires a type and renderer function.");
  }
  if (statementBlockRenderers.has(type)) {
    throw new Error("A statement block renderer is already registered for [" + type + "].");
  }
  statementBlockRenderers.set(type, renderer);
}

export function renderProblemStatementDocument(statement) {
  if (!isProblemStatementDocument(statement)) {
    throw new TypeError("A problem statement document must contain an ordered block array.");
  }
  return statement.blocks.map((block, index) => {
    const renderer = statementBlockRenderers.get(block.type);
    if (!renderer) {
      throw new TypeError("No problem statement renderer is registered for block type [" + block.type + "] at index " + index + ".");
    }
    const html = renderer(block);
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

  const unitSpan = (key, tex) =>
    `<span class="interactive-unit" data-var="${key}">$${tex}$</span>`;

  function valueWithUnit(key) {
    const meta = getMeta(key);
    const unit = S._u?.[key] || meta.unit || "";
    const isScientific = Boolean(S._sciVars && S._sciVars.has(key));
    const formatted = formatGivenValue(S[key], meta, true, unit, { scientific: isScientific });
    let value = `$${formatted}$`;
    if (unit && unit !== "dimless" && unit !== "ratio") {
      const unitTex = unitToTex(unit, true, meta.dimension);
      if (unit === "%") value = `$${formatted}$${unitSpan(key, "\\%")}`;
      else if (unit.startsWith("°")) value = `$${formatted}$${unitSpan(key, unitTex)}`;
      else value = `$${formatted}$${unitSpan(key, `\\,${unitTex}`)}`;
    }
    return value;
  }

  function given(key) {
    const poly = getPolymorphicMeta(key);
    return `${poly.name}&nbsp;<span class="math-token">(<span class="interactive-var" data-var="${key}">$${poly.symbol}$</span> = ${valueWithUnit(key)})</span>`;
  }

  function seriesValue(key) {
    const poly = getPolymorphicMeta(key);
    return `<span class="math-token"><span class="interactive-var" data-var="${key}">$${poly.symbol}$</span> = ${valueWithUnit(key)}</span>`;
  }

  function goal(key, index, total) {
    const poly = getPolymorphicMeta(key);
    const meta = getMeta(key);
    const unit = S._u?.[key] || meta.unit || "";
    let unitText = "";
    if (unit && unit !== "dimless" && unit !== "ratio") {
      unitText = ` in ${unitSpan(key, unitToTex(unit, true, meta.dimension))}`;
    }
    const prefix = total > 1 ? `(${index + 1}) ` : "";
    return `${prefix}<strong>${poly.name}</strong>&nbsp;<span class="math-token">(<span class="interactive-var" data-var="${key}">$${poly.symbol}$</span>)</span>${unitText}`;
  }

  return { getMeta, getPolymorphicMeta, given, seriesValue, goal };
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
      { text: String(item.index ?? item.order + 1) },
      { html: formatter.seriesValue(item.key) }
    ])
  });
}

export function buildProblemStatement(givens, visibleGoals, S, varsDb = {}, topicConfig = {}) {
  if (typeof topicConfig.statementBuilder === "function") {
    const custom = topicConfig.statementBuilder(givens, visibleGoals, S, varsDb, topicConfig);
    if (typeof custom === "string") return custom;
    if (isProblemStatementDocument(custom)) return renderProblemStatementDocument(custom);
    throw new TypeError("A custom problem statement builder must return a string or statement document.");
  }

  const givenKeys = Array.isArray(givens) ? givens : [];
  const goalKeys = Array.isArray(visibleGoals) ? visibleGoals : [];
  const formatter = createStatementFormatter(S, varsDb);
  const goalStrings = goalKeys.map((key, index) => formatter.goal(key, index, goalKeys.length));
  const systemNoun = topicConfig.noun || `${topicConfig.title || "Mechanical"} system`;
  const article = "aeiou".includes((systemNoun[0] || "").toLowerCase()) ? "An" : "A";
  const goalsFormatted = goalStrings.length > 2
    ? goalStrings.slice(0, -1).join(", ") + ", and " + goalStrings[goalStrings.length - 1]
    : goalStrings.join(" and ");
  const lead = `${article} ${systemNoun} operates with the following specifications:`;

  const seriesGroups = buildSeriesGroups(givenKeys, formatter);
  if (seriesGroups.size === 0) {
    const parts = givenKeys.map(key => formatter.given(key));
    return `${lead} ${parts.join(", ")}. Determine: ${goalsFormatted}.`;
  }

  const blocks = [statementParagraph(lead)];
  const pendingParts = [];
  const emittedSeries = new Set();
  const flushParts = () => {
    if (pendingParts.length === 0) return;
    blocks.push(statementParagraph(pendingParts.join(", ") + "."));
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
  blocks.push(statementParagraph(`Determine: ${goalsFormatted}.`));
  return renderProblemStatementDocument(createProblemStatementDocument(blocks));
}
