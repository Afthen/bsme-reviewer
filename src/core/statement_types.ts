export type StatementFactKind = "system" | "given" | "goal" | "collection" | "selectedRelation";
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

export interface StatementVariableMeta extends Record<string, unknown> {
  readonly name?: string;
  readonly symbol?: string;
  readonly unit?: string;
  readonly dimension?: string | null;
  readonly isConstant?: boolean;
  readonly display?: string | number | null;
  readonly nameAliases?: readonly string[];
  readonly symbolAliases?: readonly string[];
  readonly statementCollection?: StatementCollectionMetadata;
}

export type StatementVariableDatabase = Record<string, StatementVariableMeta>;

export interface StatementSystem extends Record<string, unknown> {
  readonly _u?: Record<string, string>;
  readonly _sciVars?: ReadonlySet<string>;
  _displayNames?: Record<string, string>;
  _displaySymbols?: Record<string, string>;
}

export interface StatementDisplayMeta {
  readonly name: string;
  readonly symbol: string;
}

export interface StatementSource extends Record<string, unknown> {
  readonly type: "topic" | "given" | "visibleGoal" | "statementCollection" | "selectedPath";
}

export interface StatementFactBase<K extends StatementFactKind, P extends Record<string, unknown>> {
  readonly id: string;
  readonly kind: K;
  readonly factClass: "explicit";
  readonly source: StatementSource;
  readonly visibility: boolean;
  readonly payload: P;
}

export interface StatementSystemFact extends StatementFactBase<"system", {
  readonly topicId: string | null;
  readonly title: string | null;
  readonly noun: string;
}> {}

export interface StatementGivenFact extends StatementFactBase<"given", {
  readonly variable: string;
  readonly name: string;
  readonly symbol: string;
  readonly value: number;
  readonly unit: string;
  readonly dimension: string | null;
  readonly isConstant: boolean;
  readonly display: string | number | null;
  readonly scientific: boolean;
  readonly collectionId: string | null;
}> {}

export interface StatementGoalFact extends StatementFactBase<"goal", {
  readonly variable: string;
  readonly name: string;
  readonly symbol: string;
  readonly unit: string;
  readonly dimension: string | null;
}> {}

export interface StatementCollectionColumn {
  readonly id: string;
  readonly label: string;
  readonly order: number;
}

export interface StatementCollectionRow {
  readonly index: number;
  readonly rowName: string | null;
  readonly cellFactIds: Array<string | null>;
}

export interface StatementCollectionFact extends StatementFactBase<"collection", {
  readonly id: string;
  readonly title: string;
  readonly rowLabel: string;
  readonly columns: StatementCollectionColumn[];
  readonly rows: StatementCollectionRow[];
  readonly cellFactIds: string[];
}> {}

export interface StatementSelectedRelationFact extends StatementFactBase<"selectedRelation", {
  readonly relationId: string;
  readonly target: string;
  readonly nodes: string[];
  readonly operands: string[];
}> {}

export type StatementFact =
  | StatementSystemFact
  | StatementGivenFact
  | StatementGoalFact
  | StatementCollectionFact
  | StatementSelectedRelationFact;

export interface StatementCollectionIndex {
  readonly id: string;
  readonly factId: string;
  readonly rows: StatementCollectionRow[];
}

export interface StatementIRValidation {
  readonly valid: true;
  readonly supported: boolean;
  readonly metadataSupported: boolean;
  readonly collectionsSupported: boolean;
  readonly selectedPathSupported: boolean;
  readonly reasons: string[];
}

export interface StatementIR {
  readonly version: 1;
  readonly topicId: string | null;
  readonly systemFactId: string;
  readonly facts: StatementFact[];
  readonly visibleFactIds: string[];
  readonly scalarGivenFactIds: string[];
  readonly collectionFactIds: string[];
  readonly goalFactIds: string[];
  readonly selectedRelationFactIds: string[];
  readonly collections: StatementCollectionIndex[];
  readonly validation: StatementIRValidation;
}

export interface StatementIRInput {
  readonly givens?: readonly string[];
  readonly visibleGoals?: readonly string[];
  readonly system?: StatementSystem;
  readonly varsDb?: StatementVariableDatabase;
  readonly constantsDb?: StatementVariableDatabase;
  readonly topicConfig?: StatementTopicConfig;
  readonly displayMeta?: Record<string, StatementDisplayMeta>;
  readonly selectedPath?: unknown;
}

export interface StatementTopicConfig extends Record<string, unknown> {
  readonly id?: string;
  readonly title?: string;
  readonly noun?: string;
  readonly statementComposer?: (...args: unknown[]) => unknown;
}

export interface StatementCompositionNodeBase extends Record<string, unknown> {
  readonly id: string;
  readonly kind: "fact" | "paragraph" | "group" | "table" | "sequence";
  readonly factId?: string;
  readonly role?: string | null;
  readonly groupId?: string;
  readonly collectionId?: string;
  readonly rowIndex?: number;
  readonly collectionFactId?: string;
  readonly orderSource?: string;
  readonly children?: StatementCompositionNode[];
  readonly rows?: StatementCompositionNode[];
}

export interface StatementFactNode extends StatementCompositionNodeBase {
  readonly kind: "fact";
  readonly factId: string;
}

export interface StatementParagraphNode extends StatementCompositionNodeBase {
  readonly kind: "paragraph";
  readonly role: string | null;
  readonly children: StatementCompositionNode[];
}

export interface StatementGroupNode extends StatementCompositionNodeBase {
  readonly kind: "group";
  readonly groupId: string;
  readonly collectionId: string;
  readonly rowIndex: number;
  readonly children: StatementFactNode[];
}

export interface StatementTableNode extends StatementCompositionNodeBase {
  readonly kind: "table";
  readonly collectionFactId: string;
  readonly rows: StatementCompositionNode[];
}

export interface StatementSequenceNode extends StatementCompositionNodeBase {
  readonly kind: "sequence";
  readonly orderSource: string;
  readonly children: StatementFactNode[];
}

export type StatementCompositionNode =
  | StatementFactNode
  | StatementParagraphNode
  | StatementGroupNode
  | StatementTableNode
  | StatementSequenceNode;

export interface StatementComposition {
  readonly id: string;
  readonly layout: StatementLayout;
  readonly root: StatementParagraphNode;
}

export interface StatementCompositionSet {
  readonly candidates: StatementComposition[];
  readonly selectedIndex: number;
  readonly selected: StatementComposition;
}

export interface StatementValidationResult {
  readonly valid: boolean;
  readonly errors: string[];
}

export interface StatementInlineSegment extends Record<string, unknown> {
  readonly type: string;
  readonly text?: string;
  readonly variable?: string;
  readonly symbol?: string;
  readonly tex?: string;
  readonly children?: StatementInlineSegment[];
}

export interface StatementTableColumn {
  readonly id: string;
  readonly label: string;
  readonly rowHeader?: boolean;
}

export interface StatementTableCell {
  readonly text?: string | number;
  readonly content?: StatementInlineSegment[];
}

export interface StatementBlock extends Record<string, unknown> {
  readonly type: string;
  readonly role?: string;
  readonly content?: StatementInlineSegment[];
  readonly sourceFactIds?: string[];
  readonly caption?: string;
  readonly columns?: StatementTableColumn[];
  readonly rows?: Array<{ readonly cells: StatementTableCell[] }>;
}

export type StatementDocument = StatementBlock[] & {
  readonly statementIR?: StatementIR;
  readonly statementComposition?: StatementCompositionSet;
};

export interface StatementContext extends Record<string, unknown> {
  readonly seed?: string | number;
  readonly chooseComposition?: () => number;
  readonly selectedPath?: unknown;
}

export type StatementInlineRenderer = (
  segment: StatementInlineSegment,
  renderChildren: (segments: StatementInlineSegment[]) => string
) => string;

export type StatementBlockRenderer = (block: StatementBlock) => string;
