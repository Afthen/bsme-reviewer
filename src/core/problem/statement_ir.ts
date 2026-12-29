import type {
    StatementCollectionFact,
    StatementCollectionColumn,
    StatementCollectionRow,
    StatementFactKind,
    StatementLayout,
    StatementCollectionIndex,
    StatementFact,
    StatementFactNode,
    StatementGivenFact,
    StatementGoalFact,
    StatementGroupNode,
    StatementIR,
    StatementIRInput,
    StatementParagraphNode,
    StatementComposition,
    StatementCompositionNode,
    StatementCompositionSet,
    StatementSequenceNode,
    StatementSystemFact,
    StatementTableNode,
    StatementValidationResult,
    StatementVariableDatabase,
    StatementVariableMeta,
    StatementDisplayMeta,
    StatementSelectedRelationFact,
    StatementBlock,
    StatementDocument
} from "@core/problem/statement_types.js";

interface CollectionFactsResult {
    supported: boolean;
    reasons: string[];
    collections: StatementCollectionFact[];
    collectionFactIds: string[];
    scalarGivenFactIds: string[];
}

interface SelectedPathResult {
    supported: boolean;
    reasons: string[];
    facts: StatementSelectedRelationFact[];
    factIds: string[];
}

interface CollectionGroup {
    id: string;
    title: string;
    rowLabel: string;
    columns: Map<string, { id: string; label: string; order: number }>;
    rows: Map<number, {
        index: number;
        rowName: string | null;
        cells: Map<string, string>;
    }>;
    factIds: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

const FACT_KINDS = new Set(["system", "given", "goal", "collection", "selectedRelation"]);
const NODE_KINDS = new Set(["fact", "group", "paragraph", "table", "sequence"]);

function freezeDeep<T>(value: T, seen = new WeakSet<object>()): T {
    if (!value || typeof value !== "object" || seen.has(value)) return value;
    seen.add(value);
    for (const child of Object.values(value)) freezeDeep(child, seen);
    return Object.freeze(value);
}

function seedHash(seed: unknown): number {
    if (typeof seed === "number" && Number.isFinite(seed)) return seed >>> 0;
    const text = String(seed ?? "statement");
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

export function createStatementChooser(seed: unknown = 0): () => number {
    let state = seedHash(seed) || 0x9e3779b9;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 0x100000000;
    };
}

function cloneSnapshotValue(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(cloneSnapshotValue);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, cloneSnapshotValue(child)]));
    }
    return value;
}

function metaFor(variable: string, varsDb: StatementVariableDatabase, constantsDb: StatementVariableDatabase): StatementVariableMeta {
    return varsDb?.[variable] || constantsDb?.[variable] || {};
}

function displayFor(variable: string, meta: StatementVariableMeta, displayMeta: Record<string, StatementDisplayMeta>): StatementDisplayMeta {
    const display = displayMeta?.[variable];
    return {
        name: display?.name || meta.name || variable,
        symbol: display?.symbol || meta.symbol || variable
    };
}

function makeCollectionFacts(givenFacts: StatementGivenFact[], varsDb: StatementVariableDatabase, constantsDb: StatementVariableDatabase): CollectionFactsResult {
    const groups = new Map<string, CollectionGroup>();
    let supported = true;
    const reasons: string[] = [];
    const collectionFactIds: string[] = [];
    const scalarGivenFactIds: string[] = [];

    for (const fact of givenFacts) {
        const collection = metaFor(fact.payload.variable, varsDb, constantsDb).statementCollection;
        if (!collection) {
            scalarGivenFactIds.push(fact.id);
            continue;
        }
        const valid = collection && typeof collection.id === "string" && collection.id.trim() &&
            Number.isSafeInteger(collection.index) && collection.index >= 0 &&
            typeof collection.columnId === "string" && collection.columnId.trim() &&
            typeof collection.title === "string" && collection.title.trim() &&
            typeof collection.rowLabel === "string" && collection.rowLabel.trim() &&
            typeof collection.columnLabel === "string" && collection.columnLabel.trim() &&
            Number.isSafeInteger(collection.columnOrder) &&
            (collection.rowName === undefined || (typeof collection.rowName === "string" && collection.rowName.trim()));
        if (!valid) {
            supported = false;
            reasons.push("incomplete-collection-metadata:" + fact.payload.variable);
            continue;
        }

        let group = groups.get(collection.id);
        if (!group) {
            group = {
                id: collection.id,
                title: collection.title,
                rowLabel: collection.rowLabel,
                columns: new Map(),
                rows: new Map(),
                factIds: []
            };
            groups.set(collection.id, group);
        }
        if (group.title !== collection.title || group.rowLabel !== collection.rowLabel) {
            supported = false;
            reasons.push("inconsistent-collection-metadata:" + collection.id);
            continue;
        }
        const column = group.columns.get(collection.columnId);
        if (column && (column.label !== collection.columnLabel || column.order !== collection.columnOrder)) {
            supported = false;
            reasons.push("inconsistent-collection-column:" + collection.id + ":" + collection.columnId);
            continue;
        }
        if (!column) group.columns.set(collection.columnId, {
            id: collection.columnId,
            label: collection.columnLabel,
            order: collection.columnOrder
        });
        let row = group.rows.get(collection.index);
        if (!row) {
            row = {
                index: collection.index,
                rowName: collection.rowName || null,
                cells: new Map()
            };
            group.rows.set(collection.index, row);
        }
        if (row.rowName !== (collection.rowName || null) || row.cells.has(collection.columnId)) {
            supported = false;
            reasons.push("inconsistent-or-duplicate-collection-cell:" + collection.id + ":" + collection.index);
            continue;
        }
        row.cells.set(collection.columnId, fact.id);
        group.factIds.push(fact.id);
    }

    if (!supported) {
        return {
            supported: false,
            reasons,
            collections: [],
            collectionFactIds: [],
            scalarGivenFactIds: givenFacts.map(fact => fact.id)
        };
    }

    const collections: StatementCollectionFact[] = [];
    for (const group of groups.values()) {
        const columns: StatementCollectionColumn[] = [...group.columns.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
        if (new Set(columns.map(column => column.order)).size !== columns.length) {
            return {
                supported: false,
                reasons: ["duplicate-column-order:" + group.id],
                collections: [],
                collectionFactIds: [],
                scalarGivenFactIds: givenFacts.map(fact => fact.id)
            };
        }
        const rows: StatementCollectionRow[] = [...group.rows.values()].sort((a, b) => a.index - b.index).map(row => ({
            index: row.index,
            rowName: row.rowName,
            cellFactIds: columns.map(column => row.cells.get(column.id) || null)
        }));
        const factId = "collection:" + group.id;
        const collectionFact: StatementCollectionFact = {
            id: factId,
            kind: "collection",
            factClass: "explicit",
            source: { type: "statementCollection", collectionId: group.id },
            visibility: true,
            payload: {
                id: group.id,
                title: group.title,
                rowLabel: group.rowLabel,
                columns,
                rows,
                cellFactIds: rows.flatMap(row => row.cellFactIds.filter((id): id is string => id !== null))
            }
        };
        collections.push(collectionFact);
        collectionFactIds.push(factId);
        for (const factIdInGroup of group.factIds) {
            const index = scalarGivenFactIds.indexOf(factIdInGroup);
            if (index >= 0) scalarGivenFactIds.splice(index, 1);
        }
    }
    return { supported: true, reasons, collections, collectionFactIds, scalarGivenFactIds };
}

function normalizeSelectedPath(selectedPath: unknown, varsDb: StatementVariableDatabase, constantsDb: StatementVariableDatabase): SelectedPathResult {
    if (selectedPath === undefined || selectedPath === null) {
        return { supported: true, reasons: [], facts: [], factIds: [] };
    }
    if (!Array.isArray(selectedPath)) {
        return { supported: false, reasons: ["selected-path-not-array"], facts: [], factIds: [] };
    }
    const facts: StatementSelectedRelationFact[] = [];
    let previousStepIndex = -1;
    for (let index = 0; index < selectedPath.length; index++) {
        const rawStep = selectedPath[index];
        const step = isRecord(rawStep) ? rawStep : {};
        const stepIndexValue = step.stepIndex;
        const stepIndex = typeof stepIndexValue === "number" && Number.isSafeInteger(stepIndexValue) ? stepIndexValue : index;
        if (stepIndex <= previousStepIndex) {
            return { supported: false, reasons: ["selected-path-step-order-invalid:" + index], facts: [], factIds: [] };
        }
        previousStepIndex = stepIndex;
        const relationId = step.relationId;
        const target = step.target;
        const nodes = step.nodes;
        const visible = step.visible;
        if (typeof relationId !== "string" || !relationId.trim() ||
                typeof target !== "string" || !target.trim() ||
                !Array.isArray(nodes) || nodes.length === 0 ||
                nodes.some(node => typeof node !== "string" || !node.trim()) ||
                new Set(nodes).size !== nodes.length || !nodes.includes(target) ||
                nodes.some(node => !varsDb?.[node] && !constantsDb?.[node]) ||
                typeof visible !== "boolean") {
            return { supported: false, reasons: ["invalid-selected-path-step:" + index], facts: [], factIds: [] };
        }
        facts.push({
            id: "selectedRelation:" + stepIndex + ":" + relationId,
            kind: "selectedRelation",
            factClass: "explicit",
            source: { type: "selectedPath", stepIndex, relationId },
            visibility: visible as boolean,
            payload: {
                relationId,
                target,
                nodes: [...nodes as string[]],
                operands: (nodes as string[]).filter(node => node !== target)
            }
        });
    }
    const visibleFacts = facts.filter(fact => fact.visibility);
    return {
        supported: true,
        reasons: [],
        facts,
        factIds: visibleFacts.map(fact => fact.id)
    };
}

export function buildStatementIR({
    givens = [],
    visibleGoals = [],
    system = {},
    varsDb = {},
    constantsDb = {},
    topicConfig = {},
    displayMeta = {},
    selectedPath
}: StatementIRInput = {}): StatementIR {
    if (!Array.isArray(givens) || !Array.isArray(visibleGoals) || !system || typeof system !== "object") {
        throw new TypeError("Statement IR requires given/goal arrays and a system value object.");
    }

    const systemFactId = "system:" + (topicConfig.id || topicConfig.title || "system");
    const systemNoun = topicConfig.noun || (topicConfig.title || "Mechanical") + " system";
    const systemFact: StatementSystemFact = {
        id: systemFactId,
        kind: "system",
        factClass: "explicit",
        source: { type: "topic", topicId: topicConfig.id || null },
        visibility: true,
        payload: { topicId: topicConfig.id || null, title: topicConfig.title || null, noun: systemNoun }
    };

    let metadataSupported = true;
    const metadataReasons: string[] = [];
    const occurrenceByVariable = new Map<string, number>();
    const givenFacts: StatementGivenFact[] = givens.map((variable): StatementGivenFact => {
        if (typeof variable !== "string" || !variable.trim()) {
            throw new TypeError("Every explicit given must identify a canonical variable key.");
        }
        const occurrence = occurrenceByVariable.get(variable) || 0;
        occurrenceByVariable.set(variable, occurrence + 1);
        const meta = metaFor(variable, varsDb, constantsDb);
        if (!Object.keys(meta).length) {
            metadataSupported = false;
            metadataReasons.push("missing-variable-metadata:" + variable);
        }
        const display = displayFor(variable, meta, displayMeta);
        const unit = system._u?.[variable] || meta.unit || "";
        return {
            id: "given:" + variable + ":" + occurrence,
            kind: "given",
            factClass: "explicit",
            source: { type: "given", variable, occurrence },
            visibility: true,
            payload: {
                variable,
                name: display.name,
                symbol: display.symbol,
                value: system[variable] as number,
                unit,
                dimension: cloneSnapshotValue(meta.dimension || null) as string | null as string | null,
                isConstant: Boolean(meta.isConstant),
                display: meta.display ?? null,
                scientific: Boolean(system._sciVars && system._sciVars.has(variable)),
                collectionId: meta.statementCollection?.id || null
            }
        };
    });

    const collectionResult = makeCollectionFacts(givenFacts, varsDb, constantsDb);
    const collectionFacts = collectionResult.collections;
    const goalOccurrence = new Map<string, number>();
    const goalFacts: StatementGoalFact[] = visibleGoals.map((variable): StatementGoalFact => {
        if (typeof variable !== "string" || !variable.trim()) {
            throw new TypeError("Every visible goal must identify a canonical variable key.");
        }
        const occurrence = goalOccurrence.get(variable) || 0;
        goalOccurrence.set(variable, occurrence + 1);
        const meta = metaFor(variable, varsDb, constantsDb);
        if (!Object.keys(meta).length) {
            metadataSupported = false;
            metadataReasons.push("missing-variable-metadata:" + variable);
        }
        const display = displayFor(variable, meta, displayMeta);
        return {
            id: "goal:" + variable + ":" + occurrence,
            kind: "goal",
            factClass: "explicit",
            source: { type: "visibleGoal", variable, occurrence },
            visibility: true,
            payload: {
                variable,
                name: display.name,
                symbol: display.symbol,
                unit: system._u?.[variable] || meta.unit || "",
                dimension: cloneSnapshotValue(meta.dimension || null) as string | null
            }
        };
    });

    let selected = normalizeSelectedPath(selectedPath, varsDb, constantsDb);
    if (selected.supported) {
        const availableOperands = new Set(givenFacts.map(fact => fact.payload.variable));
        for (const fact of selected.facts) {
            if (!fact.visibility) continue;
            const missingOperands = fact.payload.operands.filter(variable => !availableOperands.has(variable));
            if (missingOperands.length) {
                selected = {
                    supported: false,
                    reasons: missingOperands.map(variable => "selected-path-dependency-unavailable:" + variable),
                    facts: [],
                    factIds: []
                };
                break;
            }
            availableOperands.add(fact.payload.target);
        }
    }
    const selectedFacts = selected.facts;
    const facts: StatementFact[] = [systemFact, ...givenFacts, ...collectionFacts, ...goalFacts, ...selectedFacts];
    const visibleFactIds = facts.filter(fact => fact.visibility).map(fact => fact.id);
    const ir: StatementIR = {
        version: 1,
        topicId: topicConfig.id || null,
        systemFactId,
        facts,
        visibleFactIds,
        scalarGivenFactIds: collectionResult.scalarGivenFactIds,
        collectionFactIds: collectionResult.collectionFactIds,
        goalFactIds: goalFacts.map(fact => fact.id),
        selectedRelationFactIds: selected.factIds,
        collections: collectionFacts.map(fact => ({
            id: fact.payload.id,
            factId: fact.id,
            rows: fact.payload.rows
        })),
        validation: {
            valid: true,
            supported: metadataSupported && collectionResult.supported && selected.supported,
            metadataSupported,
            collectionsSupported: collectionResult.supported,
            selectedPathSupported: selected.supported,
            reasons: [...metadataReasons, ...collectionResult.reasons, ...selected.reasons]
        }
    };
    const validation = validateStatementIR(ir);
    if (!validation.valid) {
        throw new TypeError("Invalid statement IR: " + validation.errors.join("; "));
    }
    return freezeDeep(ir);
}

export function validateStatementIR(value: unknown): StatementValidationResult {
    const errors: string[] = [];
    if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.facts) || !Array.isArray(value.visibleFactIds)) {
        return { valid: false, errors: ["invalid-ir-envelope"] };
    }
    const ir = value as unknown as StatementIR;
    const byId = new Map<string, StatementFact>();
    for (const rawFact of ir.facts as unknown[]) {
        const fact = rawFact as StatementFact | null;
        if (!fact || typeof fact.id !== "string" || !fact.id ||
                !FACT_KINDS.has(fact.kind) || typeof fact.visibility !== "boolean" ||
                !fact.source || typeof fact.source !== "object" ||
                !fact.payload || typeof fact.payload !== "object") {
            errors.push("invalid-fact-shape");
            continue;
        }
        if (byId.has(fact.id)) errors.push("duplicate-fact-id:" + fact.id);
        byId.set(fact.id, fact);

        if (fact.kind === "system") {
            if (fact.source.type !== "topic" || fact.source.topicId !== fact.payload.topicId) {
                errors.push("unresolved-system-source:" + fact.id);
            }
        } else if (fact.kind === "given") {
            const occurrence = typeof fact.source.occurrence === "number" ? fact.source.occurrence : Number.NaN;
            if (!Object.prototype.hasOwnProperty.call(fact.payload, "value") ||
                    typeof fact.payload.value !== "number" || !Number.isFinite(fact.payload.value) ||
                    typeof fact.payload.variable !== "string" || typeof fact.payload.unit !== "string" ||
                    typeof fact.payload.isConstant !== "boolean" || typeof fact.payload.scientific !== "boolean" ||
                    !(fact.payload.display === null || typeof fact.payload.display === "string" || typeof fact.payload.display === "number")) {
                errors.push("invalid-given-fact:" + fact.id);
            }
            if (fact.source.type !== "given" || fact.source.variable !== fact.payload.variable ||
                    !Number.isSafeInteger(occurrence) || occurrence < 0 ||
                    fact.id !== "given:" + fact.payload.variable + ":" + occurrence) {
                errors.push("unresolved-given-source:" + fact.id);
            }
        } else if (fact.kind === "goal") {
            const occurrence = typeof fact.source.occurrence === "number" ? fact.source.occurrence : Number.NaN;
            if (Object.prototype.hasOwnProperty.call(fact.payload, "value") ||
                    typeof fact.payload.variable !== "string" || typeof fact.payload.unit !== "string") {
                errors.push("goal-leaks-value-or-has-invalid-identity:" + fact.id);
            }
            if (fact.source.type !== "visibleGoal" || fact.source.variable !== fact.payload.variable ||
                    !Number.isSafeInteger(occurrence) || occurrence < 0 ||
                    fact.id !== "goal:" + fact.payload.variable + ":" + occurrence) {
                errors.push("unresolved-goal-source:" + fact.id);
            }
        } else if (fact.kind === "collection") {
            if (typeof fact.payload.id !== "string" || !Array.isArray(fact.payload.columns) ||
                    !Array.isArray(fact.payload.rows) ||
                    fact.source.type !== "statementCollection" ||
                    fact.source.collectionId !== fact.payload.id ||
                    fact.id !== "collection:" + fact.payload.id) {
                errors.push("invalid-collection-fact:" + fact.id);
            }
            const columns = Array.isArray(fact.payload.columns) ? fact.payload.columns : [];
            const rows = Array.isArray(fact.payload.rows) ? fact.payload.rows : [];
            const validColumns = columns.every(column => column && typeof column === "object" &&
                typeof column.id === "string" && column.id.trim() && typeof column.label === "string" &&
                Number.isSafeInteger(column.order));
            if (!validColumns) errors.push("invalid-collection-column-shape:" + fact.id);
            const columnIds = columns.filter(Boolean).map(column => column.id);
            const columnOrders = columns.filter(Boolean).map(column => column.order);
            if (new Set(columnIds).size !== columnIds.length ||
                    new Set(columnOrders).size !== columnOrders.length) {
                errors.push("duplicate-collection-column:" + fact.id);
            }
            const validRows = rows.every(row => row && typeof row === "object" &&
                Number.isSafeInteger(row.index) && (row.rowName === null || typeof row.rowName === "string"));
            if (!validRows) errors.push("invalid-collection-row-metadata:" + fact.id);
            const rowIndexes = rows.filter(Boolean).map(row => row.index);
            if (new Set(rowIndexes).size !== rowIndexes.length) errors.push("duplicate-collection-row:" + fact.id);
            const flattenedCells = [];
            for (const row of rows) {
                if (!row || !Array.isArray(row.cellFactIds) || row.cellFactIds.length !== columnIds.length) {
                    errors.push("invalid-collection-row-shape:" + fact.id);
                    continue;
                }
                for (const factId of row.cellFactIds) {
                    if (factId === null) continue;
                    flattenedCells.push(factId);
                    const cellFact = byId.get(factId) || ir.facts.find(item => item && item.id === factId);
                    if (cellFact?.kind !== "given" || cellFact.payload?.collectionId !== fact.payload.id) {
                        errors.push("invalid-collection-cell:" + factId);
                    }
                }
            }
            if (!Array.isArray(fact.payload.cellFactIds) ||
                    JSON.stringify(flattenedCells) !== JSON.stringify(fact.payload.cellFactIds)) {
                errors.push("collection-cell-index-mismatch:" + fact.id);
            }
        } else if (fact.kind === "selectedRelation") {
            if (Object.prototype.hasOwnProperty.call(fact.payload, "value") ||
                    typeof fact.payload.relationId !== "string" || !fact.payload.relationId ||
                    typeof fact.payload.target !== "string" ||
                    !Array.isArray(fact.payload.nodes) ||
                    !Array.isArray(fact.payload.operands) ||
                    fact.payload.nodes.some(node => typeof node !== "string" || !node) ||
                    !fact.payload.nodes.includes(fact.payload.target) ||
                    JSON.stringify(fact.payload.operands) !== JSON.stringify(
                        fact.payload.nodes.filter(node => node !== fact.payload.target)
                    )) {
                errors.push("invalid-selected-relation:" + fact.id);
            }
            if (fact.source.type !== "selectedPath" ||
                    fact.source.relationId !== fact.payload.relationId ||
                    typeof fact.source.stepIndex !== "number" || !Number.isSafeInteger(fact.source.stepIndex) || fact.source.stepIndex < 0 ||
                    fact.id !== "selectedRelation:" + fact.source.stepIndex + ":" + fact.payload.relationId) {
                errors.push("unresolved-selected-path-source:" + fact.id);
            }
        }
    }

    const expectedVisible = ir.facts.filter(fact => fact && fact.visibility === true && typeof fact.id === "string")
        .map(fact => fact.id).sort();
    const actualVisible = [...ir.visibleFactIds].sort();
    if (JSON.stringify(expectedVisible) !== JSON.stringify(actualVisible)) errors.push("visible-fact-index-mismatch");

    const indexKinds: Array<["scalarGivenFactIds" | "collectionFactIds" | "goalFactIds" | "selectedRelationFactIds", StatementFactKind]> = [
        ["scalarGivenFactIds", "given"],
        ["collectionFactIds", "collection"],
        ["goalFactIds", "goal"],
        ["selectedRelationFactIds", "selectedRelation"]
    ];
    for (const [field, kind] of indexKinds) {
        const indexedIds = ir[field] as string[];
        if (!Array.isArray(indexedIds)) {
            errors.push("invalid-fact-index:" + field);
            continue;
        }
        for (const id of indexedIds) {
            const fact = byId.get(id);
            if (!fact || fact.kind !== kind || (kind === "selectedRelation" && !fact.visibility)) {
                errors.push("dangling-or-mistyped-fact-index:" + field + ":" + id);
            }
        }
    }

    const allGivenIds = ir.facts.filter(fact => fact && fact.kind === "given").map(fact => fact.id).sort();
    const collectionList: StatementCollectionIndex[] = Array.isArray(ir.collections) ? ir.collections : [];
    const scalarGivenIds = Array.isArray(ir.scalarGivenFactIds) ? ir.scalarGivenFactIds : [];
    const collectionCellIds = collectionList.flatMap(collection =>
        collection && Array.isArray(collection.rows)
            ? collection.rows.flatMap(row => row && Array.isArray(row.cellFactIds)
                ? row.cellFactIds.filter(id => id !== null && id !== undefined)
                : [])
            : []
    );
    const coveredGivenIds = [...scalarGivenIds, ...collectionCellIds].sort();
    if (JSON.stringify(allGivenIds) !== JSON.stringify(coveredGivenIds)) {
        errors.push("given-fact-coverage-mismatch");
    }
    const collectionFacts = ir.facts.filter(fact => fact && fact.kind === "collection").map(fact => fact.id).sort();
    const collectionIndexIds = Array.isArray(ir.collectionFactIds) ? ir.collectionFactIds : [];
    if (JSON.stringify(collectionFacts) !== JSON.stringify([...collectionIndexIds].sort())) {
        errors.push("collection-fact-index-mismatch");
    }
    const goalFacts = ir.facts.filter(fact => fact && fact.kind === "goal").map(fact => fact.id).sort();
    const goalIndexIds = Array.isArray(ir.goalFactIds) ? ir.goalFactIds : [];
    if (JSON.stringify(goalFacts) !== JSON.stringify([...goalIndexIds].sort())) {
        errors.push("goal-fact-index-mismatch");
    }
    const selectedFacts = ir.facts.filter(fact => fact && fact.kind === "selectedRelation" && fact.visibility).map(fact => fact.id);
    const selectedIndexIds = Array.isArray(ir.selectedRelationFactIds) ? ir.selectedRelationFactIds : [];
    if (JSON.stringify(selectedFacts) !== JSON.stringify(selectedIndexIds)) {
        errors.push("selected-relation-index-mismatch");
    }
    const availableOperandVariables = new Set<string>(
        ir.facts
            .filter((fact): fact is StatementGivenFact => Boolean(fact && fact.kind === "given" && fact.visibility && fact.payload))
            .map(fact => fact.payload.variable)
    );
    for (const id of selectedIndexIds) {
        const relationFact = byId.get(id);
        if (!relationFact || relationFact.kind !== "selectedRelation") continue;
        if (!Array.isArray(relationFact.payload?.operands)) {
            errors.push("invalid-selected-relation-operands:" + id);
            continue;
        }
        const missing = relationFact.payload.operands.filter(variable => !availableOperandVariables.has(variable));
        if (missing.length) errors.push("selected-relation-dependency-unavailable:" + id);
        if (typeof relationFact.payload.target === "string") availableOperandVariables.add(relationFact.payload.target);
    }

    for (const collection of collectionList) {
        if (!collection || typeof collection !== "object" ||
                typeof collection.id !== "string" || typeof collection.factId !== "string" ||
                !Array.isArray(collection.rows)) {
            errors.push("invalid-collection-index-entry");
            continue;
        }
        const fact = byId.get(collection.factId);
        if (!fact || fact.kind !== "collection" || fact.payload.id !== collection.id ||
                JSON.stringify(fact.payload.rows) !== JSON.stringify(collection.rows)) {
            errors.push("dangling-or-mismatched-collection:" + collection.id);
        }
    }
    return { valid: errors.length === 0, errors };
}
export function asFact(ir: StatementIR, factId: string): StatementFactNode {
    const fact = ir.facts.find(item => item.id === factId);
    if (!fact || !fact.visibility) throw new RangeError("Cannot compose absent or hidden statement fact: " + factId);
    return { id: "node:fact:" + factId, kind: "fact", factId };
}

export function paragraphOf(id: string, children: Array<StatementCompositionNode | null | undefined>, role: string | null = null): StatementParagraphNode {
    return { id, kind: "paragraph", role, children: children.filter((child): child is StatementCompositionNode => Boolean(child)) };
}

export function groupExplicit(ir: StatementIR, collectionId: string, rowIndex: number): StatementGroupNode {
    const collection = ir.collections.find(item => item.id === collectionId);
    const row = collection?.rows.find(item => item.index === rowIndex);
    if (!row) throw new RangeError("Cannot group facts without an explicit collection row.");
    const factIds = row.cellFactIds.filter((factId): factId is string => Boolean(factId));
    return {
        id: "node:group:" + collectionId + ":" + rowIndex,
        kind: "group",
        groupId: collectionId + ":" + rowIndex,
        collectionId,
        rowIndex,
        children: factIds.map(factId => asFact(ir, factId))
    };
}

export function asTable(ir: StatementIR, collectionId: string): StatementTableNode {
    const collection = ir.collections.find(item => item.id === collectionId);
    if (!collection) throw new RangeError("Cannot render an absent statement collection: " + collectionId);
    return {
        id: "node:table:" + collectionId,
        kind: "table",
        collectionFactId: collection.factId,
        rows: collection.rows.map(row => groupExplicit(ir, collectionId, row.index))
    };
}

export function sequenceOf(ir: StatementIR, factIds: string[], orderSource: string): StatementSequenceNode {
    if (orderSource !== "selectedPath") {
        throw new RangeError("Statement sequences require an explicit selected-path ordering source.");
    }
    return {
        id: "node:sequence:" + orderSource,
        kind: "sequence",
        orderSource,
        children: factIds.map(factId => asFact(ir, factId))
    };
}

export function validateStatementComposition(ir: StatementIR, candidate: unknown): StatementValidationResult {
    const errors: string[] = [];
    const nodeIds = new Set<string>();
    const active = new Set<object>();
    const seenFacts: string[] = [];
    const byId = new Map<string, StatementFact>(ir.facts.map(fact => [fact.id, fact]));
    const availableVariables = new Set<string>();
    const collectionById = new Map<string, StatementCollectionIndex>((ir.collections || []).map(collection => [collection.id, collection]));
    const composition = isRecord(candidate) ? candidate as unknown as StatementComposition : null;

    let selectedSequenceCount = 0;
    function visit(rawNode: unknown, insideSelectedSequence = false): void {
        if (!isRecord(rawNode) || typeof rawNode.kind !== "string" || !NODE_KINDS.has(rawNode.kind) || typeof rawNode.id !== "string") {
            errors.push("invalid-composition-node");
            return;
        }
        const node = rawNode as unknown as StatementCompositionNode;
        if (active.has(node)) {
            errors.push("composition-cycle:" + node.id);
            return;
        }
        if (nodeIds.has(node.id)) errors.push("duplicate-composition-node-id:" + node.id);
        nodeIds.add(node.id);
        active.add(node);

        if (node.kind === "fact") {
            const fact = byId.get(node.factId);
            if (!fact || !fact.visibility) {
                errors.push("composition-dangling-or-hidden-fact:" + node.factId);
            } else {
                seenFacts.push(node.factId);
                if (fact.kind === "selectedRelation" && !insideSelectedSequence) {
                    errors.push("composition-selected-relation-outside-sequence:" + node.factId);
                }
                if (fact.kind === "given") {
                    availableVariables.add(fact.payload.variable);
                } else if (fact.kind === "selectedRelation") {
                    const missing = fact.payload.operands.filter(variable => !availableVariables.has(variable));
                    if (missing.length) errors.push("composition-selected-path-dependency:" + node.factId);
                    availableVariables.add(fact.payload.target);
                }
            }
        } else if (node.kind === "table") {
            const fact = byId.get(node.collectionFactId);
            if (!fact || fact.kind !== "collection" || !fact.visibility) {
                errors.push("composition-invalid-table-fact:" + node.collectionFactId);
            } else {
                seenFacts.push(node.collectionFactId);
            }
            const collection = [...collectionById.values()].find(item => item.factId === node.collectionFactId);
            if (!collection || !Array.isArray(node.rows) || node.rows.length !== collection.rows.length) {
                errors.push("composition-invalid-table-rows:" + node.id);
            } else {
                node.rows.forEach((rowNode, index) => {
                    const expectedRow = collection.rows[index];
                    if (!expectedRow || rowNode?.kind !== "group" || rowNode.collectionId !== collection.id ||
                            rowNode.rowIndex !== expectedRow.index) {
                        errors.push("composition-table-row-order:" + node.id);
                    }
                    visit(rowNode);
                });
            }
        } else if (node.kind === "group") {
            const collection = collectionById.get(node.collectionId);
            const row = collection?.rows.find(item => item.index === node.rowIndex);
            const actualIds = (node.children || []).map(child => child?.factId);
            const expectedIds = row?.cellFactIds.filter(Boolean) || [];
            if (!row || node.groupId !== node.collectionId + ":" + node.rowIndex || JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
                errors.push("composition-group-not-explicit:" + node.groupId);
            }
            for (const child of node.children || []) visit(child, insideSelectedSequence);
        } else if (node.kind === "sequence") {
            selectedSequenceCount += 1;
            if (insideSelectedSequence) errors.push("composition-nested-selected-sequence:" + node.id);
            if (node.orderSource !== "selectedPath") errors.push("composition-sequence-without-order-source:" + node.id);
            const actualIds = (node.children || []).map(child => child?.factId);
            if (JSON.stringify(actualIds) !== JSON.stringify(ir.selectedRelationFactIds)) {
                errors.push("composition-selected-path-order-mismatch");
            }
            for (const child of node.children || []) visit(child, true);
        } else {
            if (!Array.isArray(node.children)) errors.push("composition-children-missing:" + node.id);
            for (const child of node.children || []) visit(child, insideSelectedSequence);
        }
        active.delete(node);
    }

    if (!composition || !["narrative", "specification", "question-first"].includes(composition.layout)) {
        errors.push("composition-layout-unsupported");
    }
    if (!composition?.root) errors.push("composition-root-missing");
    else visit(composition.root);
    if (ir.selectedRelationFactIds.length && selectedSequenceCount !== 1) {
        errors.push("composition-selected-sequence-count-invalid");
    }
    if (!ir.selectedRelationFactIds.length && selectedSequenceCount !== 0) {
        errors.push("composition-unexpected-selected-sequence");
    }
    const expected = [...ir.visibleFactIds].sort();
    const actual = [...seenFacts].sort();
    if (JSON.stringify(expected) !== JSON.stringify(actual)) errors.push("composition-fact-coverage-mismatch");
    return { valid: errors.length === 0, errors };
}

export function composeAlternatives(ir: StatementIR): StatementComposition[] {
    const system = asFact(ir, ir.systemFactId);
    const scalarGivens = ir.scalarGivenFactIds.map(id => asFact(ir, id));
    const tables = ir.collections.map(collection => asTable(ir, collection.id));
    const selectedPath = ir.selectedRelationFactIds.length
        ? sequenceOf(ir, ir.selectedRelationFactIds, "selectedPath")
        : null;
    const goals = ir.goalFactIds.map(id => asFact(ir, id));
    const givenParagraph = scalarGivens.length
        ? paragraphOf("node:paragraph:givens", scalarGivens, "givens")
        : null;
    const goalParagraph = goals.length
        ? paragraphOf("node:paragraph:goals", goals, "goals")
        : null;

    const layouts: Array<{ id: StatementLayout; children: Array<StatementCompositionNode | null> }> = [
        {
            id: "narrative" as const,
            children: [system, givenParagraph, ...tables, selectedPath, goalParagraph]
        },
        ...(scalarGivens.length > 1 ? [{
            id: "specification" as const,
            children: [
                system,
                ...scalarGivens.map((fact, index) =>
                    paragraphOf("node:paragraph:given:" + index, [fact], "given")
                ),
                ...tables,
                selectedPath,
                goalParagraph
            ]
        }] : []),
        ...(goalParagraph ? [{
            id: "question-first" as const,
            children: [goalParagraph, system, givenParagraph, ...tables, selectedPath]
        }] : [])
    ];

    const candidates: StatementComposition[] = [];
    const signatures = new Set();
    for (const layout of layouts) {
        const root = paragraphOf("node:root:" + layout.id, layout.children, "root");
        const signature = JSON.stringify({
            layout: layout.id,
            children: root.children.map(node => ({
                kind: node.kind,
                role: node.role || null,
                factId: node.factId || null,
                collectionFactId: node.collectionFactId || null,
                children: node.children?.map(child => child.factId || child.id) || null
            }))
        });
        if (signatures.has(signature)) continue;
        signatures.add(signature);
        const candidate = freezeDeep({ id: layout.id, layout: layout.id, root }) as StatementComposition;
        if (validateStatementComposition(ir, candidate).valid) candidates.push(candidate);
        if (candidates.length >= 8) break;
    }
    return candidates;
}
export function composeStatementIR(ir: StatementIR, chooser: () => number = createStatementChooser(0)): StatementCompositionSet {
    const candidates = composeAlternatives(ir);
    if (!candidates.length) throw new TypeError("No valid statement composition candidate is available.");
    const choice = chooser();
    if (!Number.isFinite(choice) || choice < 0 || choice >= 1) {
        throw new RangeError("A statement composition choice must be in the interval [0, 1).");
    }
    const selectedIndex = Math.min(candidates.length - 1, Math.floor(choice * candidates.length));
    const selected = candidates[selectedIndex];
    if (!selected) throw new RangeError("The selected statement composition candidate is unavailable.");
    return freezeDeep({ candidates, selectedIndex, selected });
}

export function attachStatementMetadata(document: StatementBlock[], ir: StatementIR, composition: StatementCompositionSet): StatementDocument {
    if (!Array.isArray(document)) throw new TypeError("Statement metadata can only be attached to a block array.");
    Object.defineProperties(document, {
        statementIR: { value: ir, enumerable: false, configurable: false, writable: false },
        statementComposition: { value: composition, enumerable: false, configurable: false, writable: false }
    });
    return document;
}
