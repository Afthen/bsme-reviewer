/**
 * Discovery-first, N-topic engineering problem orchestration.
 *
 * Source quantity occurrences remain namespaced. Cross-model relationships are
 * represented by explicit, provenance-bearing boundary equations; the adapter
 * never merges variables merely because their keys or labels match.
 */
import {
  isReservedMathToken,
  resolveCanonicalKey
} from "../cas/algebra.js";
import { areQuantityKindsCompatible, convertUnitValue, getUnitAtomBag, isDimEqual } from "../cas/units/definitions.js";
import type { VariableDatabase, VariableMetadata } from "../cas/algebra.js";
import { astToExprStr, parseMathAST } from "../cas/ast.js";
import type { MathAst } from "../cas/ast.js";
import type { EquationEntityLike } from "./equation.js";
import type { PhysicalConstraint } from "./physical_constraints.js";
import type { TopicDescriptorCore, TopicEquationEntry } from "../../types/topic.js";
import type { GeneratedProblem } from "./problem_types.js";
import type { MasteryLookup } from "./graph_solver.js";
import { generateProblem } from "./problem_gen.js";
import { renderProblemStatementComposition } from "./problem_statement.js";
import {
  composeEngineeringKnowledgeTheory,
  createEngineeringKnowledgeTheory,
  discoverEngineeringKnowledgeStructures
} from "./engineering_theory.js";
import type {
  BoundaryEqualityAssertion,
  EngineeringKnowledgeTheory,
  KnowledgeDiscoveryResult
} from "./engineering_theory.js";
import { projectEngineeringTheoryForSolver } from "./engineering_theory_solver.js";
import type { EngineeringSolverProjection } from "./engineering_theory_solver.js";
import type {
  StatementBlock,
  StatementComposition,
  StatementIR,
  StatementTopicConfig,
  StatementVariableDatabase
} from "./statement_types.js";

type SystemMode = "SI" | "US";
type SystemState = Record<string, unknown>;

type CrossSubjectTopicCore = Omit<
  TopicDescriptorCore<unknown, { readonly sys: SystemMode }, readonly TopicEquationEntry[], VariableDatabase>,
  "title" | "subject" | "createSystem"
> & Partial<Pick<
  TopicDescriptorCore<unknown, { readonly sys: SystemMode }, readonly TopicEquationEntry[], VariableDatabase>,
  "title" | "subject"
>> & {
  /** The composition adapter supplies a concrete system mode after runtime validation. */
  readonly createSystem: (options: { readonly sys: SystemMode }) => unknown;
};

export interface CrossSubjectTopic extends CrossSubjectTopicCore {
  readonly constantsDb?: VariableDatabase;
  readonly equations: readonly EquationEntityLike[];
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly constraints?: readonly unknown[];
  /** Opaque domain-owned instantiation capability; cross-subject composition never invokes it. */
  readonly instantiate?: (...args: never[]) => unknown;
  /** Opaque domain-owned range metadata; its shape is defined by the owning topic family. */
  readonly countRange?: unknown;
  /** Legacy adapter retained only so composition can reject it explicitly. */
  readonly createSpatialModel?: (system: SystemState) => unknown;
}

interface CrossSubjectTopicInput extends CrossSubjectTopicCore {
  readonly constantsDb?: VariableDatabase;
  readonly solverRelations?: readonly TopicEquationEntry[];
  readonly constraints?: readonly unknown[];
  /** Opaque domain-owned instantiation capability; cross-subject composition never invokes it. */
  readonly instantiate?: (...args: never[]) => unknown;
  /** Opaque domain-owned range metadata; its shape is defined by the owning topic family. */
  readonly countRange?: unknown;
  /** Legacy adapter retained only so composition can reject it explicitly. */
  readonly createSpatialModel?: (system: SystemState) => unknown;
}

export interface SharedVariableEvidence {
  readonly key: string;
  readonly dimension: string;
  readonly unit: string;
  readonly relationIdsByTopic: Readonly<Record<string, readonly string[]>>;
}

export interface CrossSubjectConnection {
  /** Connected component of the discovered topic-relation hypergraph. */
  readonly topicIds: readonly string[];
  readonly subjects: readonly string[];
  readonly sharedVariables: readonly SharedVariableEvidence[];
}

export interface CrossSubjectDerivationEvidence {
  readonly relationId: string;
  readonly sourceRelationIds: readonly string[];
  readonly sourceTopicIds: readonly string[];
  readonly boundaryRelationIds: readonly string[];
  readonly eliminatedQuantityIds: readonly string[];
  readonly assumptionIds: readonly string[];
  readonly constraintIds: readonly string[];
  readonly nonZeroGuards: readonly string[];
  readonly provenance: readonly unknown[];
}

export interface CrossSubjectProblem extends GeneratedProblem {
  readonly crossSubject: true;
  readonly sourceTopicIds: readonly string[];
  readonly sourceSubjects: readonly string[];
  readonly sourceTopicTitles: readonly string[];
  readonly connectionEvidence: readonly SharedVariableEvidence[];
  readonly compositionId: string;
  readonly boundaryAssumptionIds: readonly string[];
  readonly solverIsolationCount: number;
  readonly derivationEvidence: readonly CrossSubjectDerivationEvidence[];
}

export class CrossSubjectGenerationError extends Error {
  readonly code = "CROSS_SUBJECT_GENERATION_UNAVAILABLE";
  readonly reasons: readonly string[];

  constructor(reasons: readonly string[]) {
    super("No physically compatible cross-subject problem could be generated: " + reasons.join("; "));
    this.name = "CrossSubjectGenerationError";
    this.reasons = Object.freeze([...reasons]);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTopicEquationEntry(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(isTopicEquationEntry);
  return isRecord(value) && typeof value.id === "string" && value.id.trim().length > 0;
}

export function isCrossSubjectTopic(value: unknown): value is CrossSubjectTopicInput {
  if (!isRecord(value) ||
      typeof value.id !== "string" || !value.id.trim() ||
      typeof value.createSystem !== "function" ||
      !isRecord(value.varsDb) ||
      !Array.isArray(value.equations) ||
      !value.equations.every(isTopicEquationEntry)) return false;
  if (value.title !== undefined && typeof value.title !== "string") return false;
  if (value.subject !== undefined && typeof value.subject !== "string") return false;
  if (value.solverRelations !== undefined &&
      (!Array.isArray(value.solverRelations) || !value.solverRelations.every(isTopicEquationEntry))) return false;
  if (value.instantiate !== undefined && typeof value.instantiate !== "function") return false;
  if (value.createSpatialModel !== undefined && typeof value.createSpatialModel !== "function") return false;
  if (value.constraints !== undefined && !Array.isArray(value.constraints)) return false;
  if (value.constantsDb !== undefined && !isRecord(value.constantsDb)) return false;
  return true;
}

export function normalizeCrossSubjectTopic(value: unknown): CrossSubjectTopic | null {
  if (!isCrossSubjectTopic(value)) return null;
  const equations = flattenEquations(value.equations);
  if (equations.length === 0) return null;
  const solverRelations = value.solverRelations
    ? flattenEquations(value.solverRelations)
    : undefined;
  const { solverRelations: _rawSolverRelations, ...topicFields } = value;
  return Object.freeze({
    ...topicFields,
    equations: Object.freeze(equations),
    ...(solverRelations ? { solverRelations: Object.freeze(solverRelations) } : {})
  });
}

export function flattenEquations(equations: readonly unknown[]): EquationEntityLike[] {
  const result: EquationEntityLike[] = [];
  const visit = (items: readonly unknown[]): void => {
    for (const item of items) {
      if (Array.isArray(item)) visit(item);
      else if (item && typeof item === "object" &&
          typeof (item as EquationEntityLike).id === "string") {
        result.push(item as EquationEntityLike);
      }
    }
  };
  visit(equations);
  return result;
}

function normalizedDimension(meta: VariableMetadata | undefined): string {
  return typeof meta?.dimension === "string" ? meta.dimension.trim().toLowerCase() : "";
}

function compatibleVariableMetadata(
  left: VariableMetadata | undefined,
  right: VariableMetadata | undefined
): { compatible: boolean; dimension: string; unit: string } {
  const dimensionLabel = normalizedDimension(left);
  const unit = typeof left?.unit === "string" ? left.unit : "";
  const otherUnit = typeof right?.unit === "string" ? right.unit : "";
  const leftKind = typeof left?.engineeringQuantityKind === "string" ? left.engineeringQuantityKind : "";
  const rightKind = typeof right?.engineeringQuantityKind === "string" ? right.engineeringQuantityKind : "";
  if (!unit || !otherUnit || (leftKind && rightKind && leftKind !== rightKind)) {
    return { compatible: false, dimension: dimensionLabel, unit };
  }
  const leftBag = getUnitAtomBag(unit, left?.dimension ?? null);
  const rightBag = getUnitAtomBag(otherUnit, right?.dimension ?? null);
  if (leftBag.isUnknown || rightBag.isUnknown || leftBag.kind !== rightBag.kind ||
      !isDimEqual(leftBag.dimMap, rightBag.dimMap) ||
      !areQuantityKindsCompatible(leftBag.quantityKind, rightBag.quantityKind)) {
    return { compatible: false, dimension: dimensionLabel, unit };
  }
  try {
    const converted = convertUnitValue(1, otherUnit, unit, left?.dimension ?? null);
    const dimension = dimensionLabel ||
      Object.entries(leftBag.dimMap).sort(([a], [b]) => a.localeCompare(b)).map(([key, power]) => `${key}^${power}`).join("|") ||
      "dimensionless";
    return { compatible: Number.isFinite(converted), dimension, unit };
  } catch {
    return { compatible: false, dimension: dimensionLabel, unit };
  }
}

function relationIdsFor(topic: CrossSubjectTopic, variable: string): string[] {
  return flattenEquations(topic.solverRelations ?? topic.equations)
    .filter(equation => equation.solverCapable !== false &&
      Array.isArray(equation.nodes) && equation.nodes.includes(variable))
    .map(equation => equation.id)
    .sort();
}

/**
 * Discover connected N-topic components from loaded schemas and solver
 * participation. Pairwise comparisons are only edge construction; returned
 * candidates are arbitrary-size connected components, never a topic-pair plan.
 */
export function discoverCrossSubjectConnections(
  topics: readonly CrossSubjectTopic[] = []
): CrossSubjectConnection[] {
  const uniqueTopics = new Map<string, CrossSubjectTopic>();
  for (const topic of topics) {
    if (topic && typeof topic.id === "string" && topic.id.trim() &&
        topic.varsDb && typeof topic.createSystem === "function") {
      uniqueTopics.set(topic.id, topic);
    }
  }
  const ordered = [...uniqueTopics.values()].sort((left, right) => left.id.localeCompare(right.id));
  const adjacency = new Map<string, Set<string>>();
  for (const topic of ordered) adjacency.set(topic.id, new Set<string>());

  for (let leftIndex = 0; leftIndex < ordered.length; leftIndex += 1) {
    const left = ordered[leftIndex];
    if (!left) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < ordered.length; rightIndex += 1) {
      const right = ordered[rightIndex];
      if (!right) continue;
      const leftSubject = (left.subject || "General Engineering").trim();
      const rightSubject = (right.subject || "General Engineering").trim();
      if (!leftSubject || !rightSubject || leftSubject === rightSubject) continue;

      const shared = Object.keys(left.varsDb).filter(key =>
        Object.prototype.hasOwnProperty.call(right.varsDb, key)
      ).some(key => {
        const metadata = compatibleVariableMetadata(left.varsDb[key], right.varsDb[key]);
        return metadata.compatible &&
          relationIdsFor(left, key).length > 0 &&
          relationIdsFor(right, key).length > 0;
      });
      if (!shared) continue;
      adjacency.get(left.id)?.add(right.id);
      adjacency.get(right.id)?.add(left.id);
    }
  }

  const visited = new Set<string>();
  const connections: CrossSubjectConnection[] = [];
  for (const topic of ordered) {
    if (visited.has(topic.id)) continue;
    const componentIds: string[] = [];
    const pending = [topic.id];
    while (pending.length > 0) {
      const current = pending.pop();
      if (!current || visited.has(current)) continue;
      visited.add(current);
      componentIds.push(current);
      for (const neighbor of adjacency.get(current) ?? []) {
        if (!visited.has(neighbor)) pending.push(neighbor);
      }
    }
    const component = componentIds.sort().map(id => uniqueTopics.get(id)).filter(
      (item): item is CrossSubjectTopic => item !== undefined
    );
    const subjectLabels = [...new Set(component.map(item =>
      (item.subject || "General Engineering").trim()
    ))];
    if (component.length < 2 || subjectLabels.length < 2) continue;

    const keys = new Set(component.flatMap(item => Object.keys(item.varsDb)));
    const sharedVariables: SharedVariableEvidence[] = [];
    for (const key of [...keys].sort()) {
      const participants = component.filter(item => Object.prototype.hasOwnProperty.call(item.varsDb, key));
      if (participants.length < 2) continue;
      const relationIdsByTopic: Record<string, readonly string[]> = {};
      for (const participant of participants) {
        const ids = relationIdsFor(participant, key);
        if (ids.length > 0) relationIdsByTopic[participant.id] = Object.freeze(ids);
      }
      if (Object.keys(relationIdsByTopic).length < 2) continue;
      const first = participants.find(item => relationIdsByTopic[item.id]?.length);
      const metadata = first ? first.varsDb[key] : undefined;
      const dimension = normalizedDimension(metadata);
      const unit = typeof metadata?.unit === "string" ? metadata.unit : "";
      if (!dimension || !unit) continue;
      const allCompatible = participants.every(item =>
        compatibleVariableMetadata(metadata, item.varsDb[key]).compatible
      );
      if (!allCompatible) continue;
      sharedVariables.push(Object.freeze({
        key,
        dimension,
        unit,
        relationIdsByTopic: Object.freeze(relationIdsByTopic)
      }));
    }
    if (sharedVariables.length === 0) continue;
    connections.push(Object.freeze({
      topicIds: Object.freeze(component.map(item => item.id)),
      subjects: Object.freeze(component.map(item => (item.subject || "General Engineering").trim())),
      sharedVariables: Object.freeze(sharedVariables)
    }));
  }
  return connections.sort((left, right) =>
    left.topicIds.join("\u0000").localeCompare(right.topicIds.join("\u0000"))
  );
}

function namespaceKey(topicIndex: number, localKey: string): string {
  const encoded = Array.from(localKey).map(character =>
    (character.codePointAt(0) ?? 0).toString(36)
  ).join("_");
  return "topic_" + topicIndex.toString(36) + "_" + encoded;
}

type KeyMaps = ReadonlyMap<string, ReadonlyMap<string, string>>;

interface NamespacePlan {
  readonly keyMaps: KeyMaps;
  readonly varsDb: Record<string, VariableMetadata>;
  readonly constantsDb: Record<string, VariableMetadata>;
}

function buildNamespacePlan(topics: readonly CrossSubjectTopic[]): NamespacePlan {
  const keyMaps = new Map<string, ReadonlyMap<string, string>>();
  const varsDb: Record<string, VariableMetadata> = {};
  const constantsDb: Record<string, VariableMetadata> = {};
  topics.forEach((topic, index) => {
    const map = new Map<string, string>();
    for (const [key, metadata] of Object.entries(topic.varsDb)) {
      if (!metadata) continue;
      const namespaced = namespaceKey(index, key);
      map.set(key, namespaced);
      varsDb[namespaced] = Object.freeze({ ...metadata });
    }
    for (const [key, metadata] of Object.entries(topic.constantsDb ?? {})) {
      if (!metadata) continue;
      const namespaced = map.get(key) ?? namespaceKey(index, key);
      map.set(key, namespaced);
      constantsDb[namespaced] = Object.freeze({ ...metadata, isConstant: true });
    }
    keyMaps.set(topic.id, map);
  });
  return Object.freeze({ keyMaps, varsDb, constantsDb });
}

function rewriteAst(
  node: MathAst,
  topic: CrossSubjectTopic,
  keyMap: ReadonlyMap<string, string>
): MathAst {
  switch (node.type) {
    case "num":
      return node;
    case "id": {
      const canonical = resolveCanonicalKey(node.name, { ...topic.varsDb, ...(topic.constantsDb ?? {}) });
      const namespaced = keyMap.get(canonical);
      if (namespaced) return { type: "id", name: namespaced };
      if (isReservedMathToken(node.name)) return node;
      throw new TypeError("Cross-subject equation contains an identifier outside its declared schema: " + node.name);
    }
    case "group":
      return { type: "group", expr: node.expr ? rewriteAst(node.expr, topic, keyMap) : null };
    case "call":
      if (!isReservedMathToken(node.fn)) {
        throw new TypeError("Cross-subject equation uses an unsupported function: " + node.fn);
      }
      return { type: "call", fn: node.fn, arg: node.arg ? rewriteAst(node.arg, topic, keyMap) : null };
    case "binary":
      return {
        type: "binary",
        op: node.op,
        left: node.left ? rewriteAst(node.left, topic, keyMap) : null,
        right: node.right ? rewriteAst(node.right, topic, keyMap) : null
      };
  }
}

function namespaceRecordKeys<T>(
  value: Readonly<Record<string, T>> | undefined,
  keyMap: ReadonlyMap<string, string>
): Readonly<Record<string, T>> | undefined {
  if (!value) return undefined;
  const result: Record<string, T> = {};
  for (const [key, child] of Object.entries(value)) {
    const namespaced = keyMap.get(key);
    if (!namespaced) throw new TypeError("Cross-subject relation metadata references an undeclared variable: " + key);
    result[namespaced] = child;
  }
  return Object.freeze(result);
}

function isPhysicalConstraint(value: unknown): value is PhysicalConstraint {
  if (!isRecord(value)) return false;
  if (Array.isArray(value.terms)) {
    return value.terms.length > 0 &&
      value.terms.every(term => isRecord(term) && typeof term.variable === "string" && Number.isFinite(term.coefficient)) &&
      typeof value.relation === "string" && Number.isFinite(value.rhs);
  }
  if (typeof value.variable === "string") {
    return isRecord(value.domain) ||
      ["min", "max", "minInclusive", "maxInclusive", "minExclusive", "maxExclusive"]
        .some(key => typeof value[key] === "number");
  }
  return typeof value.left === "string" &&
    ["=", "<", "<=", ">", ">="].includes(String(value.operator)) &&
    (typeof value.right === "number" || typeof value.rightVariable === "string") &&
    (value.rightFactor === undefined || typeof value.rightFactor === "number");
}

function namespaceConstraint(
  constraint: unknown,
  keyMap: ReadonlyMap<string, string>
): PhysicalConstraint {
  if (!isPhysicalConstraint(constraint)) {
    throw new TypeError("unsupported or malformed physical constraint at the cross-subject boundary");
  }
  if ("terms" in constraint) {
    return Object.freeze({
      ...constraint,
      terms: Object.freeze(constraint.terms.map(term => {
        const variable = keyMap.get(term.variable);
        if (!variable) throw new TypeError("Constraint references an undeclared variable: " + term.variable);
        return Object.freeze({ ...term, variable });
      }))
    });
  }
  if ("variable" in constraint) {
    const variable = keyMap.get(constraint.variable);
    if (!variable) throw new TypeError("Constraint references an undeclared variable: " + constraint.variable);
    return Object.freeze({ ...constraint, variable });
  }
  const left = keyMap.get(constraint.left);
  if (!left) throw new TypeError("Constraint references an undeclared variable: " + constraint.left);
  const rightVariable = constraint.rightVariable
    ? keyMap.get(constraint.rightVariable)
    : undefined;
  if (constraint.rightVariable && !rightVariable) {
    throw new TypeError("Constraint references an undeclared variable: " + constraint.rightVariable);
  }
  return Object.freeze({
    ...constraint,
    left,
    ...(rightVariable ? { rightVariable } : {})
  });
}

function splitFormulaSides(formula: string): readonly string[] {
  const sides: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < formula.length; index += 1) {
    const character = formula[index];
    if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "=" && depth === 0 &&
        formula[index - 1] !== "<" && formula[index - 1] !== ">" &&
        formula[index - 1] !== "!" && formula[index + 1] !== "=") {
      sides.push(formula.slice(start, index).trim());
      start = index + 1;
    }
    if (depth < 0) return Object.freeze([]);
  }
  if (depth !== 0) return Object.freeze([]);
  sides.push(formula.slice(start).trim());
  return Object.freeze(sides.every(Boolean) ? sides : []);
}

function namespaceEquation(
  topic: CrossSubjectTopic,
  equation: EquationEntityLike,
  keyMap: ReadonlyMap<string, string>
): EquationEntityLike {
  const mapFormula = (formula: string): string => {
    const sides = splitFormulaSides(formula);
    if (sides.length === 0) throw new TypeError("Cross-subject equation has an unsupported formula: " + equation.id);
    return sides.map(side => {
      const ast = parseMathAST(side);
      if (!ast) throw new TypeError("Cross-subject equation has an unsupported expression: " + equation.id);
      return astToExprStr(rewriteAst(ast, topic, keyMap));
    }).join(" = ");
  };
  const mapNodes = (nodes: readonly string[] | undefined): readonly string[] | undefined => {
    if (!nodes) return undefined;
    return Object.freeze(nodes.map(node => {
      const canonical = resolveCanonicalKey(node, { ...topic.varsDb, ...(topic.constantsDb ?? {}) });
      const namespaced = keyMap.get(canonical);
      if (!namespaced) throw new TypeError("Equation node is outside its declared schema: " + node);
      return namespaced;
    }));
  };
  const variants = equation.variants
    ? Object.freeze(Object.fromEntries(Object.entries(equation.variants).map(([name, variant]) => [
        name,
        Object.freeze({
          ...variant,
          ...(variant.baseFormula ? { baseFormula: mapFormula(variant.baseFormula) } : {}),
          ...(variant.formula ? { formula: mapFormula(variant.formula) } : {}),
          ...(variant.nodes ? { nodes: mapNodes(variant.nodes)! } : {}),
          ...(variant.requiredUnits ? { requiredUnits: namespaceRecordKeys(variant.requiredUnits, keyMap)! } : {}),
          ...(variant.unitContract?.units ? {
            unitContract: {
              ...variant.unitContract,
              units: namespaceRecordKeys(variant.unitContract.units, keyMap)!
            }
          } : {})
        })
      ])))
    : undefined;
  const equationConstraints = Array.isArray(equation.constraints) ? equation.constraints : undefined;
  const constraints = equationConstraints?.map((item: unknown) => {
    if (!item || typeof item !== "object") return item;
    return namespaceConstraint(item as PhysicalConstraint, keyMap);
  });
  return Object.freeze({
    ...equation,
    id: topic.id + "::" + equation.id,
    ...(equation.baseFormula ? { baseFormula: mapFormula(equation.baseFormula) } : {}),
    ...(typeof equation.formula === "string" && equation.formula ? { formula: mapFormula(equation.formula) } : {}),
    ...(equation.nodes ? { nodes: mapNodes(equation.nodes)! } : {}),
    ...(equation.requiredUnits ? { requiredUnits: namespaceRecordKeys(equation.requiredUnits, keyMap)! } : {}),
    ...(equation.unitContract?.units ? {
      unitContract: {
        ...equation.unitContract,
        units: namespaceRecordKeys(equation.unitContract.units, keyMap)!
      }
    } : {}),
    ...(variants ? { variants } : {}),
    ...(constraints ? { constraints: Object.freeze(constraints) } : {})
  });
}

function buildComposedTheory(
  topics: readonly CrossSubjectTopic[],
  connection: CrossSubjectConnection
): {
  readonly theory: EngineeringKnowledgeTheory;
  readonly compositionId: string;
  readonly boundaryRelationIds: readonly string[];
  readonly solverProjection: EngineeringSolverProjection;
} {
  const theory = createEngineeringKnowledgeTheory(topics);
  const modelByTopic = new Map(theory.models.map(model => [model.topicId, model]));
  const assertions: BoundaryEqualityAssertion[] = [];
  for (const shared of connection.sharedVariables) {
    const participants = connection.topicIds.filter(topicId =>
      (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0
    );
    const anchorTopicId = participants[0];
    const anchorModel = anchorTopicId ? modelByTopic.get(anchorTopicId) : undefined;
    const anchorQuantity = anchorModel
      ? theory.quantities.find(quantity => quantity.modelId === anchorModel.id && quantity.localKey === shared.key)
      : undefined;
    if (!anchorTopicId || !anchorQuantity) continue;
    for (const topicId of participants.slice(1)) {
      const model = modelByTopic.get(topicId);
      const quantity = model
        ? theory.quantities.find(item => item.modelId === model.id && item.localKey === shared.key)
        : undefined;
      if (!quantity) continue;
      const assertionId = "boundary:" + shared.key + ":" + anchorTopicId + ":" + topicId;
      const statement = "The generated problem explicitly imposes one common boundary value for " +
        shared.key + " across " + anchorTopicId + " and " + topicId + ".";
      assertions.push(Object.freeze({
        id: assertionId,
        name: "Shared problem boundary: " + shared.key,
        leftQuantityId: anchorQuantity.id,
        rightQuantityId: quantity.id,
        evidence: Object.freeze({
          kind: "problem-assumption",
          assumptionId: assertionId,
          statement,
          sourceEntityId: "generated-cross-subject-problem:" + connection.topicIds.join("+"),
          sourceField: "shared-boundary:" + shared.key
        })
      }));
    }
  }
  if (assertions.length === 0) {
    throw new TypeError("The connected topic component has no explicit, relation-backed boundary assertion.");
  }
  const composition = composeEngineeringKnowledgeTheory(theory, {
    id: "cross-subject:" + connection.topicIds.join("+"),
    title: topics.map(topic => topic.title || topic.id).join(" + "),
    assertions
  });
  const composed = composition.compositions[composition.compositions.length - 1];
  if (!composed) throw new TypeError("The engineering theory composition was not recorded.");
  const solverProjection = projectEngineeringTheoryForSolver(composition, composed.id);
  const boundaryRelationIds = composed.boundaryRelationIds;
  if (!boundaryRelationIds.every(id =>
    solverProjection.isolations.some(isolation => isolation.sourceRelationIds.includes(id))
  )) {
    throw new TypeError("The CAS could not admit every explicit boundary equation.");
  }
  return Object.freeze({
    theory: composition,
    compositionId: composed.id,
    boundaryRelationIds,
    solverProjection
  });
}

function sourceSystemValue(state: SystemState, key: string): number | null {
  const value = state[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function sourceUnit(state: SystemState, topic: CrossSubjectTopic, key: string): string | null {
  const units = state._u && typeof state._u === "object"
    ? state._u as Record<string, unknown>
    : {};
  const value = units[key] ?? topic.varsDb[key]?.unit;
  return typeof value === "string" && value.trim() ? value : null;
}

function hasSetValue(value: unknown, key: string): boolean {
  return value instanceof Set && value.has(key);
}

function composeSystemStates(
  topics: readonly CrossSubjectTopic[],
  options: { readonly sys: SystemMode },
  connection: CrossSubjectConnection,
  keyMaps: KeyMaps,
  derivedEquations: readonly EquationEntityLike[]
): SystemState {
  const states = topics.map(topic => {
    const state = topic.createSystem(options);
    if (!isRecord(state)) {
      throw new TypeError("A cross-subject topic returned an invalid system state: " + topic.id);
    }
    return { ...state };
  });
  const topicById = new Map(topics.map(topic => [topic.id, topic]));
  const stateById = new Map(topics.map((topic, index) => [topic.id, states[index] as SystemState]));
  const sampledById = new Map(topics.map((topic, index) => [
    topic.id,
    states[index]?._sampledParameters
  ]));

  for (const shared of connection.sharedVariables) {
    const participants = connection.topicIds.filter(topicId =>
      (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0
    );
    const sampledAnchorId = participants.find(topicId =>
      hasSetValue(sampledById.get(topicId), shared.key)
    );
    const anchorId = sampledAnchorId ?? participants[0];
    const anchorTopic = anchorId ? topicById.get(anchorId) : undefined;
    const anchorState = anchorId ? stateById.get(anchorId) : undefined;
    if (!anchorId || !anchorTopic || !anchorState) continue;
    const anchorValue = sourceSystemValue(anchorState, shared.key);
    const anchorUnit = sourceUnit(anchorState, anchorTopic, shared.key);
    if (anchorValue === null || !anchorUnit) {
      throw new TypeError("The generated boundary has no finite anchor value and explicit unit: " + shared.key);
    }
    for (const participantId of participants.slice(1)) {
      const participant = topicById.get(participantId);
      const state = stateById.get(participantId);
      if (!participant || !state) continue;
      const unit = sourceUnit(state, participant, shared.key);
      if (!unit) throw new TypeError("The generated boundary has no target unit: " + participantId + "." + shared.key);
      state[shared.key] = unit === anchorUnit
        ? anchorValue
        : convertUnitValue(anchorValue, anchorUnit, unit, participant.varsDb[shared.key]?.dimension ?? null);
    }
  }

  const merged: SystemState = {};
  const units: Record<string, string> = {};
  const names: Record<string, string> = {};
  const displayNames: Record<string, string> = {};
  const displaySymbols: Record<string, string> = {};
  const sampled = new Set<string>();
  const scientific = new Set<string>();
  topics.forEach((topic, index) => {
    const state = states[index];
    const keyMap = keyMaps.get(topic.id);
    if (!state || !keyMap) return;
    const stateUnits = state._u && typeof state._u === "object" ? state._u as Record<string, unknown> : {};
    const stateNames = state._names && typeof state._names === "object" ? state._names as Record<string, unknown> : {};
    const stateDisplayNames = state._displayNames && typeof state._displayNames === "object" ? state._displayNames as Record<string, unknown> : {};
    const stateDisplaySymbols = state._displaySymbols && typeof state._displaySymbols === "object" ? state._displaySymbols as Record<string, unknown> : {};
    for (const [key, metadata] of Object.entries(topic.varsDb)) {
      const namespaced = keyMap.get(key);
      if (!namespaced) continue;
      if (Object.prototype.hasOwnProperty.call(state, key)) merged[namespaced] = state[key];
      const unit = stateUnits[key] ?? metadata?.unit;
      if (typeof unit === "string") units[namespaced] = unit;
      const name = stateNames[key] ?? metadata?.name;
      const displayName = stateDisplayNames[key] ?? metadata?.name;
      const displaySymbol = stateDisplaySymbols[key] ?? metadata?.symbol;
      if (typeof name === "string") names[namespaced] = name;
      if (typeof displayName === "string") displayNames[namespaced] = displayName;
      if (typeof displaySymbol === "string") displaySymbols[namespaced] = displaySymbol;
      if (hasSetValue(state._sampledParameters, key)) sampled.add(namespaced);
      if (hasSetValue(state._sciVars, key)) scientific.add(namespaced);
    }
    for (const [key, metadata] of Object.entries(topic.constantsDb ?? {})) {
      const namespaced = keyMap.get(key);
      if (!namespaced) continue;
      if (Object.prototype.hasOwnProperty.call(state, key)) merged[namespaced] = state[key];
      if (typeof metadata?.unit === "string") units[namespaced] = metadata.unit;
      if (typeof metadata?.name === "string") names[namespaced] = metadata.name;
      if (typeof metadata?.symbol === "string") displaySymbols[namespaced] = metadata.symbol;
    }
  });

  for (const shared of connection.sharedVariables) {
    const participants = connection.topicIds.filter(topicId =>
      (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0
    );
    const sampledAnchorId = participants.find(topicId =>
      hasSetValue(sampledById.get(topicId), shared.key)
    );
    const anchorId = sampledAnchorId ?? participants[0];
    const anchorMap = anchorId ? keyMaps.get(anchorId) : undefined;
    const anchorKey = anchorMap?.get(shared.key);
    const sampledBoundary = participants.some(topicId =>
      hasSetValue(sampledById.get(topicId), shared.key)
    );
    for (const topicId of participants) {
      const key = keyMaps.get(topicId)?.get(shared.key);
      if (key) sampled.delete(key);
    }
    if (sampledBoundary && anchorKey) sampled.add(anchorKey);
  }

  merged._u = units;
  merged._names = names;
  merged._displayNames = displayNames;
  merged._displaySymbols = displaySymbols;
  merged._sampledParameters = sampled;
  merged._sciVars = scientific;
  merged.sys = options.sys;
  const disabledDerivedRelations = new Set<string>();
  for (const equation of derivedEquations) {
    const proof = equation.solverProof && typeof equation.solverProof === "object"
      ? equation.solverProof as Record<string, unknown>
      : {};
    const guardKeys = Array.isArray(proof.nonZeroGuardKeys)
      ? proof.nonZeroGuardKeys.filter((key): key is string => typeof key === "string")
      : [];
    if (guardKeys.some(key => {
      const value = merged[key];
      return typeof value !== "number" || !Number.isFinite(value) || value === 0;
    })) disabledDerivedRelations.add(equation.id);
  }
  if (disabledDerivedRelations.size > 0) {
    merged._disabledSolverRelationIds = disabledDerivedRelations;
  }
  return merged;
}


function collectAstIdentifiers(node: MathAst, identifiers: Set<string>): void {
  switch (node.type) {
    case "num":
      return;
    case "id":
      identifiers.add(node.name);
      return;
    case "group":
      if (node.expr) collectAstIdentifiers(node.expr, identifiers);
      return;
    case "call":
      if (node.arg) collectAstIdentifiers(node.arg, identifiers);
      return;
    case "binary":
      if (node.left) collectAstIdentifiers(node.left, identifiers);
      if (node.right) collectAstIdentifiers(node.right, identifiers);
      return;
  }
}

function rewriteProjectionAst(
  node: MathAst,
  symbolToQuantityId: ReadonlyMap<string, string>,
  theory: EngineeringKnowledgeTheory,
  keyMaps: KeyMaps
): MathAst {
  switch (node.type) {
    case "num":
      return node;
    case "id": {
      const quantityId = symbolToQuantityId.get(node.name);
      if (!quantityId) return node;
      const quantity = theory.quantities.find(item => item.id === quantityId);
      const model = quantity ? theory.models.find(item => item.id === quantity.modelId) : undefined;
      const key = quantity && model ? keyMaps.get(model.topicId)?.get(quantity.localKey) : undefined;
      if (!key) throw new TypeError("A CAS-derived expression references a quantity outside its composed topic graph.");
      return { type: "id", name: key };
    }
    case "group":
      return { type: "group", expr: node.expr ? rewriteProjectionAst(node.expr, symbolToQuantityId, theory, keyMaps) : null };
    case "call":
      return { type: "call", fn: node.fn, arg: node.arg ? rewriteProjectionAst(node.arg, symbolToQuantityId, theory, keyMaps) : null };
    case "binary":
      return {
        type: "binary",
        op: node.op,
        left: node.left ? rewriteProjectionAst(node.left, symbolToQuantityId, theory, keyMaps) : null,
        right: node.right ? rewriteProjectionAst(node.right, symbolToQuantityId, theory, keyMaps) : null
      };
  }
}

function boundaryRelationIdsForShared(
  shared: SharedVariableEvidence,
  connection: CrossSubjectConnection
): readonly string[] {
  const participants = connection.topicIds.filter(topicId =>
    (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0
  );
  const anchorId = participants[0];
  if (!anchorId) return Object.freeze([]);
  const compositionKey = "cross-subject:" + connection.topicIds.join("+");
  return Object.freeze(participants.slice(1).map(topicId => {
    const assertionId = "boundary:" + shared.key + ":" + anchorId + ":" + topicId;
    return JSON.stringify(["relation", compositionKey, assertionId]);
  }));
}

function buildDerivedSolverEquations(
  composedTheory: ReturnType<typeof buildComposedTheory>,
  keyMaps: KeyMaps
): readonly EquationEntityLike[] {
  const theory = composedTheory.theory;
  const symbolToQuantityId = new Map(
    Object.entries(composedTheory.solverProjection.quantitySymbols).map(([quantityId, symbol]) => [symbol, quantityId])
  );
  const derived: EquationEntityLike[] = [];
  for (const isolation of composedTheory.solverProjection.isolations) {
    if (isolation.derivationKind !== "cross-model-elimination") continue;
    const target = theory.quantities.find(quantity => quantity.id === isolation.targetQuantityId);
    const targetModel = target ? theory.models.find(model => model.id === target.modelId) : undefined;
    const targetKey = target && targetModel ? keyMaps.get(targetModel.topicId)?.get(target.localKey) : undefined;
    if (!target || !targetModel || !targetKey) continue;
    const expressionAst = rewriteProjectionAst(
      isolation.expressionAst,
      symbolToQuantityId,
      theory,
      keyMaps
    );
    const identifiers = new Set<string>();
    collectAstIdentifiers(isolation.expressionAst, identifiers);
    const nodes = new Set<string>([targetKey]);
    for (const identifier of identifiers) {
      const quantityId = symbolToQuantityId.get(identifier);
      const quantity = quantityId ? theory.quantities.find(item => item.id === quantityId) : undefined;
      const model = quantity ? theory.models.find(item => item.id === quantity.modelId) : undefined;
      const key = quantity && model ? keyMaps.get(model.topicId)?.get(quantity.localKey) : undefined;
      if (key) nodes.add(key);
    }
    const sourceTopicIds = isolation.sourceModelIds.map(modelId =>
      theory.models.find(model => model.id === modelId)?.topicId
    ).filter((topicId): topicId is string => typeof topicId === "string");
    const nonZeroGuardKeys = isolation.nonZeroGuards.map(guard => {
      const symbol = guard.split(" ")[0];
      const quantityId = symbol ? symbolToQuantityId.get(symbol) : undefined;
      const quantity = quantityId ? theory.quantities.find(item => item.id === quantityId) : undefined;
      const model = quantity ? theory.models.find(item => item.id === quantity.modelId) : undefined;
      return quantity && model ? keyMaps.get(model.topicId)?.get(quantity.localKey) : undefined;
    }).filter((key): key is string => typeof key === "string");
    const proof = Object.freeze({
      derivationKind: isolation.derivationKind,
      sourceRelationIds: isolation.sourceRelationIds,
      sourceModelIds: isolation.sourceModelIds,
      boundaryRelationIds: isolation.boundaryRelationIds,
      eliminatedQuantityIds: isolation.eliminatedQuantityIds,
      assumptionIds: isolation.assumptions,
      constraintIds: isolation.constraintIds,
      nonZeroGuards: isolation.nonZeroGuards,
      nonZeroGuardKeys: Object.freeze(nonZeroGuardKeys),
      provenance: isolation.provenance
    });
    derived.push(Object.freeze({
      id: "derived::" + isolation.id,
      name: "CAS-derived " + (target.name || target.localKey),
      baseFormula: targetKey + " = " + astToExprStr(expressionAst),
      nodes: Object.freeze([...nodes]),
      solverCapable: true,
      kind: "cross-model-elimination",
      sourceTopicIds: Object.freeze(sourceTopicIds),
      sourceRelationIds: isolation.sourceRelationIds,
      boundaryRelationIds: isolation.boundaryRelationIds,
      eliminatedQuantityIds: isolation.eliminatedQuantityIds,
      assumptionIds: isolation.assumptions,
      constraintIds: isolation.constraintIds,
      nonZeroGuards: isolation.nonZeroGuards,
      solverProof: proof
    }));
  }
  return Object.freeze(derived);
}

function buildCrossSubjectAdapter(
  topics: readonly CrossSubjectTopic[],
  connection: CrossSubjectConnection,
  composedTheory: ReturnType<typeof buildComposedTheory>
): Parameters<typeof generateProblem>[0] {
  if (topics.some(topic => topic.instantiate !== undefined || topic.countRange !== undefined)) {
    throw new TypeError("Cross-subject generation requires fixed-schema topic models; instanced topic families are rejected.");
  }
  if (topics.some(topic => topic.createSpatialModel !== undefined)) {
    throw new TypeError("Cross-subject generation rejects legacy spatial-model adapters.");
  }
  const namespace = buildNamespacePlan(topics);
  const equations: EquationEntityLike[] = [];
  const solverRelations: EquationEntityLike[] = [];
  const constraints: PhysicalConstraint[] = [];
  for (const topic of topics) {
    const keyMap = namespace.keyMaps.get(topic.id);
    if (!keyMap) throw new TypeError("Missing namespace plan for topic: " + topic.id);
    equations.push(...flattenEquations(topic.equations).map(equation =>
      namespaceEquation(topic, equation, keyMap)
    ));
    solverRelations.push(...flattenEquations(topic.solverRelations ?? topic.equations).map(equation =>
      namespaceEquation(topic, equation, keyMap)
    ));
    constraints.push(...(topic.constraints ?? []).map(constraint =>
      namespaceConstraint(constraint, keyMap)
    ));
  }

  const boundaryEquations: EquationEntityLike[] = [];
  for (const shared of connection.sharedVariables) {
    const participants = connection.topicIds.filter(topicId =>
      (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0
    );
    const anchorId = participants[0];
    const anchorKey = anchorId ? namespace.keyMaps.get(anchorId)?.get(shared.key) : undefined;
    if (!anchorId || !anchorKey) continue;
    for (const topicId of participants.slice(1)) {
      const key = namespace.keyMaps.get(topicId)?.get(shared.key);
      if (!key) continue;
      const assertionId = "boundary:" + shared.key + ":" + anchorId + ":" + topicId;
      const compositionKey = "cross-subject:" + connection.topicIds.join("+");
      const boundaryRelationId = JSON.stringify(["relation", compositionKey, assertionId]);
      boundaryEquations.push(Object.freeze({
        id: boundaryRelationId,
        name: "Explicit shared boundary: " + shared.key,
        baseFormula: anchorKey + " = " + key,
        nodes: Object.freeze([anchorKey, key]),
        solverCapable: true,
        kind: "boundary-equality",
        classification: "explicit-problem-assumption",
        provenance: "Generated problem assumption recorded in the composed engineering theory."
      }));
    }
  }
  const derivedEquations = buildDerivedSolverEquations(composedTheory, namespace.keyMaps);
  equations.push(...boundaryEquations, ...derivedEquations);
  solverRelations.push(...boundaryEquations, ...derivedEquations);
  const derivedById = new Map(derivedEquations.map(equation => [equation.id, equation]));

  const sourceTopicIds = topics.map(topic => topic.id);
  const statementComposer: NonNullable<StatementTopicConfig["statementComposer"]> = (...args: unknown[]): StatementBlock[] => {
    const ir = args[6] as StatementIR;
    const composition = args[7] as { readonly selected: StatementComposition };
    const selectedFacts = ir.facts.filter(fact => fact.kind === "selectedRelation");
    const selectedRelationIds = selectedFacts.map(fact => fact.payload.relationId);
    const selectedDerived = selectedRelationIds.map(id => derivedById.get(id)).filter(
      (equation): equation is EquationEntityLike => equation !== undefined
    );
    const usedTopicIds = new Set<string>();
    for (const topic of topics) {
      if (selectedRelationIds.some(id => id.startsWith(topic.id + "::"))) usedTopicIds.add(topic.id);
    }
    for (const equation of selectedDerived) {
      for (const topicId of Array.isArray(equation.sourceTopicIds) ? equation.sourceTopicIds : []) {
        if (typeof topicId === "string") usedTopicIds.add(topicId);
      }
    }
    const usedTopics = topics.filter(topic => usedTopicIds.has(topic.id));
    const selectedBoundaryIds = new Set<string>(selectedDerived.flatMap(equation =>
      Array.isArray(equation.boundaryRelationIds)
        ? equation.boundaryRelationIds.filter((id): id is string => typeof id === "string")
        : []
    ));
    for (const id of selectedRelationIds) {
      if (composedTheory.boundaryRelationIds.includes(id)) selectedBoundaryIds.add(id);
    }
    const selectedBoundaries = connection.sharedVariables.filter(shared => {
      const boundaryIds = boundaryRelationIdsForShared(shared, connection);
      if (boundaryIds.some(id => selectedBoundaryIds.has(id))) return true;
      const usedParticipants = topics.filter(topic =>
        (shared.relationIdsByTopic[topic.id] ?? []).some(relationId =>
          selectedRelationIds.includes(topic.id + "::" + relationId)
        )
      );
      return usedParticipants.length >= 2;
    });
    if (usedTopics.length < 2 || selectedBoundaries.length === 0 || selectedFacts.length === 0) {
      throw new Error("The selected solution path has no evidence-backed multi-subject boundary.");
    }
    const boundaryNames = selectedBoundaries.map(shared => {
      const labels = connection.topicIds
        .filter(topicId => (shared.relationIdsByTopic[topicId]?.length ?? 0) > 0)
        .map(topicId => {
          const topic = topics.find(item => item.id === topicId);
          return topic?.varsDb[shared.key]?.name || shared.key;
        });
      const uniqueLabels = [...new Set(labels)];
      return uniqueLabels.length > 1
        ? uniqueLabels.join(" / ")
        : uniqueLabels[0] || shared.key;
    });
    const topicNames = usedTopics.map(topic => topic.subject || topic.title || topic.id);
    const relationByTheoryId = new Map(composedTheory.theory.relations.map(relation => [relation.id, relation]));
    const modelById = new Map(composedTheory.theory.models.map(model => [model.id, model]));
    const relationLabels: string[] = [];
    const seenRelationLabels = new Set<string>();
    const addRelationLabel = (subject: string, name: string): void => {
      const label = subject + ": " + name;
      if (seenRelationLabels.has(label)) return;
      seenRelationLabels.add(label);
      relationLabels.push(label);
    };
    for (const relationId of selectedRelationIds) {
      const derived = derivedById.get(relationId);
      if (derived) {
        const sourceIds = Array.isArray(derived.sourceRelationIds)
          ? derived.sourceRelationIds.filter((id): id is string => typeof id === "string")
          : [];
        for (const sourceId of sourceIds) {
          const source = relationByTheoryId.get(sourceId);
          if (!source) continue;
          const model = modelById.get(source.modelId);
          const topic = model ? topics.find(item => item.id === model.topicId) : undefined;
          const subject = topic?.subject || topic?.title || topic?.id || model?.topicId || "Source model";
          addRelationLabel(subject, source.name || source.sourceRelationId || source.id);
        }
        continue;
      }
      const source = equations.find(equation => equation.id === relationId);
      if (!source || source.kind === "boundary-equality") continue;
      const topic = topics.find(item => relationId.startsWith(item.id + "::"));
      const subject = topic?.subject || topic?.title || topic?.id || "Source model";
      addRelationLabel(subject, source.name || source.id);
    }
    const goalNames = ir.facts.flatMap(fact => fact.kind === "goal" ? [fact.payload.name] : []);
    if (relationLabels.length === 0 || goalNames.length === 0) {
      throw new Error("The selected cross-subject path is missing source relation names or explicit goal facts.");
    }
    const premise: StatementBlock = {
      type: "paragraph",
      role: "cross-subject-premise",
      content: [{
        type: "text",
        text: "The selected models from " + topicNames.join(", ") +
          " share " + boundaryNames.join(", ") +
          " as explicit problem boundaries. The calculation follows " +
          relationLabels.join("; ") + " to determine " + goalNames.join(", ") + "."
      }],
      sourceFactIds: selectedFacts.map(fact => fact.id)
    };
    return [premise, ...renderProblemStatementComposition(ir, composition.selected)];
  };

  const title = topics.map(topic => topic.subject || topic.title || topic.id).join(" + ");
  const adapter = {
    id: "cross_subject_" + sourceTopicIds.join("_"),
    title,
    subject: "Cross-subject engineering",
    noun: topics.map(topic => topic.title || topic.id).join(" and ") + " system",
    varsDb: Object.freeze(namespace.varsDb) as VariableDatabase,
    constantsDb: Object.freeze(namespace.constantsDb) as VariableDatabase,
    equations: Object.freeze(equations),
    solverRelations: Object.freeze(solverRelations),
    constraints: Object.freeze(constraints),
    statementComposer,
    createSystem: (options: { readonly sys: SystemMode }) =>
      composeSystemStates(topics, options, connection, namespace.keyMaps, derivedEquations),
    crossSubjectCompositionId: composedTheory.compositionId
  };
  return adapter as unknown as Parameters<typeof generateProblem>[0];
}

/**
 * Generate a solved problem from any connected N-topic component. The selected
 * solver path must use at least two source models and one explicit shared
 * boundary; the composed theory and CAS projection are retained as evidence.
 */
export function generateCrossSubjectProblem(
  topics: readonly CrossSubjectTopic[],
  getMastery: MasteryLookup = () => 0,
  options: Parameters<typeof generateProblem>[2] = {}
): CrossSubjectProblem {
  const connections = discoverCrossSubjectConnections(topics);
  if (!connections.length) {
    throw new CrossSubjectGenerationError(["no connected relation-backed topic component was discovered"]);
  }
  const byId = new Map(topics.map(topic => [topic.id, topic]));
  const reasons: string[] = [];
  for (const connection of connections) {
    const componentTopics = connection.topicIds.map(id => byId.get(id)).filter(
      (topic): topic is CrossSubjectTopic => topic !== undefined
    );
    if (componentTopics.length < 2) continue;
    try {
      const composedTheory = buildComposedTheory(componentTopics, connection);
      const adapter = buildCrossSubjectAdapter(componentTopics, connection, composedTheory);
      const derivedTargets = (adapter.solverRelations ?? []).filter(equation =>
        equation.kind === "cross-model-elimination" &&
        Array.isArray(equation.sourceTopicIds) &&
        equation.sourceTopicIds.length >= 2
      );
      const maximumTopicCoverage = derivedTargets.reduce((maximum, equation) =>
        Math.max(maximum, (equation.sourceTopicIds as readonly string[]).length), 0
      );
      const targetRelationIds = derivedTargets
        .filter(equation => (equation.sourceTopicIds as readonly string[]).length === maximumTopicCoverage)
        .map(equation => equation.id);
      const generationOptions = targetRelationIds.length > 0
        ? {
            ...options,
            generationProfile: {
              ...(options.generationProfile ?? {}),
              targetRelationIds
            }
          }
        : options;
      const problem = generateProblem(adapter, getMastery, generationOptions);
      const selectedIds = problem.solution.map(step => step.eqId || step.id || "");
      const adapterEquations = adapter.equations ?? [];
      const selectedDerived = selectedIds.map(id => adapterEquations.find(equation => equation.id === id))
        .filter((equation): equation is EquationEntityLike => equation !== undefined &&
          equation.kind === "cross-model-elimination");
      const usedTopicIds = new Set<string>();
      for (const topic of componentTopics) {
        if (selectedIds.some(id => id.startsWith(topic.id + "::"))) usedTopicIds.add(topic.id);
      }
      for (const equation of selectedDerived) {
        for (const topicId of Array.isArray(equation.sourceTopicIds) ? equation.sourceTopicIds : []) {
          if (typeof topicId === "string") usedTopicIds.add(topicId);
        }
      }
      const usedTopics = componentTopics.filter(topic => usedTopicIds.has(topic.id));
      const usedSubjects = new Set(usedTopics.map(topic => topic.subject || "General Engineering"));
      if (usedTopics.length < 2 || usedSubjects.size < 2) {
        reasons.push(connection.topicIds.join("+") + ": selected path did not traverse two distinct source subjects");
        continue;
      }
      const selectedBoundaryIds = new Set<string>(selectedDerived.flatMap(equation =>
        Array.isArray(equation.boundaryRelationIds)
          ? equation.boundaryRelationIds.filter((id): id is string => typeof id === "string")
          : []
      ));
      for (const id of selectedIds) {
        if (composedTheory.boundaryRelationIds.includes(id)) selectedBoundaryIds.add(id);
      }
      const selectedShared = connection.sharedVariables.filter(shared => {
        const participants = componentTopics.filter(topic =>
          (shared.relationIdsByTopic[topic.id] ?? []).some(relationId =>
            selectedIds.includes(topic.id + "::" + relationId)
          )
        );
        return participants.length >= 2 ||
          boundaryRelationIdsForShared(shared, connection).some(id => selectedBoundaryIds.has(id));
      });
      if (selectedShared.length === 0) {
        reasons.push(connection.topicIds.join("+") + ": selected path did not traverse an explicit shared boundary");
        continue;
      }
      return Object.freeze({
        ...problem,
        crossSubject: true,
        sourceTopicIds: Object.freeze(usedTopics.map(topic => topic.id)),
        sourceSubjects: Object.freeze(usedTopics.map(topic => topic.subject || "General Engineering")),
        sourceTopicTitles: Object.freeze(usedTopics.map(topic => topic.subject || topic.title || topic.id)),
        connectionEvidence: Object.freeze(selectedShared),
        compositionId: composedTheory.compositionId,
        boundaryAssumptionIds: Object.freeze(
          composedTheory.theory.compositions.find(item => item.id === composedTheory.compositionId)?.assumptionIds ?? []
        ),
        solverIsolationCount: composedTheory.solverProjection.isolations.length,
        derivationEvidence: Object.freeze(selectedDerived.map(equation => {
          const proof = equation.solverProof && typeof equation.solverProof === "object"
            ? equation.solverProof as Record<string, unknown>
            : {};
          return Object.freeze({
            relationId: equation.id,
            sourceRelationIds: Object.freeze(Array.isArray(equation.sourceRelationIds) ? equation.sourceRelationIds.filter((id): id is string => typeof id === "string") : []),
            sourceTopicIds: Object.freeze(Array.isArray(equation.sourceTopicIds) ? equation.sourceTopicIds.filter((id): id is string => typeof id === "string") : []),
            boundaryRelationIds: Object.freeze(Array.isArray(equation.boundaryRelationIds) ? equation.boundaryRelationIds.filter((id): id is string => typeof id === "string") : []),
            eliminatedQuantityIds: Object.freeze(Array.isArray(equation.eliminatedQuantityIds) ? equation.eliminatedQuantityIds.filter((id): id is string => typeof id === "string") : []),
            assumptionIds: Object.freeze(Array.isArray(equation.assumptionIds) ? equation.assumptionIds.filter((id): id is string => typeof id === "string") : []),
            constraintIds: Object.freeze(Array.isArray(equation.constraintIds) ? equation.constraintIds.filter((id): id is string => typeof id === "string") : []),
            nonZeroGuards: Object.freeze(Array.isArray(equation.nonZeroGuards) ? equation.nonZeroGuards.filter((id): id is string => typeof id === "string") : []),
            provenance: Object.freeze(Array.isArray(proof.provenance) ? proof.provenance : [])
          });
        }))
      });
    } catch (error) {
      reasons.push(connection.topicIds.join("+") + ": " + (error instanceof Error ? error.message : String(error)));
    }
  }
  throw new CrossSubjectGenerationError(reasons.length ? reasons : ["no compatible N-topic component could be generated"]);
}

/**
 * Build a discovery index over every loaded topic. Correspondence candidates
 * remain hypotheses; only the problem generator's explicit boundary assumptions
 * produce a composed solver model.
 */
export function buildTopicKnowledgeDiscoveryIndex(
  topics: readonly CrossSubjectTopic[],
  options: { readonly maxComparisons?: number; readonly maxCandidates?: number } = {}
): {
  readonly theory: EngineeringKnowledgeTheory;
  readonly discovery: KnowledgeDiscoveryResult;
  readonly solverProjection: EngineeringSolverProjection;
} {
  const theory = createEngineeringKnowledgeTheory(topics);
  return Object.freeze({
    theory,
    discovery: discoverEngineeringKnowledgeStructures(theory, options),
    solverProjection: projectEngineeringTheoryForSolver(theory)
  });
}
