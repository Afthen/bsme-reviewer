/**
 * Student-facing problem statement composition.
 *
 * Statements are ordered semantic documents. Topic data describes values and
 * collection membership; shared composers and renderers decide presentation.
 * Topics do not author HTML or fixed page positions.
 */
import { CONSTANTS_DB } from "./constants_registry.js";
import { formatGivenValue } from "./dimensions.js";
import { unitToTex } from "../cas/units/definitions.js";
import {
  buildStatementIR,
  composeStatementIR,
  createStatementChooser,
  attachStatementMetadata
} from "./statement_ir.js";

const BLOCK_RENDERERS = new Map();
const INLINE_RENDERERS = new Map();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderInlineContent(segments = []) {
  if (!Array.isArray(segments)) {
    throw new TypeError("Inline statement content must be an array of semantic segments.");
  }
  return segments.map(segment => {
    if (!segment || typeof segment.type !== "string") {
      throw new TypeError("Every inline statement segment requires a type.");
    }
    const renderer = INLINE_RENDERERS.get(segment.type);
    if (!renderer) {
      throw new RangeError("No inline statement renderer is registered for segment type: " + segment.type);
    }
    const html = renderer(segment, renderInlineContent);
    if (typeof html !== "string") {
      throw new TypeError("Inline statement renderer [" + segment.type + "] must return HTML.");
    }
    return html;
  }).join("");
}

export function registerProblemStatementInlineRenderer(type, renderer) {
  if (typeof type !== "string" || !type.trim() || typeof renderer !== "function") {
    throw new TypeError("A statement inline renderer requires a non-empty type and a renderer function.");
  }
  if (INLINE_RENDERERS.has(type)) {
    throw new Error("A problem statement inline renderer is already registered for segment type: " + type);
  }
  INLINE_RENDERERS.set(type, renderer);
  return () => {
    if (INLINE_RENDERERS.get(type) === renderer) INLINE_RENDERERS.delete(type);
  };
}

registerProblemStatementInlineRenderer("text", segment => escapeHtml(segment.text));
registerProblemStatementInlineRenderer("strong", (segment, renderChildren) => {
  if (!Array.isArray(segment.children)) throw new TypeError("A strong segment requires child segments.");
  return "<strong>" + renderChildren(segment.children) + "</strong>";
});
registerProblemStatementInlineRenderer("variable", segment => {
  if (typeof segment.variable !== "string" || !segment.variable ||
      typeof segment.symbol !== "string" || !segment.symbol) {
    throw new TypeError("A variable segment requires a variable key and symbol.");
  }
  return '<span class="interactive-var" data-var="' + escapeHtml(segment.variable) +
    '">$' + escapeHtml(segment.symbol) + "$</span>";
});
registerProblemStatementInlineRenderer("unit", segment => {
  if (typeof segment.variable !== "string" || !segment.variable ||
      typeof segment.tex !== "string" || !segment.tex) {
    throw new TypeError("A unit segment requires a variable key and TeX unit.");
  }
  return '<span class="interactive-unit" data-var="' + escapeHtml(segment.variable) +
    '">$' + escapeHtml(segment.tex) + "$</span>";
});
registerProblemStatementInlineRenderer("tex", segment => {
  if (typeof segment.tex !== "string") throw new TypeError("A TeX segment requires a TeX string.");
  return "$" + escapeHtml(segment.tex) + "$";
});
registerProblemStatementInlineRenderer("math-group", (segment, renderChildren) => {
  if (!Array.isArray(segment.children)) throw new TypeError("A math-group segment requires child segments.");
  return '<span class="math-token">(' + renderChildren(segment.children) + ")</span>";
});

export function registerProblemStatementBlockRenderer(type, renderer) {
  if (typeof type !== "string" || !type.trim() || typeof renderer !== "function") {
    throw new TypeError("A statement block renderer requires a non-empty type and a renderer function.");
  }
  if (BLOCK_RENDERERS.has(type)) {
    throw new Error("A problem statement renderer is already registered for block type: " + type);
  }
  BLOCK_RENDERERS.set(type, renderer);
  return () => {
    if (BLOCK_RENDERERS.get(type) === renderer) BLOCK_RENDERERS.delete(type);
  };
}

registerProblemStatementBlockRenderer("paragraph", block =>
  '<p class="statement-paragraph">' + renderInlineContent(block.content || []) + "</p>"
);

registerProblemStatementBlockRenderer("table", block => {
  if (!Array.isArray(block.columns) || block.columns.length === 0 ||
      !Array.isArray(block.rows) || block.rows.length === 0) {
    throw new TypeError("A statement table requires at least one column and one row.");
  }
  if (block.caption !== undefined && typeof block.caption !== "string") {
    throw new TypeError("A statement table caption must be text.");
  }
  if (block.columns.some(column =>
    !column || typeof column.label !== "string" || !column.label.trim())) {
    throw new TypeError("Every statement table column requires a non-empty label.");
  }
  const caption = block.caption
    ? "<caption>" + escapeHtml(block.caption) + "</caption>"
    : "";
  const headers = block.columns
    .map(column => '<th scope="col">' + escapeHtml(column.label) + "</th>")
    .join("");
  const rows = block.rows.map((row, rowIndex) => {
    if (!row || !Array.isArray(row.cells) || row.cells.length !== block.columns.length) {
      throw new TypeError("Statement table row " + rowIndex + " must provide one cell per column.");
    }
    const cells = block.columns.map((column, index) => {
      const cell = row.cells[index];
      let content;
      if (Array.isArray(cell?.content)) {
        content = renderInlineContent(cell.content);
      } else if (cell && typeof cell === "object" && typeof cell.text === "string") {
        content = escapeHtml(cell.text);
      } else if (typeof cell === "string" || typeof cell === "number") {
        content = escapeHtml(cell);
      } else {
        throw new TypeError("Statement table cells must contain text or typed inline content.");
      }
      const tag = column.rowHeader ? "th" : "td";
      const scope = column.rowHeader ? ' scope="row"' : "";
      return "<" + tag + scope + ">" + content + "</" + tag + ">";
    }).join("");
    return "<tr>" + cells + "</tr>";
  }).join("");
  return '<figure class="problem-statement-table"><div class="problem-statement-table-scroll"><table>' +
    caption + "<thead><tr>" + headers + "</tr></thead><tbody>" + rows +
    "</tbody></table></div></figure>";
});

export function renderProblemStatementDocument(blocks) {
  if (!Array.isArray(blocks)) {
    throw new TypeError("A problem statement document must be an ordered array of content blocks.");
  }
  return blocks.map(block => {
    if (!block || typeof block.type !== "string") {
      throw new TypeError("Every problem statement block requires a type.");
    }
    const renderer = BLOCK_RENDERERS.get(block.type);
    if (!renderer) throw new RangeError("No problem statement renderer is registered for block type: " + block.type);
    return renderer(block);
  }).join("");
}

export function composeProblemStatementBlocks(openingBlock, contentBlocks, closingBlock, choosePosition = Math.random) {
  if (!openingBlock || !closingBlock || !Array.isArray(contentBlocks) || typeof choosePosition !== "function") {
    throw new TypeError("Statement composition requires opening and closing blocks, content blocks, and a position chooser.");
  }
  const blocks = [openingBlock, closingBlock];
  for (const block of contentBlocks) {
    const choice = choosePosition();
    if (!Number.isFinite(choice) || choice < 0 || choice >= 1) {
      throw new RangeError("A statement block position choice must be in the interval [0, 1).");
    }
    const insertionIndex = 1 + Math.floor(choice * (blocks.length - 1));
    blocks.splice(insertionIndex, 0, block);
  }
  return blocks;
}

function formatGivenContent(variable, system, varsDb, getPolymorphicMeta, includeName) {
  const meta = varsDb[variable] || CONSTANTS_DB[variable] || {};
  const unit = system._u?.[variable] || meta.unit || "";
  const poly = getPolymorphicMeta(variable);
  const isScientific = Boolean(system._sciVars && system._sciVars.has(variable));
  const formattedValue = formatGivenValue(system[variable], meta, true, unit, { scientific: isScientific });
  const assignment = [{
    type: "variable",
    variable,
    symbol: poly.symbol
  }, {
    type: "text",
    text: " = "
  }, {
    type: "tex",
    tex: formattedValue
  }];

  if (unit && unit !== "dimless" && unit !== "ratio") {
    const unitTex = unit === "%"
      ? "\\%"
      : (unit.startsWith("°") ? unitToTex(unit, true, meta.dimension) : "\\," + unitToTex(unit, true, meta.dimension));
    assignment.push({ type: "unit", variable, tex: unitTex });
  }

  const segments = [{ type: "math-group", children: assignment }];
  if (!includeName) return segments;
  return [{ type: "text", text: poly.name + "\u00a0" }, ...segments];
}

function collectionGroups(givens, varsDb, system, getPolymorphicMeta) {
  const groups = new Map();
  const scalarGivens = [];

  for (const variable of givens) {
    const meta = varsDb[variable] || CONSTANTS_DB[variable] || {};
    const collection = meta.statementCollection;
    if (!collection) {
      scalarGivens.push(variable);
      continue;
    }

    if (typeof collection.id !== "string" || !collection.id.trim() ||
        !Number.isSafeInteger(collection.index) || collection.index < 0 ||
        typeof collection.columnId !== "string" || !collection.columnId.trim() ||
        typeof collection.title !== "string" || !collection.title.trim() ||
        typeof collection.rowLabel !== "string" || !collection.rowLabel.trim() ||
        typeof collection.columnLabel !== "string" || !collection.columnLabel.trim() ||
        !Number.isSafeInteger(collection.columnOrder) ||
        (collection.rowName !== undefined &&
          (typeof collection.rowName !== "string" || !collection.rowName.trim()))) {
      throw new TypeError("Variable [" + variable + "] has incomplete statementCollection metadata.");
    }

    if (!groups.has(collection.id)) {
      groups.set(collection.id, {
        id: collection.id,
        title: collection.title,
        rowLabel: collection.rowLabel,
        columns: new Map(),
        rows: new Map()
      });
    }
    const group = groups.get(collection.id);
    if (group.title !== collection.title || group.rowLabel !== collection.rowLabel) {
      throw new TypeError("Statement collection [" + collection.id + "] has inconsistent table metadata.");
    }

    const existingColumn = group.columns.get(collection.columnId);
    if (existingColumn) {
      if (existingColumn.label !== collection.columnLabel ||
          existingColumn.order !== collection.columnOrder) {
        throw new TypeError("Statement collection [" + collection.id + "] has inconsistent column metadata.");
      }
    } else {
      group.columns.set(collection.columnId, {
        id: collection.columnId,
        label: collection.columnLabel,
        order: collection.columnOrder
      });
    }

    if (!group.rows.has(collection.index)) {
      group.rows.set(collection.index, {
        index: collection.index,
        rowName: collection.rowName || null,
        cells: new Map()
      });
    }
    const row = group.rows.get(collection.index);
    if (row.rowName !== (collection.rowName || null)) {
      throw new TypeError("Statement collection [" + collection.id + "] has inconsistent row labels at index " +
        collection.index + ".");
    }
    if (row.cells.has(collection.columnId)) {
      throw new TypeError("Statement collection [" + collection.id + "] has a duplicate cell at index " +
        collection.index + " for column [" + collection.columnId + "].");
    }
    row.cells.set(
      collection.columnId,
      { content: formatGivenContent(variable, system, varsDb, getPolymorphicMeta, false) }
    );
  }

  return {
    scalarGivens,
    tables: [...groups.values()].map(group => {
      const columns = [...group.columns.values()]
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
      if (new Set(columns.map(column => column.order)).size !== columns.length) {
        throw new TypeError("Statement collection [" + group.id + "] has duplicate column orders.");
      }
      const rows = [...group.rows.values()]
        .sort((a, b) => a.index - b.index)
        .map(row => ({
          cells: [
            { text: row.rowName || String(row.index) },
            ...columns.map(column => row.cells.get(column.id) || { text: "—" })
          ]
        }));
      return {
        type: "table",
        caption: group.title,
        columns: [{ id: "row", label: group.rowLabel, rowHeader: true }, ...columns],
        rows
      };
    })
  };
}
function joinInlineGroups(groups) {
  const result = [];
  groups.forEach((group, index) => {
    if (index) result.push({ type: "text", text: ", " });
    result.push(...group);
  });
  return result;
}

function joinGoalGroups(groups) {
  const result = [];
  groups.forEach((group, index) => {
    if (index) {
      const separator = groups.length === 2
        ? " and "
        : (index === groups.length - 1 ? ", and " : ", ");
      result.push({ type: "text", text: separator });
    }
    result.push(...group);
  });
  return result;
}

function buildGoalContent(visibleGoals, system, varsDb, getPolymorphicMeta) {
  const goals = visibleGoals.map((variable, index) => {
    const poly = getPolymorphicMeta(variable);
    const meta = varsDb[variable] || CONSTANTS_DB[variable] || {};
    const unit = system._u?.[variable] || meta.unit || "";
    const segments = [];
    if (visibleGoals.length > 1) {
      segments.push({ type: "text", text: "(" + (index + 1) + ") " });
    }
    segments.push({
      type: "strong",
      children: [{ type: "text", text: poly.name }]
    });
    segments.push({ type: "text", text: " " });
    segments.push({
      type: "math-group",
      children: [{ type: "variable", variable, symbol: poly.symbol }]
    });
    if (unit && unit !== "dimless" && unit !== "ratio") {
      segments.push({ type: "text", text: " in " });
      segments.push({
        type: "unit",
        variable,
        tex: unitToTex(unit, true, meta.dimension)
      });
    }
    return segments;
  });
  return joinGoalGroups(goals);
}

let statementSeedCounter = 0;

function nextStatementSeed(topicConfig) {
  statementSeedCounter = (statementSeedCounter + 1) >>> 0;
  return (topicConfig.id || topicConfig.title || "topic") + ":" + Date.now() + ":" + statementSeedCounter;
}

export function buildProblemStatementDocument(
  givens, visibleGoals, system, varsDb = {}, topicConfig = {}, statementContext = {}
) {
  system._displayNames = system._displayNames || {};
  system._displaySymbols = system._displaySymbols || {};
  const seed = statementContext.seed ?? nextStatementSeed(topicConfig);
  const displayChooser = createStatementChooser(String(seed) + ":display");
  const compositionChooser = typeof statementContext.chooseComposition === "function"
    ? statementContext.chooseComposition
    : createStatementChooser(String(seed) + ":composition");
  const blockChooser = createStatementChooser(String(seed) + ":blocks");

  function chooseIndex(length) {
    const choice = displayChooser();
    if (!Number.isFinite(choice) || choice < 0 || choice >= 1) {
      throw new RangeError("A statement display choice must be in the interval [0, 1).");
    }
    return Math.floor(choice * length);
  }

  function getPolymorphicMeta(variable) {
    const meta = varsDb[variable] || CONSTANTS_DB[variable] || {};
    if (!system._displayNames[variable]) {
      const names = meta.nameAliases?.length ? meta.nameAliases : [meta.name || variable];
      system._displayNames[variable] = names[chooseIndex(names.length)];
    }
    if (!system._displaySymbols[variable]) {
      const symbols = meta.symbolAliases?.length ? meta.symbolAliases : [meta.symbol || variable];
      system._displaySymbols[variable] = symbols[chooseIndex(symbols.length)];
    }
    return { name: system._displayNames[variable], symbol: system._displaySymbols[variable] };
  }

  const displayMeta = {};
  for (const variable of new Set([...givens, ...visibleGoals])) {
    displayMeta[variable] = getPolymorphicMeta(variable);
  }
  const ir = buildStatementIR({
    givens,
    visibleGoals,
    system,
    varsDb,
    constantsDb: CONSTANTS_DB,
    topicConfig,
    displayMeta,
    selectedPath: statementContext.selectedPath
  });
  const composition = composeStatementIR(ir, compositionChooser);

  if (typeof topicConfig.statementComposer === "function") {
    const custom = topicConfig.statementComposer(
      givens, visibleGoals, system, varsDb, composeProblemStatementBlocks,
      statementContext, ir, composition, compositionChooser
    );
    if (!Array.isArray(custom)) {
      throw new TypeError("A topic statementComposer must return an ordered semantic block array.");
    }
    return attachStatementMetadata([...custom], ir, composition);
  }

  let grouped;
  if (ir.validation.collectionsSupported) {
    try {
      grouped = collectionGroups(givens, varsDb, system, getPolymorphicMeta);
    } catch {
      grouped = { scalarGivens: [...givens], tables: [] };
    }
  } else {
    grouped = { scalarGivens: [...givens], tables: [] };
  }
  const scalarGroups = grouped.scalarGivens.map(variable =>
    formatGivenContent(variable, system, varsDb, getPolymorphicMeta, true)
  );
  const systemNoun = topicConfig.noun || (topicConfig.title || "Mechanical") + " system";
  const article = "aeiou".includes((systemNoun[0] || "").toLowerCase()) ? "An" : "A";

  const opening = {
    type: "paragraph",
    content: [{
      type: "text",
      text: article + " " + systemNoun + " operates with the following specifications:"
    }]
  };
  const contentBlocks = [];
  if (scalarGroups.length) {
    contentBlocks.push({
      type: "paragraph",
      content: [...joinInlineGroups(scalarGroups), { type: "text", text: "." }]
    });
  }
  contentBlocks.push(...grouped.tables);

  const closing = {
    type: "paragraph",
    content: [
      { type: "text", text: "Determine: " },
      ...buildGoalContent(visibleGoals, system, varsDb, getPolymorphicMeta),
      { type: "text", text: "." }
    ]
  };
  return attachStatementMetadata(composeProblemStatementBlocks(opening, contentBlocks, closing, blockChooser), ir, composition);
}

export function buildProblemStatement(givens, visibleGoals, system, varsDb = {}, topicConfig = {}, statementContext = {}) {
  return renderProblemStatementDocument(
    buildProblemStatementDocument(givens, visibleGoals, system, varsDb, topicConfig, statementContext)
  );
}
