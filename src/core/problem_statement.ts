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
  validateStatementComposition,
  attachStatementMetadata
} from "./statement_ir.js";
import type {
  StatementIR, StatementComposition, StatementCompositionCandidate, StatementFact,
  SystemFact, GivenFact, GoalFact, CollectionFact, TableNode, StatementDocument,
  MetadataDatabase, StatementTopicConfig, StatementDisplay, SelectedPathStep
} from "./statement_ir.js";

export type InlineSegment =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "strong"; readonly children: readonly InlineSegment[] }
  | { readonly type: "variable"; readonly variable: string; readonly symbol: string }
  | { readonly type: "unit"; readonly variable: string; readonly tex: string }
  | { readonly type: "tex"; readonly tex: string }
  | { readonly type: "math-group"; readonly children: readonly InlineSegment[] };
export interface ParagraphBlock {
  readonly type: "paragraph";
  readonly role: string;
  readonly content: readonly InlineSegment[];
  readonly sourceFactIds: readonly string[];
}
export interface TableColumn {
  readonly id: string;
  readonly label: string;
  readonly rowHeader?: boolean;
}
export type TableCell = string | number | { readonly text: string } | { readonly content: readonly InlineSegment[] };
export interface TableRow { readonly cells: readonly TableCell[] }
export interface TableBlock {
  readonly type: "table";
  readonly caption?: string;
  readonly columns: readonly TableColumn[];
  readonly rows: readonly TableRow[];
  readonly sourceFactIds: readonly string[];
  readonly role?: string;
}
export type StatementBlock = ParagraphBlock | TableBlock;
export type InlineRenderer = (segment: unknown, renderChildren: (segments: readonly InlineSegment[]) => string) => string;
export type BlockRenderer = (block: unknown) => string;
export interface ProblemStatementSystem {
  [key: string]: unknown;
  _u?: Readonly<Record<string, string>>;
  _sciVars?: ReadonlySet<string>;
  _displayNames?: Record<string, string>;
  _displaySymbols?: Record<string, string>;
}
export interface ProblemStatementContext {
  readonly seed?: unknown;
  readonly chooseComposition?: () => number;
  readonly selectedPath?: readonly SelectedPathStep[] | null;
}
export type ProblemStatementComposer = (
  givens: readonly string[],
  visibleGoals: readonly string[],
  system: ProblemStatementSystem,
  varsDb: MetadataDatabase,
  composeBlocks: typeof composeProblemStatementBlocks,
  context: ProblemStatementContext,
  ir: StatementIR,
  composition: StatementComposition,
  chooser: () => number
) => readonly StatementBlock[];
export interface ProblemStatementTopicConfig extends StatementTopicConfig {
  readonly statementComposer?: ProblemStatementComposer;
}
export type ProblemStatementDocument = StatementBlock[] & StatementDocument;


const BLOCK_RENDERERS = new Map<string, BlockRenderer>();
const INLINE_RENDERERS = new Map<string, InlineRenderer>();

function escapeHtml(value: unknown): string {
  const entities: Readonly<Record<string, string>> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  };
  return String(value ?? "").replace(/[&<>"']/g, character => entities[character] ?? character);
}

function renderInlineContent(segments: readonly InlineSegment[] = []): string {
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

export function registerProblemStatementInlineRenderer(type: string, renderer: InlineRenderer): () => void {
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

registerProblemStatementInlineRenderer("text", value => escapeHtml((value as Extract<InlineSegment, { type: "text" }>).text));
registerProblemStatementInlineRenderer("strong", (value, renderChildren) => {
  const segment = value as Extract<InlineSegment, { type: "strong" }>;
  if (!Array.isArray(segment.children)) throw new TypeError("A strong segment requires child segments.");
  return "<strong>" + renderChildren(segment.children) + "</strong>";
});
registerProblemStatementInlineRenderer("variable", value => {
  const segment = value as Extract<InlineSegment, { type: "variable" }>;
  if (typeof segment.variable !== "string" || !segment.variable ||
      typeof segment.symbol !== "string" || !segment.symbol) {
    throw new TypeError("A variable segment requires a variable key and symbol.");
  }
  return '<span class="interactive-var" data-var="' + escapeHtml(segment.variable) +
    '">$' + escapeHtml(segment.symbol) + "$</span>";
});
registerProblemStatementInlineRenderer("unit", value => {
  const segment = value as Extract<InlineSegment, { type: "unit" }>;
  if (typeof segment.variable !== "string" || !segment.variable ||
      typeof segment.tex !== "string" || !segment.tex) {
    throw new TypeError("A unit segment requires a variable key and TeX unit.");
  }
  return '<span class="interactive-unit" data-var="' + escapeHtml(segment.variable) +
    '">$' + escapeHtml(segment.tex) + "$</span>";
});
registerProblemStatementInlineRenderer("tex", value => {
  const segment = value as Extract<InlineSegment, { type: "tex" }>;
  if (typeof segment.tex !== "string") throw new TypeError("A TeX segment requires a TeX string.");
  return "$" + escapeHtml(segment.tex) + "$";
});
registerProblemStatementInlineRenderer("math-group", (value, renderChildren) => {
  const segment = value as Extract<InlineSegment, { type: "math-group" }>;
  if (!Array.isArray(segment.children)) throw new TypeError("A math-group segment requires child segments.");
  return '<span class="math-token">(' + renderChildren(segment.children) + ")</span>";
});

export function registerProblemStatementBlockRenderer(type: string, renderer: BlockRenderer): () => void {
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

registerProblemStatementBlockRenderer("paragraph", value => {
  const block = value as ParagraphBlock;
  return '<p class="statement-paragraph">' + renderInlineContent(block.content || []) + "</p>";
});

registerProblemStatementBlockRenderer("table", value => {
  const block = value as TableBlock;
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

export function renderProblemStatementDocument(blocks: readonly StatementBlock[]): string {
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

export function composeProblemStatementBlocks(openingBlock: StatementBlock, contentBlocks: readonly StatementBlock[], closingBlock: StatementBlock, choosePosition: () => number = Math.random): StatementBlock[] {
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

function formatGivenFactContent(fact: GivenFact, includeName: boolean = true): InlineSegment[] {
  if (!fact || fact.kind !== "given") {
    throw new TypeError("Only explicit given facts can be formatted as supplied quantities.");
  }
  const payload = fact.payload;
  const meta = {
    isConstant: payload.isConstant,
    display: payload.display,
    unit: payload.unit,
    dimension: typeof payload.dimension === "string" ? payload.dimension : undefined
  };
  const formattedValue = formatGivenValue(
    payload.value as number,
    meta,
    true,
    payload.unit,
    { scientific: payload.scientific }
  );
  const assignment: InlineSegment[] = [{
    type: "variable",
    variable: payload.variable,
    symbol: payload.symbol
  }, {
    type: "text",
    text: " = "
  }, {
    type: "tex",
    tex: formattedValue
  }];

  if (payload.unit && payload.unit !== "dimless" && payload.unit !== "ratio") {
    const unitTex = payload.unit === "%"
      ? "\\%"
      : (payload.unit.startsWith("°")
        ? unitToTex(payload.unit, true, typeof payload.dimension === "string" ? payload.dimension : undefined)
        : "\\," + unitToTex(payload.unit, true, typeof payload.dimension === "string" ? payload.dimension : undefined));
    assignment.push({ type: "unit", variable: payload.variable, tex: unitTex });
  }

  const math: InlineSegment = { type: "math-group", children: assignment };
  return includeName
    ? [{ type: "text", text: payload.name + "\u00a0" }, math]
    : [math];
}

function formatGoalFactContent(fact: GoalFact): InlineSegment[] {
  if (!fact || fact.kind !== "goal") {
    throw new TypeError("Only visible goal facts can be formatted as requested outputs.");
  }
  const payload = fact.payload;
  const segments: InlineSegment[] = [{
    type: "strong",
    children: [{ type: "text", text: payload.name }]
  }, {
    type: "text",
    text: " "
  }, {
    type: "math-group",
    children: [{ type: "variable", variable: payload.variable, symbol: payload.symbol }]
  }];
  if (payload.unit && payload.unit !== "dimless" && payload.unit !== "ratio") {
    segments.push({ type: "text", text: " in " });
    segments.push({
      type: "unit",
      variable: payload.variable,
      tex: unitToTex(payload.unit, true, typeof payload.dimension === "string" ? payload.dimension : undefined)
    });
  }
  return segments;
}

function joinInlineGroups(groups: readonly (readonly InlineSegment[])[]): InlineSegment[] {
  const result: InlineSegment[] = [];
  groups.forEach((group, index) => {
    if (index) result.push({ type: "text", text: ", " });
    result.push(...group);
  });
  return result;
}

function joinGoalGroups(groups: readonly (readonly InlineSegment[])[]): InlineSegment[] {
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

function paragraphBlock(content: readonly InlineSegment[], sourceFactIds: readonly string[], role: string): ParagraphBlock {
  return {
    type: "paragraph",
    role,
    content,
    sourceFactIds: [...sourceFactIds]
  };
}

function renderSystemFact(fact: SystemFact, layout: string): ParagraphBlock {
  const noun = fact.payload.noun || fact.payload.title || "system";
  const article = "aeiou".includes((noun[0] || "").toLowerCase()) ? "An" : "A";
  const text = layout === "specification"
    ? article + " " + noun + " is described by the following supplied quantities:"
    : article + " " + noun + " operates with the following specifications:";
  return paragraphBlock([{ type: "text", text }], [fact.id], "system");
}

function renderGoalsParagraph(goalFacts: readonly GoalFact[], systemFact: SystemFact, layout: string): ParagraphBlock {
  const goalGroups = goalFacts.map(formatGoalFactContent);
  const content: InlineSegment[] = [];
  if (layout === "question-first") {
    const noun = systemFact.payload.noun || systemFact.payload.title || "system";
    const article = "aeiou".includes((noun[0] || "").toLowerCase()) ? "an" : "a";
    content.push({ type: "text", text: "Determine " });
    content.push(...joinGoalGroups(goalGroups));
    content.push({
      type: "text",
      text: " for " + article + " " + noun + " under the following supplied conditions."
    });
    return paragraphBlock(content, [systemFact.id, ...goalFacts.map(fact => fact.id)], "goals");
  }
  content.push({ type: "text", text: "Determine: " });
  content.push(...joinGoalGroups(goalGroups));
  content.push({ type: "text", text: "." });
  return paragraphBlock(content, goalFacts.map(fact => fact.id), "goals");
}

function renderCollectionNode(ir: StatementIR, collectionFact: CollectionFact, node: TableNode): StatementBlock[] {
  const payload = collectionFact.payload;
  const byId = new Map<string, StatementFact>(ir.facts.map(fact => [fact.id, fact]));
  const columns = payload.columns;
  const rows = payload.rows;
  const sourceFactIds = [collectionFact.id, ...payload.cellFactIds];
  const useTable = rows.length >= 2 && columns.length >= 2;

  if (useTable) {
    return [{
      type: "table",
      caption: payload.title,
      columns: [
        { id: "row", label: payload.rowLabel, rowHeader: true },
        ...columns.map(column => ({ id: column.id, label: column.label }))
      ],
      rows: rows.map(row => ({
        cells: [
          { text: row.rowName || String(row.index) },
          ...columns.map(column => {
            const factId = row.cellFactIds[columns.findIndex(item => item.id === column.id)];
            const fact = factId ? byId.get(factId) : null;
            return fact?.kind === "given" ? { content: formatGivenFactContent(fact, false) } : { text: "—" };
          })
        ]
      })),
      sourceFactIds,
      role: "collection"
    }];
  }

  return rows.map((row, rowIndex) => {
    const content: InlineSegment[] = [{
      type: "text",
      text: (rowIndex === 0 ? payload.title + " — " : "") + payload.rowLabel + " " + (row.rowName || String(row.index)) + ": "
    }];
    columns.forEach((column, index) => {
      if (index) content.push({ type: "text", text: ", " });
      content.push({ type: "text", text: column.label + " = " });
      const factId = row.cellFactIds[index];
      const fact = factId ? byId.get(factId) : null;
      if (fact?.kind === "given") content.push(...formatGivenFactContent(fact, false));
      else content.push({ type: "text", text: "—" });
    });
    content.push({ type: "text", text: "." });
    const rowFactIds = row.cellFactIds.filter((factId): factId is string => Boolean(factId));
    return paragraphBlock(
      content,
      [...(rowIndex === 0 ? [collectionFact.id] : []), ...rowFactIds],
      "collection"
    );
  });
}

export function renderProblemStatementComposition(ir: StatementIR, candidate: StatementCompositionCandidate): StatementBlock[] {
  const validation = validateStatementComposition(ir, candidate);
  if (!validation.valid) {
    throw new TypeError("Cannot render an invalid statement composition: " + validation.errors.join(", "));
  }
  const byId = new Map<string, StatementFact>(ir.facts.map(fact => [fact.id, fact]));
  const systemFactCandidate = byId.get(ir.systemFactId);
  if (!systemFactCandidate || systemFactCandidate.kind !== "system") throw new TypeError("Statement IR has no valid system fact.");
  const systemFact: SystemFact = systemFactCandidate;
  const blocks: StatementBlock[] = [];

  for (const node of candidate.root.children) {
    if (node.kind === "fact") {
      const fact = byId.get(node.factId);
      if (fact?.kind === "system" && candidate.layout !== "question-first") {
        blocks.push(renderSystemFact(fact, candidate.layout));
      }
      continue;
    }

    if (node.kind === "paragraph") {
      const facts: Array<StatementFact | undefined> = node.children.flatMap(child => child.kind === "fact" ? [byId.get(child.factId)] : []);
      if (node.role === "givens") {
        const givenFacts = facts.filter((fact): fact is GivenFact => fact?.kind === "given");
        const content = joinInlineGroups(givenFacts.map(fact => formatGivenFactContent(fact, true)));
        if (content.length) {
          content.push({ type: "text", text: "." });
          blocks.push(paragraphBlock(content, givenFacts.map(fact => fact.id), "givens"));
        }
      } else if (node.role === "given") {
        const fact = facts.find((candidate): candidate is GivenFact => candidate?.kind === "given");
        if (!fact) throw new TypeError("A given paragraph requires a given fact.");
        blocks.push(paragraphBlock(
          [...formatGivenFactContent(fact, true), { type: "text", text: "." } as const],
          [fact.id],
          "given"
        ));
      } else if (node.role === "goals") {
        blocks.push(renderGoalsParagraph(facts.filter((fact): fact is GoalFact => fact?.kind === "goal"), systemFact, candidate.layout));
      } else {
        throw new TypeError("Unsupported semantic paragraph role: " + String(node.role));
      }
      continue;
    }

    if (node.kind === "table") {
      const collectionFact = byId.get(node.collectionFactId);
      if (!collectionFact || collectionFact.kind !== "collection") throw new TypeError("A table node requires a collection fact.");
      blocks.push(...renderCollectionNode(ir, collectionFact, node));
      continue;
    }

    if (node.kind === "sequence") {
      // The selected solution path constrains composition order but is not student-facing content.
      continue;
    }

    throw new TypeError("Unsupported semantic composition node: " + String(node.kind));
  }

  const expectedFactIds = ir.visibleFactIds.filter(id =>
    byId.get(id)?.kind !== "selectedRelation"
  ).sort();
  const actualFactIds = blocks.flatMap(block => block.sourceFactIds || []).sort();
  if (JSON.stringify(expectedFactIds) !== JSON.stringify(actualFactIds)) {
    throw new TypeError("Rendered statement facts do not match the visible explicit fact projection.");
  }
  return blocks;
}

let statementSeedCounter = 0;

function nextStatementSeed(topicConfig: ProblemStatementTopicConfig): string {
  statementSeedCounter = (statementSeedCounter + 1) >>> 0;
  return (topicConfig.id || topicConfig.title || "topic") + ":" + Date.now() + ":" + statementSeedCounter;
}

export function buildProblemStatementDocument(
  givens: readonly string[],
  visibleGoals: readonly string[],
  system: ProblemStatementSystem,
  varsDb: MetadataDatabase = {},
  topicConfig: ProblemStatementTopicConfig = {},
  statementContext: ProblemStatementContext = {}
): ProblemStatementDocument {
  const displayNames = system._displayNames ?? (system._displayNames = {});
  const displaySymbols = system._displaySymbols ?? (system._displaySymbols = {});
  const seed = statementContext.seed ?? nextStatementSeed(topicConfig);
  const displayChooser = createStatementChooser(String(seed) + ":display");
  const compositionChooser = typeof statementContext.chooseComposition === "function"
    ? statementContext.chooseComposition
    : createStatementChooser(String(seed) + ":composition");

  function chooseIndex(length: number): number {
    const choice = displayChooser();
    if (!Number.isFinite(choice) || choice < 0 || choice >= 1) {
      throw new RangeError("A statement display choice must be in the interval [0, 1).");
    }
    return Math.floor(choice * length);
  }

  function getPolymorphicMeta(variable: string): StatementDisplay {
    const constantsDb = CONSTANTS_DB as unknown as MetadataDatabase;
    const meta = varsDb[variable] || constantsDb[variable] || {};
    if (!displayNames[variable]) {
      const nameAliases = Array.isArray(meta.nameAliases) ? meta.nameAliases as string[] : [];
      const names: readonly string[] = nameAliases.length ? nameAliases as string[] : [typeof meta.name === "string" ? meta.name : variable];
      displayNames[variable] = names[chooseIndex(names.length)] ?? variable;
    }
    if (!displaySymbols[variable]) {
      const symbolAliases = Array.isArray(meta.symbolAliases) ? meta.symbolAliases as string[] : [];
      const symbols: readonly string[] = symbolAliases.length ? symbolAliases as string[] : [meta.symbol || variable];
      displaySymbols[variable] = symbols[chooseIndex(symbols.length)] ?? variable;
    }
    const name = system._displayNames[variable];
    const symbol = system._displaySymbols[variable];
    if (!name || !symbol) throw new TypeError("A display name and symbol must resolve for " + variable + ".");
    return { name, symbol };
  }

  const displayMeta: Record<string, StatementDisplay> = {};
  for (const variable of new Set([...givens, ...visibleGoals])) {
    displayMeta[variable] = getPolymorphicMeta(variable);
  }
  const ir = buildStatementIR({
    givens,
    visibleGoals,
    system,
    varsDb,
    constantsDb: CONSTANTS_DB as unknown as MetadataDatabase,
    topicConfig,
    displayMeta,
    ...(statementContext.selectedPath !== undefined ? { selectedPath: statementContext.selectedPath } : {})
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

  return attachStatementMetadata(
    renderProblemStatementComposition(ir, composition.selected),
    ir,
    composition
  );
}

export function buildProblemStatement(
  givens: readonly string[],
  visibleGoals: readonly string[],
  system: ProblemStatementSystem,
  varsDb: MetadataDatabase = {},
  topicConfig: ProblemStatementTopicConfig = {},
  statementContext: ProblemStatementContext = {}
): string {
  return renderProblemStatementDocument(
    buildProblemStatementDocument(givens, visibleGoals, system, varsDb, topicConfig, statementContext)
  );
}
