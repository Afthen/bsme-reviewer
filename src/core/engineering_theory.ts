/**
 * Canonical typed engineering theory and deterministic discovery projections.
 *
 * A topic is ingested as a scoped set of quantity occurrences, relations,
 * assumptions, constraints, and source evidence. Similar quantities are never
 * silently merged: discovery emits evidence-bearing candidates only.
 */
import { parseMathAST, type BinaryOperator, type MathAst } from "../cas/ast.js";
import { isReservedMathToken, type VariableDatabase, type VariableMetadata } from "../cas/algebra.js";
import {
  areQuantityKindsCompatible,
  getUnitAtomBag,
  isDimEqual,
  type UnitKind
} from "../cas/units/definitions.js";

export interface KnowledgeTopicInput {
  readonly id: string;
  readonly title?: string;
  readonly subject?: string;
  readonly category?: string;
  readonly varsDb: VariableDatabase;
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
      readonly quantityKind: string;
      readonly scale: number;
      readonly offset: number;
      readonly isDimensionless: boolean;
      readonly isDegree: boolean;
    }
  | {
      readonly status: "unknown";
      readonly reason: "missing-unit" | "unknown-unit" | "invalid-unit";
    };

export interface KnowledgeModelScope {
  readonly id: string;
  readonly topicId: string;
  readonly title: string;
  readonly subject: string | null;
  readonly category: string | null;
  readonly assumptions: readonly KnowledgeAssumption[];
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

function normalizeText(value: string): string {
  return value.normalize("NFKC").trim().toLocaleLowerCase("en-US").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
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

function unitSemanticsFor(meta: VariableMetadata): UnitSemantics {
  const unit = stringValue(meta.unit);
  if (!unit) return Object.freeze({ status: "unknown", reason: "missing-unit" });
  const dimension = stringValue(meta.dimension);
  try {
    const bag = getUnitAtomBag(unit, dimension);
    if (bag.isUnknown) return Object.freeze({ status: "unknown", reason: "unknown-unit" });
    const dimensionVector = Object.freeze(
      Object.fromEntries(Object.entries(bag.dimMap).sort(([left], [right]) => compareText(left, right)))
    );
    return Object.freeze({
      status: "known",
      dimension: dimensionVector,
      unitKind: bag.kind,
      quantityKind: bag.quantityKind,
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
    unitSemantics: unitSemanticsFor(meta),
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
    const assumptions = normalizeAssumptions(modelId, topicId, topic.assumptions);
    models.push(Object.freeze({
      id: modelId,
      topicId,
      title: stringValue(topic.title) ?? topicId,
      subject: stringValue(topic.subject),
      category: stringValue(topic.category),
      assumptions,
      provenance: normalizeProvenance(modelId, topicId, "topic", undefined)
    }));

    for (const [key, meta] of Object.entries(varsDb)) {
      if (meta) quantities.push(normalizeQuantity(topicId, modelId, key, meta));
    }

    const relationSource: RelationInput[] = [];
    flattenRelationInputs(topic.solverRelations ?? topic.equations ?? [], relationSource);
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
    areQuantityKindsCompatible(left.quantityKind, right.quantityKind);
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
