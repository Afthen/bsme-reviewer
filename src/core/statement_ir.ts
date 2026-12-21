import type { VariableMetadata } from "../cas/algebra.js";

export type FactKind = "system" | "given" | "goal" | "collection" | "selectedRelation";
export type NodeKind = "fact" | "group" | "paragraph" | "table" | "sequence";
export type StatementLayout = "narrative" | "specification" | "question-first";
export interface StatementCollectionMetadata {
  readonly id: string;
  readonly index: number;
  readonly columnId: string;
  readonly title: string;
  readonly rowLabel: string;
  readonly columnLabel: string;
  readonly columnOrder: number;
  readonly rowName?: string;
}
export interface StatementVariableMetadata extends VariableMetadata {
  readonly statementCollection?: StatementCollectionMetadata;
}
export type MetadataDatabase = Readonly<Record<string, StatementVariableMetadata | undefined>>;
export interface StatementDisplay {
  readonly name: string;
  readonly symbol: string;
}
export interface StatementSystem {
  readonly [key: string]: unknown;
  readonly _u?: Readonly<Record<string, string>>;
  readonly _sciVars?: ReadonlySet<string>;
}
export interface StatementTopicConfig {
  readonly id?: string;
  readonly title?: string;
  readonly noun?: string;
}
export interface SelectedPathStep {
  readonly stepIndex?: number;
  readonly relationId: string;
  readonly target: string;
  readonly nodes: readonly string[];
  readonly visible: boolean;
}
export interface SystemFact {
  readonly id: string;
  readonly kind: "system";
  readonly factClass: "explicit";
  readonly source: { readonly type: "topic"; readonly topicId: string | null };
  readonly visibility: boolean;
  readonly payload: { readonly topicId: string | null; readonly title: string | null; readonly noun: string };
}
export interface GivenFact {
  readonly id: string;
  readonly kind: "given";
  readonly factClass: "explicit";
  readonly source: { readonly type: "given"; readonly variable: string; readonly occurrence: number };
  readonly visibility: boolean;
  readonly payload: {
    readonly variable: string;
    readonly name: string;
    readonly symbol: string;
    readonly value: unknown;
    readonly unit: string;
    readonly dimension: unknown;
    readonly isConstant: boolean;
    readonly display: string | number | null;
    readonly scientific: boolean;
    readonly collectionId: string | null;
  };
}
export interface GoalFact {
  readonly id: string;
  readonly kind: "goal";
  readonly factClass: "explicit";
  readonly source: { readonly type: "visibleGoal"; readonly variable: string; readonly occurrence: number };
  readonly visibility: boolean;
  readonly payload: {
    readonly variable: string;
    readonly name: string;
    readonly symbol: string;
    readonly unit: string;
    readonly dimension: unknown;
  };
}
export interface CollectionColumn {
  readonly id: string;
  readonly label: string;
  readonly order: number;
}
export interface CollectionRow {
  readonly index: number;
  readonly rowName: string | null;
  readonly cellFactIds: readonly (string | null)[];
}
export interface CollectionFact {
  readonly id: string;
  readonly kind: "collection";
  readonly factClass: "explicit";
  readonly source: { readonly type: "statementCollection"; readonly collectionId: string };
  readonly visibility: boolean;
  readonly payload: {
    readonly id: string;
    readonly title: string;
    readonly rowLabel: string;
    readonly columns: readonly CollectionColumn[];
    readonly rows: readonly CollectionRow[];
    readonly cellFactIds: readonly string[];
  };
}
export interface SelectedRelationFact {
  readonly id: string;
  readonly kind: "selectedRelation";
  readonly factClass: "explicit";
  readonly source: { readonly type: "selectedPath"; readonly stepIndex: number; readonly relationId: string };
  readonly visibility: boolean;
  readonly payload: {
    readonly relationId: string;
    readonly target: string;
    readonly nodes: readonly string[];
    readonly operands: readonly string[];
  };
}
export type StatementFact = SystemFact | GivenFact | GoalFact | CollectionFact | SelectedRelationFact;
export interface CollectionIndex {
  readonly id: string;
  readonly factId: string;
  readonly rows: readonly CollectionRow[];
}
export interface StatementIR {
  readonly version: 1;
  readonly topicId: string | null;
  readonly systemFactId: string;
  readonly facts: readonly StatementFact[];
  readonly visibleFactIds: readonly string[];
  readonly scalarGivenFactIds: readonly string[];
  readonly collectionFactIds: readonly string[];
  readonly goalFactIds: readonly string[];
  readonly selectedRelationFactIds: readonly string[];
  readonly collections: readonly CollectionIndex[];
  readonly validation: {
    readonly valid: boolean;
    readonly supported: boolean;
    readonly metadataSupported: boolean;
    readonly collectionsSupported: boolean;
    readonly selectedPathSupported: boolean;
    readonly reasons: readonly string[];
  };
}
export interface StatementIRInput {
  readonly givens?: readonly string[];
  readonly visibleGoals?: readonly string[];
  readonly system?: StatementSystem;
  readonly varsDb?: MetadataDatabase;
  readonly constantsDb?: MetadataDatabase;
  readonly topicConfig?: StatementTopicConfig;
  readonly displayMeta?: Readonly<Record<string, Partial<StatementDisplay> | undefined>>;
  readonly selectedPath?: readonly SelectedPathStep[] | null;
}
export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}
export interface FactNode { readonly id: string; readonly kind: "fact"; readonly factId: string }
export interface GroupNode {
  readonly id: string; readonly kind: "group"; readonly groupId: string;
  readonly collectionId: string; readonly rowIndex: number; readonly children: readonly FactNode[];
}
export interface ParagraphNode {
  readonly id: string; readonly kind: "paragraph"; readonly role: string | null;
  readonly children: readonly CompositionNode[];
}
export interface TableNode {
  readonly id: string; readonly kind: "table"; readonly collectionFactId: string;
  readonly rows: readonly GroupNode[];
}
export interface SequenceNode {
  readonly id: string; readonly kind: "sequence"; readonly orderSource: "selectedPath";
  readonly children: readonly FactNode[];
}
export type CompositionNode = FactNode | GroupNode | ParagraphNode | TableNode | SequenceNode;
export interface StatementCompositionCandidate {
  readonly id: string;
  readonly layout: StatementLayout;
  readonly root: ParagraphNode;
}
export interface StatementComposition {
  readonly candidates: readonly StatementCompositionCandidate[];
  readonly selectedIndex: number;
  readonly selected: StatementCompositionCandidate;
}

interface CollectionGroupRow {
  readonly index: number;
  readonly rowName: string | null;
  readonly cells: Map<string, string>;
}
interface CollectionGroup {
  readonly id: string;
  readonly title: string;
  readonly rowLabel: string;
  readonly columns: Map<string, CollectionColumn>;
  readonly rows: Map<number, CollectionGroupRow>;
  readonly factIds: string[];
}
interface CollectionFactsResult {
  readonly supported: boolean;
  readonly reasons: readonly string[];
  readonly collections: readonly CollectionFact[];
  readonly collectionFactIds: readonly string[];
  readonly scalarGivenFactIds: readonly string[];
}
interface SelectedPathResult {
  readonly supported: boolean;
  readonly reasons: readonly string[];
  readonly facts: readonly SelectedRelationFact[];
  readonly factIds: readonly string[];
}

const FACT_KINDS = new Set<FactKind>(["system", "given", "goal", "collection", "selectedRelation"]);
const NODE_KINDS = new Set<NodeKind>(["fact", "group", "paragraph", "table", "sequence"]);

function freezeDeep<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (!value || typeof value !== "object" || seen.has(value as object)) return value;
  seen.add(value as object);
  for (const child of Object.values(value)) freezeDeep(child, seen);
  return Object.freeze(value) as T;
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

function metaFor(variable: string, varsDb: MetadataDatabase = {}, constantsDb: MetadataDatabase = {}): StatementVariableMetadata {
  return varsDb?.[variable] || constantsDb?.[variable] || {};
}

function displayFor(variable: string, meta: StatementVariableMetadata, displayMeta: StatementIRInput["displayMeta"] = {}): StatementDisplay {
  const display = displayMeta?.[variable] || {};
  return {
    name: display.name || meta.name || variable,
    symbol: display.symbol || meta.symbol || variable
  };
}

function makeCollectionFacts(givenFacts: readonly GivenFact[], varsDb: MetadataDatabase, constantsDb: MetadataDatabase): CollectionFactsResult {
  const groups = new Map<string, CollectionGroup>();
  let supported = true;
  const reasons = [];
  const collectionFactIds = [];
  const scalarGivenFactIds = [];

  for (const fact of givenFacts) {
    const collection = metaFor(fact.payload.variable, varsDb, constantsDb).statementCollection;
    if (!collection) {
      scalarGivenFactIds.push(fact.id);
      continue;
    }
    if (!collection.id.trim() || !Number.isSafeInteger(collection.index) || collection.index < 0 ||
        !collection.columnId.trim() || !collection.title.trim() || !collection.rowLabel.trim() ||
        !collection.columnLabel.trim() || !Number.isSafeInteger(collection.columnOrder) ||
        (collection.rowName !== undefined && !collection.rowName.trim())) {
      supported = false;
      reasons.push("incomplete-collection-metadata:" + fact.payload.variable);
      continue;
    }

    if (!groups.has(collection.id)) {
      groups.set(collection.id, {
        id: collection.id,
        title: collection.title,
        rowLabel: collection.rowLabel,
        columns: new Map(),
        rows: new Map(),
        factIds: []
      });
    }
    const group = groups.get(collection.id);
    if (!group) throw new Error("Collection group initialization failed.");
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
    if (!group.rows.has(collection.index)) {
      group.rows.set(collection.index, {
        index: collection.index,
        rowName: collection.rowName || null,
        cells: new Map()
      });
    }
    const row = group.rows.get(collection.index);
    if (!row) throw new Error("Collection row initialization failed.");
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

  const collections: CollectionFact[] = [];
  for (const group of groups.values()) {
    const columns = [...group.columns.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    if (new Set(columns.map(column => column.order)).size !== columns.length) {
      return {
        supported: false,
        reasons: ["duplicate-column-order:" + group.id],
        collections: [],
        collectionFactIds: [],
        scalarGivenFactIds: givenFacts.map(fact => fact.id)
      };
    }
    const rows = [...group.rows.values()].sort((a, b) => a.index - b.index).map(row => ({
      index: row.index,
      rowName: row.rowName,
      cellFactIds: columns.map(column => row.cells.get(column.id) || null)
    }));
    const factId = "collection:" + group.id;
    const collectionFact: CollectionFact = {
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
        cellFactIds: rows.flatMap(row => row.cellFactIds.filter((id): id is string => Boolean(id)))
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

function normalizeSelectedPath(selectedPath: unknown, varsDb: MetadataDatabase, constantsDb: MetadataDatabase): SelectedPathResult {
  if (selectedPath === undefined || selectedPath === null) {
    return { supported: true, reasons: [], facts: [], factIds: [] };
  }
  if (!Array.isArray(selectedPath)) {
    return { supported: false, reasons: ["selected-path-not-array"], facts: [], factIds: [] };
  }
  const steps = selectedPath as readonly SelectedPathStep[];
  const facts: SelectedRelationFact[] = [];
  let previousStepIndex = -1;
  for (let index = 0; index < steps.length; index++) {
    const step = steps[index];
    if (!step) return { supported: false, reasons: ["invalid-selected-path-step:" + index], facts: [], factIds: [] };
    const stepIndex = Number.isSafeInteger(step.stepIndex) ? step.stepIndex as number : index;
    if (stepIndex <= previousStepIndex) {
      return { supported: false, reasons: ["selected-path-step-order-invalid:" + index], facts: [], factIds: [] };
    }
    previousStepIndex = stepIndex;
    const { relationId, target, nodes } = step;
    if (typeof relationId !== "string" || !relationId.trim() ||
        typeof target !== "string" || !target.trim() ||
        !Array.isArray(nodes) || nodes.length === 0 ||
        nodes.some(node => typeof node !== "string" || !node.trim()) ||
        new Set(nodes).size !== nodes.length || !nodes.includes(target) ||
        nodes.some(node => !varsDb[node] && !constantsDb[node]) ||
        typeof step.visible !== "boolean") {
      return { supported: false, reasons: ["invalid-selected-path-step:" + index], facts: [], factIds: [] };
    }
    const fact: SelectedRelationFact = {
      id: "selectedRelation:" + stepIndex + ":" + relationId,
      kind: "selectedRelation",
      factClass: "explicit",
      source: { type: "selectedPath", stepIndex, relationId },
      visibility: step.visible,
      payload: {
        relationId,
        target,
        nodes: [...nodes],
        operands: nodes.filter(node => node !== target)
      }
    };
    facts.push(fact);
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
  const systemFact: SystemFact = {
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
  const givenFacts: GivenFact[] = givens.map((variable): GivenFact => {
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
        value: system[variable],
        unit,
        dimension: cloneSnapshotValue(meta.dimension || null),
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
  const goalFacts: GoalFact[] = visibleGoals.map((variable): GoalFact => {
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
        dimension: cloneSnapshotValue(meta.dimension || null)
      }
    };
  });

  let selected: SelectedPathResult = normalizeSelectedPath(selectedPath, varsDb, constantsDb);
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
  const selectedFacts: readonly SelectedRelationFact[] = selected.facts;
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

export function validateStatementIR(input: unknown): ValidationResult {
  const ir = input as StatementIR;
  const errors: string[] = [];
  if (!ir || ir.version !== 1 || !Array.isArray(ir.facts) || !Array.isArray(ir.visibleFactIds)) {
    return { valid: false, errors: ["invalid-ir-envelope"] };
  }
  const byId = new Map<string, StatementFact>();
  for (const fact of ir.facts) {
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
      const occurrence = fact.source.occurrence;
      if (!Object.prototype.hasOwnProperty.call(fact.payload, "value") ||
          !Number.isFinite(fact.payload.value) ||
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
      const occurrence = fact.source.occurrence;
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
      const rowIndexes = rows.map(row => row.index);
      if (new Set(rowIndexes).size !== rowIndexes.length) errors.push("duplicate-collection-row:" + fact.id);
      const flattenedCells: string[] = [];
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
          !Number.isSafeInteger(fact.source.stepIndex) || fact.source.stepIndex < 0 ||
          fact.id !== "selectedRelation:" + fact.source.stepIndex + ":" + fact.payload.relationId) {
        errors.push("unresolved-selected-path-source:" + fact.id);
      }
    }
  }

  const expectedVisible = ir.facts.filter(fact => fact && fact.visibility === true && typeof fact.id === "string")
    .map(fact => fact.id).sort();
  const actualVisible = [...ir.visibleFactIds].sort();
  if (JSON.stringify(expectedVisible) !== JSON.stringify(actualVisible)) errors.push("visible-fact-index-mismatch");

  const indexKinds: readonly [keyof StatementIR, FactKind][] = [
    ["scalarGivenFactIds", "given"],
    ["collectionFactIds", "collection"],
    ["goalFactIds", "goal"],
    ["selectedRelationFactIds", "selectedRelation"]
  ];
  for (const [field, kind] of indexKinds) {
    const ids = ir[field] as readonly string[];
    if (!Array.isArray(ids)) {
      errors.push("invalid-fact-index:" + field);
      continue;
    }
    for (const id of ids) {
      const fact = byId.get(id);
      if (!fact || fact.kind !== kind || (kind === "selectedRelation" && !fact.visibility)) {
        errors.push("dangling-or-mistyped-fact-index:" + field + ":" + id);
      }
    }
  }

  const allGivenIds = ir.facts.filter(fact => fact && fact.kind === "given").map(fact => fact.id).sort();
  const collectionList: readonly CollectionIndex[] = Array.isArray(ir.collections) ? ir.collections : [];
  const scalarGivenIds = Array.isArray(ir.scalarGivenFactIds) ? ir.scalarGivenFactIds : [];
  const collectionCellIds: string[] = collectionList.flatMap(collection =>
    collection && Array.isArray(collection.rows)
      ? collection.rows.flatMap(row => row && Array.isArray(row.cellFactIds)
        ? row.cellFactIds.filter((id): id is string => typeof id === "string")
        : [])
      : []
  );
  const coveredGivenIds = [...scalarGivenIds, ...collectionCellIds].sort();
  if (JSON.stringify(allGivenIds) !== JSON.stringify(coveredGivenIds)) {
    errors.push("given-fact-coverage-mismatch");
  }
  const collectionFacts = ir.facts.filter((fact): fact is CollectionFact => fact.kind === "collection").map(fact => fact.id).sort();
  const collectionIndexIds = Array.isArray(ir.collectionFactIds) ? ir.collectionFactIds : [];
  if (JSON.stringify(collectionFacts) !== JSON.stringify([...collectionIndexIds].sort())) {
    errors.push("collection-fact-index-mismatch");
  }
  const goalFacts = ir.facts.filter((fact): fact is GoalFact => fact.kind === "goal").map(fact => fact.id).sort();
  const goalIndexIds = Array.isArray(ir.goalFactIds) ? ir.goalFactIds : [];
  if (JSON.stringify(goalFacts) !== JSON.stringify([...goalIndexIds].sort())) {
    errors.push("goal-fact-index-mismatch");
  }
  const selectedFacts = ir.facts.filter((fact): fact is SelectedRelationFact => fact.kind === "selectedRelation" && fact.visibility).map(fact => fact.id);
  const selectedIndexIds = Array.isArray(ir.selectedRelationFactIds) ? ir.selectedRelationFactIds : [];
  if (JSON.stringify(selectedFacts) !== JSON.stringify(selectedIndexIds)) {
    errors.push("selected-relation-index-mismatch");
  }
  const availableOperandVariables = new Set<string>(
    ir.facts.filter(fact => fact && fact.kind === "given" && fact.visibility && fact.payload)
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
export function asFact(ir: StatementIR, factId: string): FactNode {
  const fact = ir.facts.find(item => item.id === factId);
  if (!fact || !fact.visibility) throw new RangeError("Cannot compose absent or hidden statement fact: " + factId);
  return { id: "node:fact:" + factId, kind: "fact", factId };
}

export function paragraphOf(id: string, children: readonly (CompositionNode | null | undefined)[], role: string | null = null): ParagraphNode {
  return { id, kind: "paragraph", role, children: children.filter(Boolean) as CompositionNode[] };
}

export function groupExplicit(ir: StatementIR, collectionId: string, rowIndex: number): GroupNode {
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

export function asTable(ir: StatementIR, collectionId: string): TableNode {
  const collection = ir.collections.find(item => item.id === collectionId);
  if (!collection) throw new RangeError("Cannot render an absent statement collection: " + collectionId);
  return {
    id: "node:table:" + collectionId,
    kind: "table",
    collectionFactId: collection.factId,
    rows: collection.rows.map(row => groupExplicit(ir, collectionId, row.index))
  };
}

export function sequenceOf(ir: StatementIR, factIds: readonly string[], orderSource: string): SequenceNode {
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

export function validateStatementComposition(ir: StatementIR, candidate: unknown): ValidationResult {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const active = new Set<object>();
  const seenFacts: string[] = [];
  const byId = new Map<string, StatementFact>(ir.facts.map(fact => [fact.id, fact]));
  const availableVariables = new Set<string>();
  const collectionById = new Map<string, CollectionIndex>(ir.collections.map(collection => [collection.id, collection]));
  let selectedSequenceCount = 0;

  function visit(node: CompositionNode, insideSelectedSequence: boolean = false): void {
    if (!node || typeof node !== "object" || !NODE_KINDS.has(node.kind) || typeof node.id !== "string") {
      errors.push("invalid-composition-node");
      return;
    }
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
      const actualIds = node.children.map(child => child.factId);
      const expectedIds = row?.cellFactIds.filter((id): id is string => Boolean(id)) || [];
      if (!row || node.groupId !== node.collectionId + ":" + node.rowIndex || JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
        errors.push("composition-group-not-explicit:" + node.groupId);
      }
      for (const child of node.children) visit(child, insideSelectedSequence);
    } else if (node.kind === "sequence") {
      selectedSequenceCount += 1;
      if (insideSelectedSequence) errors.push("composition-nested-selected-sequence:" + node.id);
      if (node.orderSource !== "selectedPath") errors.push("composition-sequence-without-order-source:" + node.id);
      const actualIds = node.children.map(child => child.factId);
      if (JSON.stringify(actualIds) !== JSON.stringify(ir.selectedRelationFactIds)) {
        errors.push("composition-selected-path-order-mismatch");
      }
      for (const child of node.children) visit(child, true);
    } else {
      if (!Array.isArray(node.children)) errors.push("composition-children-missing:" + node.id);
      for (const child of node.children) visit(child, insideSelectedSequence);
    }
    active.delete(node);
  }

  const composition = candidate as StatementCompositionCandidate | null;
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

export function composeAlternatives(ir: StatementIR): StatementCompositionCandidate[] {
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

  const layouts = [
    {
      id: "narrative",
      children: [system, givenParagraph, ...tables, selectedPath, goalParagraph]
    },
    ...(scalarGivens.length > 1 ? [{
      id: "specification",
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
      id: "question-first",
      children: [goalParagraph, system, givenParagraph, ...tables, selectedPath]
    }] : [])
  ];

  const candidates: StatementCompositionCandidate[] = [];
  const signatures = new Set<string>();
  for (const layout of layouts) {
    const root = paragraphOf("node:root:" + layout.id, layout.children, "root");
    const signature = JSON.stringify({
      layout: layout.id,
      children: root.children.map(node => ({
        kind: node.kind,
        role: node.kind === "paragraph" ? node.role : null,
        factId: node.kind === "fact" ? node.factId : null,
        collectionFactId: node.kind === "table" ? node.collectionFactId : null,
        children: "children" in node
          ? node.children.map(child => child.kind === "fact" ? child.factId : child.id)
          : null
      }))
    });
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    const candidate: StatementCompositionCandidate = freezeDeep({
      id: layout.id,
      layout: layout.id as StatementLayout,
      root
    });
    if (validateStatementComposition(ir, candidate).valid) candidates.push(candidate);
    if (candidates.length >= 8) break;
  }
  return candidates;
}
export function composeStatementIR(ir: StatementIR, chooser: () => number = createStatementChooser(0)): StatementComposition {
  const candidates = composeAlternatives(ir);
  if (!candidates.length) throw new TypeError("No valid statement composition candidate is available.");
  const choice = chooser();
  if (!Number.isFinite(choice) || choice < 0 || choice >= 1) {
    throw new RangeError("A statement composition choice must be in the interval [0, 1).");
  }
  const selectedIndex = Math.min(candidates.length - 1, Math.floor(choice * candidates.length));
  return freezeDeep({ candidates, selectedIndex, selected: candidates[selectedIndex] as StatementCompositionCandidate });
}

export type StatementDocument = unknown[] & { readonly statementIR?: StatementIR; readonly statementComposition?: StatementComposition };
export function attachStatementMetadata<T extends unknown[]>(document: T, ir: StatementIR, composition: StatementComposition): T & StatementDocument {
  if (!Array.isArray(document)) throw new TypeError("Statement metadata can only be attached to a block array.");
  Object.defineProperties(document, {
    statementIR: { value: ir, enumerable: false, configurable: false, writable: false },
    statementComposition: { value: composition, enumerable: false, configurable: false, writable: false }
  });
  return document as T & StatementDocument;
}
