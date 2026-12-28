/**
 * Canonical typed engineering theory and deterministic discovery projections.
 *
 * A topic is ingested as a scoped set of quantity occurrences, relations,
 * assumptions, constraints, and source evidence. Similar quantities are never
 * silently merged: discovery emits evidence-bearing candidates only.
 */
import { parseMathAST, type BinaryOperator, type MathAst } from "../cas/ast.js";
import { isReservedMathToken, type VariableDatabase, type VariableMetadata } from "../cas/algebra.js";
import type { TopicDescriptorCore } from "../../types/topic.js";
import type { EngineeringQuantityKind, UnitQuantityKind } from "../../types/engineering.js";
import {
  areQuantityKindsCompatible,
  getUnitAtomBag,
  isDimEqual,
  type UnitKind
} from "../cas/units/definitions.js";

export interface KnowledgeTopicInput
  extends Pick<TopicDescriptorCore, "id">,
    Partial<Pick<TopicDescriptorCore, "title" | "subject" | "category" | "modelClassification" | "empiricalValidation" | "modelAssumptions" | "sources">> {
  readonly varsDb: VariableDatabase;
  // Equations, constraints, and assumptions remain unknown at this ingestion boundary:
  // legacy registry entries are parsed and normalized before entering the canonical theory.
  readonly equations?: readonly unknown[];
  readonly solverRelations?: readonly unknown[];
  readonly constraints?: readonly unknown[];
  readonly assumptions?: unknown;
}

export interface KnowledgeProvenance {
  readonly modelId: string;
  readonly sourceEntityId: string;
  readonly sourceField: string;
  readonly evidenceKind: "authored" | "derived" | "unknown";
  readonly description?: string;
  readonly citation?: string;
  readonly url?: string;
  readonly page?: string | number;
}

export type UnitSemantics =
  | {
      readonly status: "known";
      readonly dimension: Readonly<Record<string, number>>;
      readonly unitKind: UnitKind;
      readonly unitQuantityKind: UnitQuantityKind;
      readonly engineeringQuantityKind: EngineeringQuantityKind | null;
      readonly engineeringQuantityKindSource: "declared" | "not-declared";
      readonly scale: number;
      readonly offset: number;
      readonly isDimensionless: boolean;
      readonly isDegree: boolean;
    }
  | {
      readonly status: "unknown";
      readonly reason: "missing-unit" | "unknown-unit" | "invalid-unit" | "incompatible-unit-quantity-kind" | "invalid-engineering-quantity-kind" | "incompatible-engineering-quantity-dimension";
    };

export interface KnowledgeModelScope {
  readonly id: string;
  readonly topicId: string;
  readonly title: string;
  readonly subject: string | null;
  readonly category: string | null;
  readonly assumptions: readonly KnowledgeAssumption[];
  readonly modelClassification: string | null;
  readonly empiricalValidation: boolean | null;
  readonly sourceEvidence: readonly KnowledgeProvenance[];
  readonly provenance: KnowledgeProvenance;
}

export interface KnowledgeAssumption {
  readonly id: string;
  readonly modelId: string;
  readonly kind: string;
  readonly statement: string;
  readonly relationId: string | null;
  readonly provenance: KnowledgeProvenance;
}

export interface KnowledgeQuantityOccurrence {
  readonly id: string;
  readonly modelId: string;
  readonly localKey: string;
  readonly name: string;
  readonly symbol: string;
  readonly aliases: readonly string[];
  readonly dimensionLabel: string | null;
  readonly unit: string | null;
  readonly unitSemantics: UnitSemantics;
  readonly engineeringConceptId?: string;
  readonly semanticRole?: string;
  readonly boundaryId?: string;
  readonly domain?: Readonly<Record<string, unknown>>;
  readonly provenance: KnowledgeProvenance;
}

export type KnowledgeExpression =
  | { readonly kind: "number"; readonly value: string }
  | { readonly kind: "quantity"; readonly quantityId: string }
  | { readonly kind: "constant"; readonly name: string }
  | { readonly kind: "group"; readonly expression: KnowledgeExpression | null }
  | { readonly kind: "call"; readonly name: string; readonly argument: KnowledgeExpression | null }
  | {
      readonly kind: "binary";
      readonly operator: BinaryOperator;
      readonly left: KnowledgeExpression | null;
      readonly right: KnowledgeExpression | null;
    };

export interface KnowledgeEquality {
  readonly left: KnowledgeExpression;
  readonly right: KnowledgeExpression;
  readonly segmentIndex: number;
}

export type KnowledgeRelationExpression =
  | { readonly status: "parsed"; readonly equalities: readonly KnowledgeEquality[] }
  | { readonly status: "unsupported"; readonly raw: string; readonly reason: string };

export interface KnowledgeRelation {
  readonly id: string;
  readonly modelId: string;
  readonly sourceRelationId: string;
  readonly name: string;
  readonly kind: string;
  readonly classification: string | null;
  readonly solverCapable: boolean;
  readonly quantityIds: readonly string[];
  readonly unresolvedLocalKeys: readonly string[];
  readonly expression: KnowledgeRelationExpression;
  readonly constraints: readonly KnowledgeConstraint[];
  readonly assumptions: readonly KnowledgeAssumption[];
  readonly provenance: KnowledgeProvenance;
}

export type KnowledgeConstraint =
  | {
      readonly id: string;
      readonly modelId: string;
      readonly relationId: string | null;
      readonly kind: "variable-domain";
      readonly quantityId: string;
      readonly domain: Readonly<Record<string, unknown>>;
      readonly provenance: KnowledgeProvenance;
    }
  | {
      readonly id: string;
      readonly modelId: string;
      readonly relationId: string | null;
      readonly kind: "linear";
      readonly terms: readonly { readonly quantityId: string; readonly coefficient: number }[];
      readonly equals?: number;
      readonly tolerance?: number;
      readonly provenance: KnowledgeProvenance;
    }
  | {
      readonly id: string;
      readonly modelId: string;
      readonly relationId: string | null;
      readonly kind: "relational";
      readonly leftQuantityId: string;
      readonly operator: "<" | "<=" | ">" | ">=" | "==" | "!=";
      readonly rightValue?: number;
      readonly rightQuantityId?: string;
      readonly rightFactor?: number;
      readonly provenance: KnowledgeProvenance;
    }
  | {
      readonly id: string;
      readonly modelId: string;
      readonly relationId: string | null;
      readonly kind: "opaque";
      readonly raw: unknown;
      readonly reason: string;
      readonly provenance: KnowledgeProvenance;
    };

export interface KnowledgeComposition {
  readonly id: string;
  readonly modelId: string;
  readonly sourceModelIds: readonly string[];
  readonly boundaryRelationIds: readonly string[];
  readonly assumptionIds: readonly string[];
  readonly semantics: "explicitly-constrained-product";
  readonly provenance: KnowledgeProvenance;
}

export type BoundaryEqualityEvidence =
  | { readonly kind: "declared-boundary"; readonly boundaryId: string }
  | {
      readonly kind: "problem-assumption";
      readonly assumptionId: string;
      readonly statement: string;
      readonly sourceEntityId: string;
      readonly sourceField: string;
    };

export interface BoundaryEqualityAssertion {
  readonly id: string;
  readonly name?: string;
  readonly leftQuantityId: string;
  readonly rightQuantityId: string;
  readonly evidence: BoundaryEqualityEvidence;
}

export interface KnowledgeCompositionInput {
  readonly id: string;
  readonly title: string;
  readonly assertions: readonly BoundaryEqualityAssertion[];
}

export interface EngineeringKnowledgeTheory {
  readonly version: 1;
  readonly models: readonly KnowledgeModelScope[];
  readonly quantities: readonly KnowledgeQuantityOccurrence[];
  readonly relations: readonly KnowledgeRelation[];
  readonly constraints: readonly KnowledgeConstraint[];
  readonly compositions: readonly KnowledgeComposition[];
}

export interface CorrespondenceEvidence {
  readonly kind:
    | "explicit-concept-id"
    | "explicit-boundary-id"
    | "display-name"
    | "alias"
    | "symbol"
    | "local-key"
    | "dimension-label";
  readonly value: string;
}

export interface QuantityCorrespondenceCandidate {
  readonly id: string;
  readonly leftQuantityId: string;
  readonly rightQuantityId: string;
  readonly kind: "boundary-candidate" | "concept-candidate" | "structural-candidate";
  readonly status: "candidate";
  readonly canUnify: false;
  readonly score: number;
  readonly evidence: readonly CorrespondenceEvidence[];
  readonly leftRelationIds: readonly string[];
  readonly rightRelationIds: readonly string[];
  readonly leftSolverRelationIds: readonly string[];
  readonly rightSolverRelationIds: readonly string[];
  readonly solverCapableOnBothSides: boolean;
}

export interface StructuralRelationPattern {
  readonly id: string;
  readonly signature: string;
  readonly status: "structural-analogy";
  readonly equivalenceProven: false;
  readonly relationIds: readonly string[];
  readonly modelIds: readonly string[];
  readonly subjectLabels: readonly string[];
}

export interface KnowledgeDiscoveryResult {
  readonly version: 1;
  readonly quantityCorrespondences: readonly QuantityCorrespondenceCandidate[];
  readonly structuralPatterns: readonly StructuralRelationPattern[];
  readonly diagnostics: {
    readonly comparisons: number;
    readonly truncated: boolean;
    readonly maxComparisons: number;
    readonly maxCandidates: number;
    readonly unsupportedRelationCount: number;
    readonly opaqueConstraintCount: number;
    readonly unknownUnitQuantityCount: number;
  };
}

interface RecordValue {
  readonly [key: string]: unknown;
}

interface RelationInput extends RecordValue {
  readonly id?: unknown;
  readonly name?: unknown;
  readonly baseFormula?: unknown;
  readonly formula?: unknown;
  readonly nodes?: unknown;
  readonly kind?: unknown;
  readonly classification?: unknown;
  readonly solverCapable?: unknown;
  readonly constraints?: unknown;
  readonly provenance?: unknown;
}

const DEFAULT_MAX_COMPARISONS = 50000;
const DEFAULT_MAX_CANDIDATES = 5000;

function isRecord(value: unknown): value is RecordValue {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readString(record: RecordValue, key: string): string | null {
  return stringValue(record[key]);
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function stableId(...parts: readonly string[]): string {
  return JSON.stringify(parts);
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

const GRAPHEME_SEGMENTER = new Intl.Segmenter("en-US", { granularity: "grapheme" });
const WORD_SEGMENTER = new Intl.Segmenter("en-US", { granularity: "word" });

function normalizeText(value: string): string {
  const source = value.normalize("NFKC").trim().toLocaleLowerCase("en-US");
  let normalized = "";
  let separatorPending = false;
  for (const { segment } of GRAPHEME_SEGMENTER.segment(source)) {
    const wordSegment = [...WORD_SEGMENTER.segment(segment)][0];
    if (wordSegment?.isWordLike) {
      if (separatorPending && normalized.length > 0) normalized += " ";
      normalized += segment;
      separatorPending = false;
    } else if (normalized.length > 0) {
      separatorPending = true;
    }
  }
  return normalized;
}

function normalizeProvenance(
  modelId: string,
  sourceEntityId: string,
  sourceField: string,
  raw: unknown
): KnowledgeProvenance {
  if (typeof raw === "string" && raw.trim()) {
    return Object.freeze({
      modelId,
      sourceEntityId,
      sourceField,
      evidenceKind: "authored",
      description: raw.trim()
    });
  }
  if (isRecord(raw)) {
    const description = readString(raw, "description") ?? readString(raw, "note") ?? readString(raw, "title");
    const citation = readString(raw, "citation") ?? readString(raw, "reference") ?? readString(raw, "source");
    const url = readString(raw, "url");
    const page = typeof raw.page === "string" || typeof raw.page === "number" ? raw.page : undefined;
    const kind = readString(raw, "kind");
    const hasDeclaredEvidence = Boolean(description || citation || url || page !== undefined || kind);
    return Object.freeze({
      modelId,
      sourceEntityId,
      sourceField,
      evidenceKind: !hasDeclaredEvidence ? "unknown" : kind === "derived" || kind === "computed" ? "derived" : "authored",
      ...(description ? { description } : {}),
      ...(citation ? { citation } : {}),
      ...(url ? { url } : {}),
      ...(page !== undefined ? { page } : {})
    });
  }
  return Object.freeze({ modelId, sourceEntityId, sourceField, evidenceKind: "unknown" });
}

function normalizeAssumptions(modelId: string, topicId: string, raw: unknown, relationId: string | null = null): readonly KnowledgeAssumption[] {
  const isSingleAssumption = isRecord(raw) && Boolean(
    readString(raw, "statement") || readString(raw, "description") || readString(raw, "note")
  );
  const values = typeof raw === "string"
    ? [raw]
    : Array.isArray(raw)
      ? raw
      : isSingleAssumption
        ? [raw]
        : isRecord(raw)
          ? Object.entries(raw).map(([key, value]) => isRecord(value) ? { id: key, ...value } : { id: key, statement: value })
          : [];
  const assumptions: KnowledgeAssumption[] = [];
  values.forEach((value, index) => {
    const record = isRecord(value) ? value : null;
    const statement = typeof value === "string"
      ? value.trim()
      : record
        ? readString(record, "statement") ?? readString(record, "description") ?? readString(record, "note")
        : null;
    if (!statement) return;
    const id = record ? readString(record, "id") ?? String(index) : String(index);
    const kind = record ? readString(record, "kind") ?? "unspecified" : "unspecified";
    assumptions.push(Object.freeze({
      id: stableId("assumption", topicId, relationId ?? "model", id),
      modelId,
      kind,
      statement,
      relationId,
      provenance: normalizeProvenance(modelId, id, (relationId ? "relations." + relationId : "topic") + ".assumptions[" + index + "]", record?.provenance)
    }));
  });
  return Object.freeze(assumptions);
}

const ENGINEERING_QUANTITY_DIMENSIONS: Readonly<Record<EngineeringQuantityKind, Readonly<Record<string, number>>>> = Object.freeze({
  power: Object.freeze({ M: 1, L: 2, T: -3 }),
  torque: Object.freeze({ M: 1, L: 2, T: -2 }),
  energy: Object.freeze({ M: 1, L: 2, T: -2 }),
  "thermal-energy": Object.freeze({ M: 1, L: 2, T: -2 }),
  efficiency: Object.freeze({})
});

function isEngineeringQuantityKind(value: string): value is EngineeringQuantityKind {
  return Object.prototype.hasOwnProperty.call(ENGINEERING_QUANTITY_DIMENSIONS, value);
}

function isEngineeringQuantityDimensionCompatible(
  kind: EngineeringQuantityKind,
  dimension: Readonly<Record<string, number>>
): boolean {
  const expected = ENGINEERING_QUANTITY_DIMENSIONS[kind];
  return isDimEqual(expected, dimension);
}

export function resolveTopicVariableUnitSemantics(meta: VariableMetadata): UnitSemantics {
  const unit = stringValue(meta.unit);
  if (!unit) return Object.freeze({ status: "unknown", reason: "missing-unit" });
  const dimension = stringValue(meta.dimension);
  try {
    const bag = getUnitAtomBag(unit, dimension);
    if (bag.isUnknown) return Object.freeze({ status: "unknown", reason: "unknown-unit" });
    if (meta.unitQuantityKind !== undefined &&
        (typeof meta.unitQuantityKind !== "string" || !areQuantityKindsCompatible(meta.unitQuantityKind, bag.quantityKind))) {
      return Object.freeze({ status: "unknown", reason: "incompatible-unit-quantity-kind" });
    }
    const declaredEngineeringQuantityKind = typeof meta.engineeringQuantityKind === "string"
      ? meta.engineeringQuantityKind.trim().toLowerCase()
      : null;
    if (meta.engineeringQuantityKind !== undefined &&
        (!declaredEngineeringQuantityKind || !isEngineeringQuantityKind(declaredEngineeringQuantityKind))) {
      return Object.freeze({ status: "unknown", reason: "invalid-engineering-quantity-kind" });
    }
    if (declaredEngineeringQuantityKind &&
        isEngineeringQuantityKind(declaredEngineeringQuantityKind) &&
        !isEngineeringQuantityDimensionCompatible(declaredEngineeringQuantityKind, bag.dimMap)) {
      return Object.freeze({ status: "unknown", reason: "incompatible-engineering-quantity-dimension" });
    }
    const dimensionVector = Object.freeze(
      Object.fromEntries(Object.entries(bag.dimMap).sort(([left], [right]) => compareText(left, right)))
    );
    return Object.freeze({
      status: "known",
      dimension: dimensionVector,
      unitKind: bag.kind,
      unitQuantityKind: bag.quantityKind,
      engineeringQuantityKind: declaredEngineeringQuantityKind as EngineeringQuantityKind | null,
      engineeringQuantityKindSource: declaredEngineeringQuantityKind ? "declared" : "not-declared",
      scale: bag.scale,
      offset: bag.offset,
      isDimensionless: bag.isDimensionless,
      isDegree: bag.isDegree
    });
  } catch {
    return Object.freeze({ status: "unknown", reason: "invalid-unit" });
  }
}

function aliasValues(meta: VariableMetadata): readonly string[] {
  const values = [
    ...(Array.isArray(meta.aliases) ? meta.aliases : []),
    ...(Array.isArray(meta.nameAliases) ? meta.nameAliases : []),
    ...(Array.isArray(meta.symbolAliases) ? meta.symbolAliases : [])
  ];
  return Object.freeze([...new Set(values.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map(value => value.trim()))].sort());
}

function quantityOccurrenceId(topicId: string, key: string): string {
  return stableId("quantity", topicId, key);
}

function resolveLocalKey(token: string, varsDb: VariableDatabase): { key: string | null; ambiguous: boolean } {
  if (Object.hasOwn(varsDb, token) && varsDb[token]) return { key: token, ambiguous: false };
  const matches: string[] = [];
  for (const [key, meta] of Object.entries(varsDb)) {
    if (!meta) continue;
    const candidates = [
      ...(Array.isArray(meta.aliases) ? meta.aliases : []),
      ...(Array.isArray(meta.nameAliases) ? meta.nameAliases : []),
      ...(Array.isArray(meta.symbolAliases) ? meta.symbolAliases : []),
      meta.name,
      meta.symbol
    ];
    if (candidates.some(candidate => candidate === token)) matches.push(key);
  }
  if (matches.length === 1) return { key: matches[0] ?? null, ambiguous: false };
  return { key: null, ambiguous: matches.length > 1 };
}

function convertExpression(node: MathAst | null, topicId: string, varsDb: VariableDatabase): { expression: KnowledgeExpression | null; errors: readonly string[] } {
  if (!node) return { expression: null, errors: ["empty-expression"] };
  if (node.type === "num") return { expression: Object.freeze({ kind: "number", value: node.val }), errors: [] };
  if (node.type === "id") {
    const resolved = resolveLocalKey(node.name, varsDb);
    if (resolved.key) {
      return { expression: Object.freeze({ kind: "quantity", quantityId: quantityOccurrenceId(topicId, resolved.key) }), errors: [] };
    }
    if (resolved.ambiguous) return { expression: null, errors: ["ambiguous-identifier:" + node.name] };
    if (isReservedMathToken(node.name)) return { expression: Object.freeze({ kind: "constant", name: node.name }), errors: [] };
    return { expression: null, errors: ["unknown-identifier:" + node.name] };
  }
  if (node.type === "group") {
    const inner = convertExpression(node.expr, topicId, varsDb);
    return { expression: Object.freeze({ kind: "group", expression: inner.expression }), errors: inner.errors };
  }
  if (node.type === "call") {
    const inner = convertExpression(node.arg, topicId, varsDb);
    return { expression: Object.freeze({ kind: "call", name: node.fn, argument: inner.expression }), errors: inner.errors };
  }
  const left = convertExpression(node.left, topicId, varsDb);
  const right = convertExpression(node.right, topicId, varsDb);
  return {
    expression: Object.freeze({
      kind: "binary",
      operator: node.op,
      left: left.expression,
      right: right.expression
    }),
    errors: Object.freeze([...left.errors, ...right.errors])
  };
}

function splitEqualityChain(formula: string): readonly string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < formula.length; index += 1) {
    const character = formula[index];
    if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "=" && depth === 0 && formula[index - 1] !== ">" && formula[index - 1] !== "<" && formula[index + 1] !== "=") {
      parts.push(formula.slice(start, index).trim());
      start = index + 1;
    }
    if (depth < 0) return Object.freeze([]);
  }
  if (depth !== 0) return Object.freeze([]);
  parts.push(formula.slice(start).trim());
  return Object.freeze(parts.length >= 2 && parts.every(Boolean) ? parts : []);
}

function parseRelationExpression(formula: string, topicId: string, varsDb: VariableDatabase): KnowledgeRelationExpression {
  const sides = splitEqualityChain(formula);
  if (sides.length < 2) {
    return Object.freeze({ status: "unsupported", raw: formula, reason: "formula-is-not-a-supported-equality" });
  }
  const equalities: KnowledgeEquality[] = [];
  for (let index = 0; index < sides.length - 1; index += 1) {
    const leftSource = sides[index];
    const rightSource = sides[index + 1];
    if (!leftSource || !rightSource) continue;
    const leftAst = parseMathAST(leftSource);
    const rightAst = parseMathAST(rightSource);
    if (!leftAst || !rightAst) {
      return Object.freeze({ status: "unsupported", raw: formula, reason: "expression-parser-rejected-a-side" });
    }
    const left = convertExpression(leftAst, topicId, varsDb);
    const right = convertExpression(rightAst, topicId, varsDb);
    const errors = [...left.errors, ...right.errors];
    if (errors.length > 0 || !left.expression || !right.expression) {
      return Object.freeze({ status: "unsupported", raw: formula, reason: errors.join(";") || "expression-conversion-failed" });
    }
    equalities.push(Object.freeze({ left: left.expression, right: right.expression, segmentIndex: index }));
  }
  return Object.freeze({ status: "parsed", equalities: Object.freeze(equalities) });
}

function flattenRelationInputs(value: unknown, output: RelationInput[]): void {
  if (Array.isArray(value)) {
    for (const item of value) flattenRelationInputs(item, output);
    return;
  }
  if (isRecord(value)) output.push(value as RelationInput);
}

function relationInputKey(relation: RelationInput, index: number, source: string): string {
  const id = readString(relation, "id");
  if (id) return "id:" + id;
  const formula = readString(relation, "baseFormula") ?? readString(relation, "formula") ?? "";
  const nodes = readArray(relation.nodes)
    .filter((node): node is string => typeof node === "string")
    .map(node => node.trim())
    .filter(Boolean)
    .sort();
  if (!formula && nodes.length === 0) return source + ":anonymous:" + index;
  return "signature:" + JSON.stringify([formula, nodes]);
}

function mergeRelationInputs(equations: unknown, solverRelations: unknown): RelationInput[] {
  const equationInputs: RelationInput[] = [];
  const solverInputs: RelationInput[] = [];
  flattenRelationInputs(equations, equationInputs);
  flattenRelationInputs(solverRelations, solverInputs);
  const result: RelationInput[] = [];
  const indexByKey = new Map<string, number>();

  equationInputs.forEach((relation, index) => {
    const key = relationInputKey(relation, index, "equation");
    if (indexByKey.has(key)) {
      result.push(relation);
      return;
    }
    indexByKey.set(key, result.length);
    result.push(relation);
  });

  solverInputs.forEach((relation, index) => {
    const key = relationInputKey(relation, index, "solver");
    const existingIndex = indexByKey.get(key);
    if (existingIndex === undefined) {
      indexByKey.set(key, result.length);
      result.push({ ...relation, solverCapable: relation.solverCapable === false ? false : true });
      return;
    }
    const existing = result[existingIndex];
    if (!existing) return;
    const merged: Record<string, unknown> = { ...existing, ...relation };
    if (!readString(merged, "baseFormula") && readString(existing, "baseFormula")) merged.baseFormula = existing.baseFormula;
    if (!readString(merged, "formula") && readString(existing, "formula")) merged.formula = existing.formula;
    if (!Array.isArray(merged.nodes) || merged.nodes.length === 0) merged.nodes = existing.nodes;
    merged.solverCapable = relation.solverCapable === false ? false : true;
    result[existingIndex] = merged as RelationInput;
  });
  return result;
}

function relationQuantityIds(relation: RelationInput, expression: KnowledgeRelationExpression, topicId: string, varsDb: VariableDatabase): { ids: readonly string[]; unresolved: readonly string[] } {
  const ids = new Set<string>();
  const unresolved = new Set<string>();
  const nodes = Array.isArray(relation.nodes) ? relation.nodes : [];
  for (const node of nodes) {
    if (typeof node !== "string") continue;
    const resolved = resolveLocalKey(node, varsDb);
    if (resolved.key) ids.add(quantityOccurrenceId(topicId, resolved.key));
    else unresolved.add(node);
  }
  const visit = (node: KnowledgeExpression | null): void => {
    if (!node) return;
    if (node.kind === "quantity") ids.add(node.quantityId);
    else if (node.kind === "group") visit(node.expression);
    else if (node.kind === "call") visit(node.argument);
    else if (node.kind === "binary") {
      visit(node.left);
      visit(node.right);
    }
  };
  if (expression.status === "parsed") {
    for (const equality of expression.equalities) {
      visit(equality.left);
      visit(equality.right);
    }
  }
  return { ids: Object.freeze([...ids].sort()), unresolved: Object.freeze([...unresolved].sort()) };
}

function normalizeConstraint(
  raw: unknown,
  modelId: string,
  topicId: string,
  varsDb: VariableDatabase,
  relationId: string | null,
  index: number
): KnowledgeConstraint {
  const id = stableId("constraint", topicId, relationId ?? "model", String(index));
  const provenance = normalizeProvenance(modelId, id, relationId ? "relation.constraints" : "topic.constraints", isRecord(raw) ? raw.provenance : undefined);
  const record = isRecord(raw) ? raw : null;
  if (!record) return Object.freeze({ id, modelId, relationId, kind: "opaque", raw, reason: "constraint-is-not-an-object", provenance });

  const variable = readString(record, "variable");
  if (variable) {
    const resolved = resolveLocalKey(variable, varsDb);
    const domainSource = isRecord(record.domain) ? record.domain : record;
    const domainKeys = ["min", "max", "minInclusive", "maxInclusive", "positive", "nonNegative", "nonzero", "integer", "oneOf"];
    const domain: Record<string, unknown> = {};
    for (const key of domainKeys) {
      if (Object.hasOwn(domainSource, key)) domain[key] = domainSource[key];
    }
    if (resolved.key && Object.keys(domain).length > 0) {
      return Object.freeze({
        id, modelId, relationId, kind: "variable-domain",
        quantityId: quantityOccurrenceId(topicId, resolved.key),
        domain: Object.freeze(domain),
        provenance
      });
    }
  }

  if (Array.isArray(record.terms)) {
    const terms: { quantityId: string; coefficient: number }[] = [];
    let valid = true;
    for (const term of record.terms) {
      if (!isRecord(term) || typeof term.variable !== "string") { valid = false; break; }
      const resolved = resolveLocalKey(term.variable, varsDb);
      const coefficient = readNumber(term.coefficient);
      if (!resolved.key || coefficient === null) { valid = false; break; }
      terms.push(Object.freeze({ quantityId: quantityOccurrenceId(topicId, resolved.key), coefficient }));
    }
    const equals = readNumber(record.equals);
    if (valid && terms.length > 0) {
      return Object.freeze({
        id, modelId, relationId, kind: "linear",
        terms: Object.freeze(terms),
        ...(equals !== null ? { equals } : {}),
        ...(readNumber(record.tolerance) !== null ? { tolerance: readNumber(record.tolerance) as number } : {}),
        provenance
      });
    }
  }

  const left = readString(record, "left");
  const operator = readString(record, "operator");
  if (left && (operator === "<" || operator === "<=" || operator === ">" || operator === ">=" || operator === "==" || operator === "!=")) {
    const resolvedLeft = resolveLocalKey(left, varsDb);
    const rightVariable = readString(record, "rightVariable");
    const resolvedRight = rightVariable ? resolveLocalKey(rightVariable, varsDb) : null;
    const rightValue = readNumber(record.right);
    const rightFactor = readNumber(record.rightFactor);
    if (resolvedLeft.key && (rightValue !== null || resolvedRight?.key)) {
      return Object.freeze({
        id, modelId, relationId, kind: "relational",
        leftQuantityId: quantityOccurrenceId(topicId, resolvedLeft.key),
        operator,
        ...(rightValue !== null ? { rightValue } : {}),
        ...(resolvedRight?.key ? { rightQuantityId: quantityOccurrenceId(topicId, resolvedRight.key) } : {}),
        ...(rightFactor !== null ? { rightFactor } : {}),
        provenance
      });
    }
  }

  return Object.freeze({ id, modelId, relationId, kind: "opaque", raw, reason: "constraint-shape-is-not-in-the-supported-kernel", provenance });
}

function normalizeQuantity(topicId: string, modelId: string, key: string, meta: VariableMetadata): KnowledgeQuantityOccurrence {
  const name = stringValue(meta.name) ?? key;
  const symbol = stringValue(meta.symbol) ?? key;
  const dimensionLabel = stringValue(meta.dimension);
  const unit = stringValue(meta.unit);
  const conceptId = stringValue(meta.engineeringConceptId);
  const semanticRole = stringValue(meta.semanticRole);
  const boundaryId = stringValue(meta.boundaryId);
  const domain = isRecord(meta.domain) ? Object.freeze({ ...meta.domain }) : undefined;
  return Object.freeze({
    id: quantityOccurrenceId(topicId, key),
    modelId,
    localKey: key,
    name,
    symbol,
    aliases: aliasValues(meta),
    dimensionLabel,
    unit,
    unitSemantics: resolveTopicVariableUnitSemantics(meta),
    ...(conceptId ? { engineeringConceptId: conceptId } : {}),
    ...(semanticRole ? { semanticRole } : {}),
    ...(boundaryId ? { boundaryId } : {}),
    ...(domain ? { domain } : {}),
    provenance: normalizeProvenance(modelId, key, "varsDb." + key, meta.provenance)
  });
}

function normalizeRelation(
  topicId: string,
  modelId: string,
  relation: RelationInput,
  index: number,
  varsDb: VariableDatabase
): KnowledgeRelation {
  const localId = stringValue(relation.id) ?? String(index);
  const id = stableId("relation", topicId, localId, String(index));
  const formula = stringValue(relation.baseFormula) ?? stringValue(relation.formula) ?? "";
  const expression = parseRelationExpression(formula, topicId, varsDb);
  const participants = relationQuantityIds(relation, expression, topicId, varsDb);
  const constraints = readArray(relation.constraints).map((constraint, constraintIndex) =>
    normalizeConstraint(constraint, modelId, topicId, varsDb, id, constraintIndex)
  );
  return Object.freeze({
    id,
    modelId,
    sourceRelationId: localId,
    name: stringValue(relation.name) ?? localId,
    kind: stringValue(relation.kind) ?? "equation",
    classification: stringValue(relation.classification),
    solverCapable: relation.solverCapable === true && expression.status === "parsed" && participants.unresolved.length === 0,
    quantityIds: participants.ids,
    unresolvedLocalKeys: participants.unresolved,
    expression,
    constraints: Object.freeze(constraints),
    assumptions: normalizeAssumptions(modelId, topicId, relation.assumptions, id),
    provenance: normalizeProvenance(modelId, localId, "equations." + localId, relation.provenance)
  });
}

export function createEngineeringKnowledgeTheory(topics: readonly KnowledgeTopicInput[]): EngineeringKnowledgeTheory {
  const topicIds = new Set<string>();
  const models: KnowledgeModelScope[] = [];
  const quantities: KnowledgeQuantityOccurrence[] = [];
  const relations: KnowledgeRelation[] = [];
  const constraints: KnowledgeConstraint[] = [];

  for (const topic of topics) {
    if (!topic || typeof topic.id !== "string" || !topic.id.trim()) throw new Error("Every knowledge topic requires a non-empty id.");
    const topicId = topic.id.trim();
    if (topicIds.has(topicId)) throw new Error("Duplicate knowledge topic id: " + topicId);
    if (!isRecord(topic.varsDb)) throw new Error("Knowledge topic " + topicId + " requires a variable database object.");
    topicIds.add(topicId);
    const varsDb = topic.varsDb;
    const modelId = stableId("model", topicId);
    if (topic.modelAssumptions !== undefined &&
        (!Array.isArray(topic.modelAssumptions) || topic.modelAssumptions.some(value => typeof value !== "string"))) {
      throw new Error("Knowledge topic " + topicId + " has invalid model assumptions; expected an array of strings.");
    }
    if (topic.sources !== undefined &&
        (!Array.isArray(topic.sources) || topic.sources.some(value => typeof value !== "string"))) {
      throw new Error("Knowledge topic " + topicId + " has invalid sources; expected an array of citation strings.");
    }
    if (topic.modelClassification !== undefined && typeof topic.modelClassification !== "string") {
      throw new Error("Knowledge topic " + topicId + " has an invalid model classification.");
    }
    if (topic.empiricalValidation !== undefined && typeof topic.empiricalValidation !== "boolean") {
      throw new Error("Knowledge topic " + topicId + " has an invalid empirical-validation declaration.");
    }

    const assumptions = normalizeAssumptions(modelId, topicId, topic.assumptions ?? topic.modelAssumptions);
    const sourceEvidence = Object.freeze((topic.sources ?? []).flatMap((source, index) => {
      const citation = source.trim();
      return citation
        ? [normalizeProvenance(modelId, topicId, "sources[" + index + "]", { citation, kind: "authored" })]
        : [];
    }));
    models.push(Object.freeze({
      id: modelId,
      topicId,
      title: stringValue(topic.title) ?? topicId,
      subject: stringValue(topic.subject),
      category: stringValue(topic.category),
      assumptions,
      modelClassification: stringValue(topic.modelClassification),
      empiricalValidation: typeof topic.empiricalValidation === "boolean" ? topic.empiricalValidation : null,
      sourceEvidence,
      provenance: normalizeProvenance(modelId, topicId, "topic", undefined)
    }));

    for (const [key, meta] of Object.entries(varsDb)) {
      if (meta) quantities.push(normalizeQuantity(topicId, modelId, key, meta));
    }

    const relationSource = mergeRelationInputs(topic.equations ?? [], topic.solverRelations ?? []);
    relationSource.forEach((relation, index) => {
      const normalized = normalizeRelation(topicId, modelId, relation, index, varsDb);
      relations.push(normalized);
      constraints.push(...normalized.constraints);
    });

    readArray(topic.constraints).forEach((constraint, index) => {
      constraints.push(normalizeConstraint(constraint, modelId, topicId, varsDb, null, index));
    });
  }

  return Object.freeze({
    version: 1,
    models: Object.freeze(models),
    quantities: Object.freeze(quantities),
    relations: Object.freeze(relations),
    constraints: Object.freeze(constraints),
    compositions: Object.freeze([])
  });
}

function affineQuantityExpression(quantityId: string, scale: number, offset: number): KnowledgeExpression {
  if (!Number.isFinite(scale) || scale === 0 || !Number.isFinite(offset)) {
    throw new Error("Boundary unit conversion must have finite, non-zero scale and finite offset.");
  }
  const quantity: KnowledgeExpression = Object.freeze({ kind: "quantity", quantityId });
  const scaled: KnowledgeExpression = scale === 1
    ? quantity
    : Object.freeze({
        kind: "binary",
        operator: "*",
        left: Object.freeze({ kind: "number", value: String(scale) }),
        right: quantity
      });
  return offset === 0
    ? scaled
    : Object.freeze({
        kind: "binary",
        operator: "+",
        left: scaled,
        right: Object.freeze({ kind: "number", value: String(offset) })
      });
}

export function composeEngineeringKnowledgeTheory(
  theory: EngineeringKnowledgeTheory,
  input: KnowledgeCompositionInput
): EngineeringKnowledgeTheory {
  if (!input || typeof input.id !== "string" || !input.id.trim()) {
    throw new Error("A composition requires a non-empty id.");
  }
  if (typeof input.title !== "string" || !input.title.trim()) {
    throw new Error("A composition requires a non-empty title.");
  }
  if (!Array.isArray(input.assertions) || input.assertions.length === 0) {
    throw new Error("A composition requires at least one explicit boundary assertion.");
  }

  const compositionKey = input.id.trim();
  const compositionId = stableId("composition", compositionKey);
  if (theory.compositions.some(composition => composition.id === compositionId)) {
    throw new Error("Duplicate knowledge composition id: " + compositionKey);
  }

  const quantityById = new Map(theory.quantities.map(quantity => [quantity.id, quantity]));
  const modelIds = new Set(theory.models.map(model => model.id));
  const sourceModelIds = new Set<string>();
  const adjacency = new Map<string, Set<string>>();
  const assertionIds = new Set<string>();
  const quantityPairs = new Set<string>();
  const boundaryRelations: KnowledgeRelation[] = [];
  const assumptions: KnowledgeAssumption[] = [];

  for (const assertion of input.assertions) {
    if (!assertion || typeof assertion.id !== "string" || !assertion.id.trim()) {
      throw new Error("Every boundary assertion requires a non-empty id.");
    }
    const assertionId = assertion.id.trim();
    if (assertionIds.has(assertionId)) throw new Error("Duplicate boundary assertion id: " + assertionId);
    assertionIds.add(assertionId);

    const left = quantityById.get(assertion.leftQuantityId);
    const right = quantityById.get(assertion.rightQuantityId);
    if (!left || !right) throw new Error("Boundary assertion references an unknown quantity occurrence.");
    if (left.id === right.id || left.modelId === right.modelId) {
      throw new Error("A boundary equality must connect distinct quantity occurrences from different source models.");
    }
    if (!modelIds.has(left.modelId) || !modelIds.has(right.modelId)) {
      throw new Error("Boundary assertion references a quantity outside the source theory.");
    }
    if (left.unitSemantics.status !== "known" || right.unitSemantics.status !== "known") {
      throw new Error("Boundary equality requires known unit semantics on both quantity occurrences.");
    }
    if (!unitSemanticsAdmissibleForComposition(left.unitSemantics, right.unitSemantics)) {
      throw new Error("Boundary equality requires compatible dimensions, quantity kinds, and unit kinds.");
    }

    const pairKey = stableId(...[left.id, right.id].sort(compareText));
    if (quantityPairs.has(pairKey)) throw new Error("Duplicate boundary equality for the same quantity pair.");
    quantityPairs.add(pairKey);

    sourceModelIds.add(left.modelId);
    sourceModelIds.add(right.modelId);
    const leftNeighbors = adjacency.get(left.modelId) ?? new Set<string>();
    const rightNeighbors = adjacency.get(right.modelId) ?? new Set<string>();
    leftNeighbors.add(right.modelId);
    rightNeighbors.add(left.modelId);
    adjacency.set(left.modelId, leftNeighbors);
    adjacency.set(right.modelId, rightNeighbors);

    const evidence = assertion.evidence;
    if (!evidence || typeof evidence !== "object") {
      throw new Error("Boundary equality requires explicit evidence; discovered correspondence candidates are not assertions.");
    }

    let assumptionKind: string;
    let assumptionStatement: string;
    let assumptionProvenance: KnowledgeProvenance;
    if (evidence.kind === "declared-boundary") {
      const boundaryId = typeof evidence.boundaryId === "string" ? evidence.boundaryId.trim() : "";
      if (!boundaryId || left.boundaryId !== boundaryId || right.boundaryId !== boundaryId) {
        throw new Error("Declared-boundary evidence must match the boundary id on both quantity occurrences.");
      }
      assumptionKind = "declared-boundary";
      assumptionStatement = "Both quantity occurrences are explicitly declared at boundary " + boundaryId + ".";
      assumptionProvenance = Object.freeze({
        modelId: stableId("composition-model", compositionKey),
        sourceEntityId: assertionId,
        sourceField: "evidence.boundaryId",
        evidenceKind: "derived",
        description: assumptionStatement
      });
    } else if (evidence.kind === "problem-assumption") {
      const assumptionId = typeof evidence.assumptionId === "string" ? evidence.assumptionId.trim() : "";
      const statement = typeof evidence.statement === "string" ? evidence.statement.trim() : "";
      const sourceEntityId = typeof evidence.sourceEntityId === "string" ? evidence.sourceEntityId.trim() : "";
      const sourceField = typeof evidence.sourceField === "string" ? evidence.sourceField.trim() : "";
      if (!assumptionId || !statement || !sourceEntityId || !sourceField) {
        throw new Error("Problem-assumption evidence requires an id, statement, source entity, and source field.");
      }
      assumptionKind = "problem-assumption";
      assumptionStatement = statement;
      assumptionProvenance = Object.freeze({
        modelId: stableId("composition-model", compositionKey),
        sourceEntityId,
        sourceField,
        evidenceKind: "authored",
        description: statement
      });
    } else {
      throw new Error("Unsupported boundary evidence kind.");
    }

    const relationId = stableId("relation", compositionKey, assertionId);
    const assumption: KnowledgeAssumption = Object.freeze({
      id: stableId("assumption", compositionKey, assertionId, assumptionKind),
      modelId: stableId("composition-model", compositionKey),
      kind: assumptionKind,
      statement: assumptionStatement,
      relationId,
      provenance: assumptionProvenance
    });
    const leftExpression = affineQuantityExpression(left.id, left.unitSemantics.scale, left.unitSemantics.offset);
    const rightExpression = affineQuantityExpression(right.id, right.unitSemantics.scale, right.unitSemantics.offset);
    const relationProvenance: KnowledgeProvenance = Object.freeze({
      ...assumptionProvenance,
      modelId: stableId("composition-model", compositionKey)
    });
    const relation: KnowledgeRelation = Object.freeze({
      id: relationId,
      modelId: stableId("composition-model", compositionKey),
      sourceRelationId: assertionId,
      name: typeof assertion.name === "string" && assertion.name.trim()
        ? assertion.name.trim()
        : "Boundary equality " + assertionId,
      kind: "boundary-equality",
      classification: "explicit-composition-assumption",
      solverCapable: true,
      quantityIds: Object.freeze([left.id, right.id].sort(compareText)),
      unresolvedLocalKeys: Object.freeze([]),
      expression: Object.freeze({
        status: "parsed",
        equalities: Object.freeze([Object.freeze({
          left: leftExpression,
          right: rightExpression,
          segmentIndex: 0
        })])
      }),
      constraints: Object.freeze([]),
      assumptions: Object.freeze([assumption]),
      provenance: relationProvenance
    });
    assumptions.push(assumption);
    boundaryRelations.push(relation);
  }

  const orderedSourceModelIds = [...sourceModelIds].sort(compareText);
  if (orderedSourceModelIds.length < 2) {
    throw new Error("A composed theory must span at least two source models.");
  }
  const visited = new Set<string>();
  const pending = [orderedSourceModelIds[0] as string];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!visited.has(neighbor)) pending.push(neighbor);
    }
  }
  if (visited.size !== orderedSourceModelIds.length) {
    throw new Error("Boundary assertions must connect every source model in one composition.");
  }

  const modelId = stableId("composition-model", compositionKey);
  const provenance: KnowledgeProvenance = Object.freeze({
    modelId,
    sourceEntityId: compositionKey,
    sourceField: "composition",
    evidenceKind: "derived",
    description: "Composite theory formed from source models through explicit boundary assertions."
  });
  const model: KnowledgeModelScope = Object.freeze({
    id: modelId,
    topicId: "composition:" + compositionKey,
    title: input.title.trim(),
    subject: null,
    category: "composed-system",
    assumptions: Object.freeze(assumptions),
    modelClassification: "composed-system",
    empiricalValidation: null,
    sourceEvidence: Object.freeze([]),
    provenance
  });
  const composition: KnowledgeComposition = Object.freeze({
    id: compositionId,
    modelId,
    sourceModelIds: Object.freeze(orderedSourceModelIds),
    boundaryRelationIds: Object.freeze(boundaryRelations.map(relation => relation.id).sort(compareText)),
    assumptionIds: Object.freeze(assumptions.map(assumption => assumption.id).sort(compareText)),
    semantics: "explicitly-constrained-product",
    provenance
  });

  return Object.freeze({
    version: theory.version,
    models: Object.freeze([...theory.models, model]),
    quantities: theory.quantities,
    relations: Object.freeze([...theory.relations, ...boundaryRelations]),
    constraints: theory.constraints,
    compositions: Object.freeze([...theory.compositions, composition])
  });
}

function positiveLimit(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
}

function dimensionSignature(value: UnitSemantics): string | null {
  if (value.status !== "known") return null;
  return Object.entries(value.dimension).map(([key, exponent]) => key + "^" + String(exponent)).join("|");
}

function unitSemanticsCompatible(left: UnitSemantics, right: UnitSemantics): boolean {
  if (left.status !== "known" || right.status !== "known") return false;
  return left.unitKind === right.unitKind &&
    isDimEqual(left.dimension, right.dimension) &&
    areQuantityKindsCompatible(left.unitQuantityKind, right.unitQuantityKind) &&
    left.engineeringQuantityKind === right.engineeringQuantityKind;
}

function unitSemanticsAdmissibleForComposition(left: UnitSemantics, right: UnitSemantics): boolean {
  if (!unitSemanticsCompatible(left, right) || left.status !== "known" || right.status !== "known") {
    return false;
  }
  const hasSemanticKind = (value: Extract<UnitSemantics, { status: "known" }>): boolean =>
    value.engineeringQuantityKind !== null || value.unitQuantityKind !== "linear";
  return hasSemanticKind(left) && hasSemanticKind(right);
}

function correspondenceEvidence(
  left: KnowledgeQuantityOccurrence,
  right: KnowledgeQuantityOccurrence
): readonly CorrespondenceEvidence[] {
  const evidence: CorrespondenceEvidence[] = [];
  if (left.engineeringConceptId && left.engineeringConceptId === right.engineeringConceptId) {
    evidence.push({ kind: "explicit-concept-id", value: left.engineeringConceptId });
  }
  if (left.boundaryId && left.boundaryId === right.boundaryId) {
    evidence.push({ kind: "explicit-boundary-id", value: left.boundaryId });
  }
  if (normalizeText(left.name) && normalizeText(left.name) === normalizeText(right.name)) {
    evidence.push({ kind: "display-name", value: normalizeText(left.name) });
  }
  const rightAliases = new Set(right.aliases.map(normalizeText));
  const alias = left.aliases.map(normalizeText).find(value => value && rightAliases.has(value));
  if (alias) evidence.push({ kind: "alias", value: alias });
  if (left.symbol && left.symbol === right.symbol) evidence.push({ kind: "symbol", value: left.symbol });
  if (left.localKey && left.localKey === right.localKey) evidence.push({ kind: "local-key", value: left.localKey });
  if (left.dimensionLabel && normalizeText(left.dimensionLabel) === normalizeText(right.dimensionLabel ?? "")) {
    evidence.push({ kind: "dimension-label", value: normalizeText(left.dimensionLabel) });
  }
  return Object.freeze(evidence.map(item => Object.freeze(item)));
}

const EVIDENCE_WEIGHT: Readonly<Record<CorrespondenceEvidence["kind"], number>> = Object.freeze({
  "explicit-concept-id": 1,
  "explicit-boundary-id": 0.99,
  "display-name": 0.9,
  alias: 0.85,
  symbol: 0.75,
  "local-key": 0.65,
  "dimension-label": 0.6
});

function expressionShape(expression: KnowledgeExpression | null): string {
  if (!expression) return "empty";
  if (expression.kind === "number") return "number";
  if (expression.kind === "quantity") return "quantity";
  if (expression.kind === "constant") return "constant:" + expression.name;
  if (expression.kind === "group") return expressionShape(expression.expression);
  if (expression.kind === "call") return "call:" + expression.name + "(" + expressionShape(expression.argument) + ")";
  const left = expressionShape(expression.left);
  const right = expressionShape(expression.right);
  if (expression.operator === "+" || expression.operator === "*") {
    const children = [left, right].sort();
    return expression.operator + "(" + children[0] + "," + children[1] + ")";
  }
  return expression.operator + "(" + left + "," + right + ")";
}

function relationShapeSignature(relation: KnowledgeRelation): string | null {
  if (relation.expression.status !== "parsed" || !relation.solverCapable) return null;
  const equalities = relation.expression.equalities.map(equality => {
    const sides = [expressionShape(equality.left), expressionShape(equality.right)].sort();
    return sides[0] + "=" + sides[1];
  }).sort();
  return "equation:" + equalities.join("&");
}

export function discoverEngineeringKnowledgeStructures(
  theory: EngineeringKnowledgeTheory,
  options: { readonly maxComparisons?: number; readonly maxCandidates?: number } = {}
): KnowledgeDiscoveryResult {
  const maxComparisons = positiveLimit(options.maxComparisons, DEFAULT_MAX_COMPARISONS);
  const maxCandidates = positiveLimit(options.maxCandidates, DEFAULT_MAX_CANDIDATES);
  const relationsByQuantity = new Map<string, string[]>();
  const solverRelationsByQuantity = new Map<string, string[]>();
  for (const relation of theory.relations) {
    for (const quantityId of relation.quantityIds) {
      const values = relationsByQuantity.get(quantityId) ?? [];
      values.push(relation.id);
      relationsByQuantity.set(quantityId, values);
      if (relation.solverCapable) {
        const solverValues = solverRelationsByQuantity.get(quantityId) ?? [];
        solverValues.push(relation.id);
        solverRelationsByQuantity.set(quantityId, solverValues);
      }
    }
  }

  const buckets = new Map<string, KnowledgeQuantityOccurrence[]>();
  for (const quantity of theory.quantities) {
    if (quantity.unitSemantics.status !== "known" || !(relationsByQuantity.get(quantity.id)?.length)) continue;
    const signature = dimensionSignature(quantity.unitSemantics);
    if (!signature) continue;
    const key = signature + "|" + quantity.unitSemantics.unitKind;
    const values = buckets.get(key) ?? [];
    values.push(quantity);
    buckets.set(key, values);
  }

  const candidates: QuantityCorrespondenceCandidate[] = [];
  let comparisons = 0;
  let truncated = false;
  const orderedBuckets = [...buckets.entries()].sort(([left], [right]) => compareText(left, right));
  outer: for (const [, bucket] of orderedBuckets) {
    const ordered = [...bucket].sort((left, right) => compareText(left.id, right.id));
    for (let leftIndex = 0; leftIndex < ordered.length; leftIndex += 1) {
      const left = ordered[leftIndex];
      if (!left) continue;
      for (let rightIndex = leftIndex + 1; rightIndex < ordered.length; rightIndex += 1) {
        const right = ordered[rightIndex];
        if (!right || left.modelId === right.modelId) continue;
        comparisons += 1;
        if (comparisons > maxComparisons) {
          truncated = true;
          break outer;
        }
        if (!unitSemanticsCompatible(left.unitSemantics, right.unitSemantics)) continue;
        const evidence = correspondenceEvidence(left, right);
        if (evidence.length === 0) continue;
        const score = Math.max(...evidence.map(item => EVIDENCE_WEIGHT[item.kind]));
        const kind = evidence.some(item => item.kind === "explicit-boundary-id")
          ? "boundary-candidate"
          : evidence.some(item => item.kind === "explicit-concept-id" || item.kind === "display-name" || item.kind === "alias")
            ? "concept-candidate"
            : "structural-candidate";
        const leftRelationIds = Object.freeze([...(relationsByQuantity.get(left.id) ?? [])].sort());
        const rightRelationIds = Object.freeze([...(relationsByQuantity.get(right.id) ?? [])].sort());
        const leftSolverRelationIds = Object.freeze([...(solverRelationsByQuantity.get(left.id) ?? [])].sort());
        const rightSolverRelationIds = Object.freeze([...(solverRelationsByQuantity.get(right.id) ?? [])].sort());
        candidates.push(Object.freeze({
          id: stableId("correspondence-candidate", left.id, right.id),
          leftQuantityId: left.id,
          rightQuantityId: right.id,
          kind,
          status: "candidate",
          canUnify: false,
          score,
          evidence,
          leftRelationIds,
          rightRelationIds,
          leftSolverRelationIds,
          rightSolverRelationIds,
          solverCapableOnBothSides: leftSolverRelationIds.length > 0 && rightSolverRelationIds.length > 0
        }));
        if (candidates.length > maxCandidates) {
          candidates.pop();
          truncated = true;
          break outer;
        }
      }
    }
  }

  const patternGroups = new Map<string, KnowledgeRelation[]>();
  for (const relation of theory.relations) {
    const signature = relationShapeSignature(relation);
    if (!signature) continue;
    const group = patternGroups.get(signature) ?? [];
    group.push(relation);
    patternGroups.set(signature, group);
  }
  const structuralPatterns: StructuralRelationPattern[] = [];
  for (const [signature, group] of [...patternGroups.entries()].sort(([left], [right]) => compareText(left, right))) {
    const modelIds = [...new Set(group.map(relation => relation.modelId))].sort();
    if (modelIds.length < 2) continue;
    const relationIds = group.map(relation => relation.id).sort();
    const subjectLabels = [...new Set(theory.models.filter(model => modelIds.includes(model.id)).map(model => model.subject ?? model.category ?? model.title))].sort();
    structuralPatterns.push(Object.freeze({
      id: stableId("structural-pattern", signature),
      signature,
      status: "structural-analogy",
      equivalenceProven: false,
      relationIds: Object.freeze(relationIds),
      modelIds: Object.freeze(modelIds),
      subjectLabels: Object.freeze(subjectLabels)
    }));
  }

  return Object.freeze({
    version: 1,
    quantityCorrespondences: Object.freeze(candidates.sort((left, right) => right.score - left.score || compareText(left.id, right.id))),
    structuralPatterns: Object.freeze(structuralPatterns),
    diagnostics: Object.freeze({
      comparisons,
      truncated,
      maxComparisons,
      maxCandidates,
      unsupportedRelationCount: theory.relations.filter(relation => relation.expression.status === "unsupported").length,
      opaqueConstraintCount: theory.constraints.filter(constraint => constraint.kind === "opaque").length,
      unknownUnitQuantityCount: theory.quantities.filter(quantity => quantity.unitSemantics.status === "unknown").length
    })
  });
}
