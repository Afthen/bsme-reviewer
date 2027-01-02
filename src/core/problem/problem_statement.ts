/**
  * Student-facing problem statement composition.
  *
  * Statements are ordered semantic documents. Topic data describes values and
  * collection membership; shared composers and renderers decide presentation.
  * Topics do not author HTML or fixed page positions.
  */
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";
import { formatGivenValue, fmtSigFig } from "@core/physics/dimensions.js";
import { unitToTex } from "@cas/units/definitions.js";
import {
    buildStatementIR,
    composeStatementIR,
    createStatementChooser,
    validateStatementComposition,
    attachStatementMetadata
} from "./statement_ir.js";
import type {
    StatementBlock,
    StatementBlockRenderer,
    StatementCollectionFact,
    StatementComposition,
    StatementDisplayMeta,
    StatementFact,
    StatementGivenFact,
    StatementGoalFact,
    StatementIR,
    StatementInlineRenderer,
    StatementInlineSegment,
    StatementLayout,
    StatementSystem,
    StatementSystemFact,
    StatementTableNode,
    StatementTopicConfig,
    StatementContext,
    StatementVariableDatabase,
    StatementDocument
} from "./statement_types.js";

const BLOCK_RENDERERS = new Map<string, StatementBlockRenderer>();
const INLINE_RENDERERS = new Map<string, StatementInlineRenderer>();

function escapeHtml(value: unknown): string {
    const output: string[] = [];
    for (const character of String(value ?? "")) {
        switch (character) {
            case "&": output.push("&amp;"); break;
            case "<": output.push("&lt;"); break;
            case ">": output.push("&gt;"); break;
            case '"': output.push("&quot;"); break;
            case "'": output.push("&#39;"); break;
            default: output.push(character); break;
        }
    }
    return output.join("");
}

function renderInlineContent(segments: unknown = []): string {
    if (!Array.isArray(segments)) {
        throw new TypeError("Inline statement content must be an array of semantic segments.");
    }
    return segments.map((rawSegment: unknown) => {
        const segment = rawSegment as StatementInlineSegment;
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

export function registerProblemStatementInlineRenderer(type: string, renderer: StatementInlineRenderer): () => void {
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

export function registerProblemStatementBlockRenderer(type: string, renderer: StatementBlockRenderer): () => void {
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
    const columns = block.columns;
    const rowsData = block.rows;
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
    const headers = columns
        .map(column => '<th scope="col">' + escapeHtml(column.label) + "</th>")
        .join("");
    const rows = rowsData.map((row, rowIndex) => {
        if (!row || !Array.isArray(row.cells) || row.cells.length !== columns.length) {
            throw new TypeError("Statement table row " + rowIndex + " must provide one cell per column.");
        }
        const cells = columns.map((column, index) => {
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

export function renderProblemStatementDocument(blocks: unknown): string {
    if (!Array.isArray(blocks)) {
        throw new TypeError("A problem statement document must be an ordered array of content blocks.");
    }
    return blocks.map((rawBlock: unknown) => {
        const block = rawBlock as StatementBlock;
        if (!block || typeof block.type !== "string") {
            throw new TypeError("Every problem statement block requires a type.");
        }
        const renderer = BLOCK_RENDERERS.get(block.type);
        if (!renderer) throw new RangeError("No problem statement renderer is registered for block type: " + block.type);
        return renderer(block);
    }).join("");
}

export function composeProblemStatementBlocks(openingBlock: StatementBlock, contentBlocks: StatementBlock[], closingBlock: StatementBlock, choosePosition: () => number = Math.random): StatementBlock[] {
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

function formatRoundedGivenValue(value: number, scientific: boolean): string {
    const text = String(value);
    if (/^[-+]?\d+\.\d$/.test(text)) {
        const digits = text.replace(/^[-+]?/, "").replace(/^0*\.?/, "").replace(".", "").replace(/^0+/, "");
        if (digits.length <= 4) return fmtSigFig(value, digits.length, true, { scientific });
    }
    return fmtSigFig(Number(value.toPrecision(3)), 3, true, { scientific });
}

function formatGivenFactContent(fact: StatementGivenFact, includeName = true): StatementInlineSegment[] {
    if (!fact || fact.kind !== "given") {
        throw new TypeError("Only explicit given facts can be formatted as supplied quantities.");
    }
    const payload = fact.payload;
    const meta = {
        isConstant: payload.isConstant,
        display: payload.display,
        unit: payload.unit,
        dimension: payload.dimension
    };
    if (typeof payload.value !== "number") throw new TypeError("A given fact must contain a numeric value.");
    const display = payload.display;
    const nonNumericDisplay = typeof display === "string" && display.trim() !== "" &&
        !Number.isFinite(Number(display.replace(/\{,\}/g, "").replace(/,/g, "")));
    const formattedValue = payload.isConstant && nonNumericDisplay
        ? formatGivenValue(payload.value, meta, true, payload.unit, { scientific: payload.scientific })
        : formatRoundedGivenValue(payload.value, payload.scientific === true);
    const assignment: StatementInlineSegment[] = [{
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
                ? unitToTex(payload.unit, true, payload.dimension)
                : "\\," + unitToTex(payload.unit, true, payload.dimension));
        assignment.push({ type: "unit", variable: payload.variable, tex: unitTex });
    }

    const math = { type: "math-group", children: assignment };
    return includeName
        ? [{ type: "text", text: payload.name + "\u00a0" }, math]
        : [math];
}

function formatGoalFactContent(fact: StatementGoalFact): StatementInlineSegment[] {
    if (!fact || fact.kind !== "goal") {
        throw new TypeError("Only visible goal facts can be formatted as requested outputs.");
    }
    const payload = fact.payload;
    const segments: StatementInlineSegment[] = [{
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
            tex: unitToTex(payload.unit, true, payload.dimension)
        });
    }
    return segments;
}

function joinInlineGroups(groups: StatementInlineSegment[][]): StatementInlineSegment[] {
    const result: StatementInlineSegment[] = [];
    groups.forEach((group, index) => {
        if (index) result.push({ type: "text", text: ", " });
        result.push(...group);
    });
    return result;
}

function joinGoalGroups(groups: StatementInlineSegment[][]): StatementInlineSegment[] {
    const result: StatementInlineSegment[] = [];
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

function paragraphBlock(content: StatementInlineSegment[], sourceFactIds: string[], role: string): StatementBlock {
    return {
        type: "paragraph",
        role,
        content,
        sourceFactIds: [...sourceFactIds]
    };
}

function renderSystemFact(fact: StatementSystemFact, layout: StatementLayout, hasGivens: boolean): StatementBlock {
    const noun = fact.payload.noun || fact.payload.title || "system";
    const article = "aeiou".includes((noun[0] || "").toLowerCase()) ? "An" : "A";
    if (!hasGivens) {
        return paragraphBlock([{
            type: "text",
            text: article + " " + noun + " is the system under study."
        }], [fact.id], "system");
    }
    const supplied = layout === "specification"
        ? "The supplied quantities for " + article.toLowerCase() + " " + noun + " are:"
        : "The supplied specifications for " + article.toLowerCase() + " " + noun + " are:";
    const text = article + " " + noun + " is the system under study. " + supplied;
    return paragraphBlock([{ type: "text", text }], [fact.id], "system");
}

function renderGoalsParagraph(goalFacts: StatementGoalFact[], systemFact: StatementSystemFact, layout: StatementLayout): StatementBlock {
    const goalGroups = goalFacts.map(formatGoalFactContent);
    const noun = systemFact.payload.noun || systemFact.payload.title || "system";
    const content = [];
    if (layout === "question-first") {
        const article = "aeiou".includes((noun[0] || "").toLowerCase()) ? "an" : "a";
        content.push({ type: "text", text: "Determine " });
        content.push(...joinGoalGroups(goalGroups));
        content.push({
            type: "text",
            text: " for " + article + " " + noun + "."
        });
        return paragraphBlock(content, [systemFact.id, ...goalFacts.map(fact => fact.id)], "goals");
    }
    content.push({ type: "text", text: "Determine: " });
    content.push(...joinGoalGroups(goalGroups));
    content.push({ type: "text", text: "." });
    return paragraphBlock(content, goalFacts.map(fact => fact.id), "goals");
}

function renderCollectionNode(ir: StatementIR, collectionFact: StatementCollectionFact, node: StatementTableNode): StatementBlock[] {
    const payload = collectionFact.payload;
    const byId = new Map(ir.facts.map(fact => [fact.id, fact]));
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
        const content: StatementInlineSegment[] = [{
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
        const rowFactIds = row.cellFactIds.filter((id): id is string => Boolean(id));
        return paragraphBlock(
            content,
            [...(rowIndex === 0 ? [collectionFact.id] : []), ...rowFactIds],
            "collection"
        );
    });
}

export function renderProblemStatementComposition(ir: StatementIR, candidate: StatementComposition): StatementBlock[] {
    const validation = validateStatementComposition(ir, candidate);
    if (!validation.valid) {
        throw new TypeError("Cannot render an invalid statement composition: " + validation.errors.join(", "));
    }
    const byId = new Map(ir.facts.map(fact => [fact.id, fact]));
    const systemFact = byId.get(ir.systemFactId);
    if (!systemFact || systemFact.kind !== "system") throw new TypeError("Statement IR is missing its system fact.");
    const blocks: StatementBlock[] = [];

    for (const node of candidate.root.children) {
        if (node.kind === "fact") {
            const fact = byId.get(node.factId);
            if (fact?.kind === "system" && candidate.layout !== "question-first") {
                blocks.push(renderSystemFact(fact, candidate.layout, ir.facts.some(item => item.kind === "given")));
            }
            continue;
        }

        if (node.kind === "paragraph") {
            const facts = node.children.map(child => child.kind === "fact" ? byId.get(child.factId) : undefined)
            .filter((fact): fact is StatementFact => Boolean(fact));
            if (node.role === "givens") {
                const givenFacts = facts.filter((fact): fact is StatementGivenFact => fact.kind === "given");
                const content = joinInlineGroups(givenFacts.map(fact => formatGivenFactContent(fact, true)));
                if (content.length) {
                    content.push({ type: "text", text: "." });
                    blocks.push(paragraphBlock(content, givenFacts.map(fact => fact.id), "givens"));
                }
            } else if (node.role === "given") {
                const fact = facts.find((item): item is StatementGivenFact => item.kind === "given");
                if (!fact) throw new TypeError("A given paragraph requires an explicit given fact.");
                blocks.push(paragraphBlock(
                    [...formatGivenFactContent(fact, true), { type: "text", text: "." }],
                    [fact.id],
                    "given"
                ));
            } else if (node.role === "goals") {
                const goalFacts = facts.filter((fact): fact is StatementGoalFact => fact.kind === "goal");
                blocks.push(renderGoalsParagraph(goalFacts, systemFact, candidate.layout));
            } else {
                throw new TypeError("Unsupported semantic paragraph role: " + String(node.role));
            }
            continue;
        }

        if (node.kind === "table") {
            const collectionFact = byId.get(node.collectionFactId);
            if (collectionFact?.kind !== "collection") throw new TypeError("A statement table requires a collection fact.");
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

function nextStatementSeed(topicConfig: StatementTopicConfig): string {
    statementSeedCounter = (statementSeedCounter + 1) >>> 0;
    return (topicConfig.id || topicConfig.title || "topic") + ":" + Date.now() + ":" + statementSeedCounter;
}

export function buildProblemStatementDocument(
    givens: string[], visibleGoals: string[], system: StatementSystem, varsDb: StatementVariableDatabase = {}, topicConfig: StatementTopicConfig = {}, statementContext: StatementContext = {}
): StatementDocument {
    const displayState = {
        _displayNames: { ...(system?._displayNames ?? {}) },
        _displaySymbols: { ...(system?._displaySymbols ?? {}) }
    };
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

    function getPolymorphicMeta(variable: string): StatementDisplayMeta {
        const constants = CONSTANTS_DB as unknown as StatementVariableDatabase;
        const meta = varsDb[variable] || constants[variable] || {};
        const displayNames = displayState._displayNames;
        const displaySymbols = displayState._displaySymbols;
        if (!displayNames[variable]) {
            const names = meta.nameAliases?.length ? meta.nameAliases : [meta.name || variable];
            displayNames[variable] = names[chooseIndex(names.length)] ?? variable;
        }
        if (!displaySymbols[variable]) {
            const symbols = meta.symbolAliases?.length ? meta.symbolAliases : [meta.symbol || variable];
            displaySymbols[variable] = symbols[chooseIndex(symbols.length)] ?? variable;
        }
        return { name: displayNames[variable] ?? variable, symbol: displaySymbols[variable] ?? variable };
    }

    const displayMeta: Record<string, StatementDisplayMeta> = {};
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

    return attachStatementMetadata(
        renderProblemStatementComposition(ir, composition.selected),
        ir,
        composition
    );
}

export function buildProblemStatement(givens: string[], visibleGoals: string[], system: StatementSystem, varsDb: StatementVariableDatabase = {}, topicConfig: StatementTopicConfig = {}, statementContext: StatementContext = {}): string {
    return renderProblemStatementDocument(
        buildProblemStatementDocument(givens, visibleGoals, system, varsDb, topicConfig, statementContext)
    );
}
