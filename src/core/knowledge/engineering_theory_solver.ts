/**
 * Solver projection for the canonical engineering-theory substrate.
 *
 * This is an adapter into the repository CAS, not a second algebra engine.
 * It preserves occurrence identity, source guards, scoped assumptions,
 * constraints, units, and provenance on every exact isolation.
 */
import { solveLinearRationalAST } from "../../cas/algebra.js";
import { astHasVariable, astToExprStr } from "../../cas/ast.js";
import type { MathAst } from "../../cas/ast.js";
import type {
  EngineeringKnowledgeTheory,
  KnowledgeExpression,
  KnowledgeRelation,
  KnowledgeQuantityOccurrence,
  KnowledgeProvenance,
  KnowledgeModelScope
} from "./engineering_theory.js";

export interface EngineeringSolverIsolation {
  readonly id: string;
  readonly status: "exact-isolation";
  readonly targetQuantityId: string;
  readonly targetSymbol: string;
  readonly expression: string;
  readonly expressionAst: MathAst;
  readonly sourceRelationIds: readonly string[];
  readonly sourceModelIds: readonly string[];
  readonly sourceQuantityIds: readonly string[];
  readonly derivationKind: "source-isolation" | "cross-model-elimination";
  readonly boundaryRelationIds: readonly string[];
  readonly eliminatedQuantityIds: readonly string[];
  readonly assumptions: readonly string[];
  readonly constraintIds: readonly string[];
  readonly nonZeroGuards: readonly string[];
  readonly targetUnit: string | null;
  readonly targetDimension: string | null;
  readonly provenance: readonly {
    readonly modelId: string;
    readonly sourceEntityId: string;
    readonly sourceField: string;
    readonly evidenceKind: "authored" | "derived" | "unknown";
  }[];
}

export interface EngineeringSolverProjection {
  readonly version: 1;
  readonly compositionId: string | null;
  readonly quantitySymbols: Readonly<Record<string, string>>;
  readonly isolations: readonly EngineeringSolverIsolation[];
  readonly diagnostics: {
    readonly consideredRelations: number;
    readonly admittedRelations: number;
    readonly rejectedRelations: number;
    readonly attemptedTargets: number;
    readonly derivedIsolations: number;
    readonly unsupportedExpressions: number;
    readonly derivedEliminations: number;
    readonly truncated: boolean;
  };
}

function safeIdentifier(prefix: string, index: number): string {
  return prefix + index.toString(36);
}

function convertExpression(
  expression: KnowledgeExpression | null,
  symbols: ReadonlyMap<string, string>
): MathAst | null {
  if (!expression) return null;
  switch (expression.kind) {
    case "number":
      return { type: "num", val: expression.value };
    case "quantity": {
      const name = symbols.get(expression.quantityId);
      return name ? { type: "id", name } : null;
    }
    case "constant":
      return { type: "id", name: "constant_" + expression.name.replace(/[^a-zA-Z0-9_]/g, "_") };
    case "group":
      return { type: "group", expr: convertExpression(expression.expression, symbols) };
    case "call":
      return {
        type: "call",
        fn: expression.name,
        arg: convertExpression(expression.argument, symbols)
      };
    case "binary": {
      const left = convertExpression(expression.left, symbols);
      const right = convertExpression(expression.right, symbols);
      if (!left || !right) return null;
      return { type: "binary", op: expression.operator, left, right };
    }
  }
}

function collectNonZeroGuards(expression: MathAst | null, guards: Set<string>): void {
  if (!expression) return;
  if (expression.type === "group") {
    collectNonZeroGuards(expression.expr, guards);
    return;
  }
  if (expression.type === "call") {
    collectNonZeroGuards(expression.arg, guards);
    return;
  }
  if (expression.type !== "binary") return;
  if (expression.op === "/" && expression.right) {
    guards.add(astToExprStr(expression.right) + " != 0");
  }
  collectNonZeroGuards(expression.left, guards);
  collectNonZeroGuards(expression.right, guards);
}

function relationQuantityIds(relation: KnowledgeRelation): readonly string[] {
  return relation.quantityIds;
}

function relationsForProjection(
  theory: EngineeringKnowledgeTheory,
  compositionId: string | null
): readonly KnowledgeRelation[] {
  if (!compositionId) return theory.relations.filter(relation => relation.solverCapable);
  const composition = theory.compositions.find(item => item.id === compositionId);
  if (!composition) throw new RangeError("Unknown engineering-theory composition: " + compositionId);
  const allowedModels = new Set([...composition.sourceModelIds, composition.modelId]);
  return theory.relations.filter(relation =>
    relation.solverCapable && allowedModels.has(relation.modelId)
  );
}


function collectExpressionQuantityIds(
  expression: KnowledgeExpression | null,
  ids: Set<string>
): void {
  if (!expression) return;
  switch (expression.kind) {
    case "quantity":
      ids.add(expression.quantityId);
      return;
    case "group":
      collectExpressionQuantityIds(expression.expression, ids);
      return;
    case "call":
      collectExpressionQuantityIds(expression.argument, ids);
      return;
    case "binary":
      collectExpressionQuantityIds(expression.left, ids);
      collectExpressionQuantityIds(expression.right, ids);
      return;
    case "number":
    case "constant":
      return;
  }
}

function substituteAst(node: MathAst, symbol: string, replacement: MathAst): MathAst {
  switch (node.type) {
    case "num":
      return node;
    case "id":
      return node.name === symbol ? replacement : node;
    case "group":
      return { type: "group", expr: node.expr ? substituteAst(node.expr, symbol, replacement) : null };
    case "call":
      return { type: "call", fn: node.fn, arg: node.arg ? substituteAst(node.arg, symbol, replacement) : null };
    case "binary":
      return {
        type: "binary",
        op: node.op,
        left: node.left ? substituteAst(node.left, symbol, replacement) : null,
        right: node.right ? substituteAst(node.right, symbol, replacement) : null
      };
  }
}

interface RelationIsolation {
  readonly ast: MathAst;
  readonly segmentIndex: number;
  readonly guards: readonly string[];
}

function isolateRelationQuantity(
  relation: KnowledgeRelation,
  quantityId: string,
  symbols: ReadonlyMap<string, string>
): RelationIsolation | null {
  if (relation.expression.status !== "parsed") return null;
  const symbol = symbols.get(quantityId);
  if (!symbol) return null;
  for (const equality of relation.expression.equalities) {
    const left = convertExpression(equality.left, symbols);
    const right = convertExpression(equality.right, symbols);
    if (!left || !right) continue;
    const result = solveLinearRationalAST(left, right, symbol);
    if (!result.success || !result.isolatedAST || astHasVariable(result.isolatedAST, symbol)) continue;
    const guards = new Set<string>();
    collectNonZeroGuards(left, guards);
    collectNonZeroGuards(right, guards);
    collectNonZeroGuards(result.isolatedAST, guards);
    return Object.freeze({
      ast: result.isolatedAST,
      segmentIndex: equality.segmentIndex,
      guards: Object.freeze([...guards].sort())
    });
  }
  return null;
}

interface SolverDerivationCandidate {
  readonly targetQuantityId: string;
  readonly ast: MathAst;
  readonly segmentIndex: number;
  readonly sourceRelationIds: readonly string[];
  readonly sourceModelIds: readonly string[];
  readonly sourceQuantityIds: readonly string[];
  readonly boundaryRelationIds: readonly string[];
  readonly eliminatedQuantityIds: readonly string[];
  readonly assumptions: readonly string[];
  readonly constraintIds: readonly string[];
  readonly nonZeroGuards: readonly string[];
  readonly provenance: readonly KnowledgeProvenance[];
}

function sortedUnique(values: readonly string[]): readonly string[] {
  return Object.freeze([...new Set(values)].sort());
}

function mergeProvenance(
  left: readonly KnowledgeProvenance[],
  right: readonly KnowledgeProvenance[]
): readonly KnowledgeProvenance[] {
  const byKey = new Map<string, KnowledgeProvenance>();
  for (const item of [...left, ...right]) {
    byKey.set(JSON.stringify([
      item.modelId, item.sourceEntityId, item.sourceField, item.evidenceKind
    ]), item);
  }
  return Object.freeze([...byKey.values()].sort((a, b) =>
    JSON.stringify([a.modelId, a.sourceEntityId, a.sourceField, a.evidenceKind])
      .localeCompare(JSON.stringify([b.modelId, b.sourceEntityId, b.sourceField, b.evidenceKind]))
  ));
}

function deriveCrossModelEliminations(
  theory: EngineeringKnowledgeTheory,
  relations: readonly KnowledgeRelation[],
  symbols: ReadonlyMap<string, string>,
  quantityById: ReadonlyMap<string, KnowledgeQuantityOccurrence>,
  modelById: ReadonlyMap<string, KnowledgeModelScope>,
  constraintIdsByQuantity: ReadonlyMap<string, Set<string>>,
  maxEliminations: number
): { readonly isolations: readonly EngineeringSolverIsolation[]; readonly count: number; readonly truncated: boolean } {
  const sourceRelations = relations.filter(relation =>
    relation.kind !== "boundary-equality" && relation.solverCapable &&
    relation.expression.status === "parsed"
  );
  const boundaries = relations.filter(relation =>
    relation.kind === "boundary-equality" && relation.solverCapable &&
    relation.expression.status === "parsed"
  );
  const candidates: SolverDerivationCandidate[] = [];
  const candidateKeys = new Set<string>();

  for (const relation of sourceRelations) {
    for (const quantityId of relation.quantityIds) {
      const isolation = isolateRelationQuantity(relation, quantityId, symbols);
      if (!isolation) continue;
      const constraintIds = new Set<string>();
      for (const id of relation.quantityIds) {
        for (const constraintId of constraintIdsByQuantity.get(id) ?? []) constraintIds.add(constraintId);
      }
      for (const item of relation.constraints) constraintIds.add(item.id);
      const candidate: SolverDerivationCandidate = Object.freeze({
        targetQuantityId: quantityId,
        ast: isolation.ast,
        segmentIndex: isolation.segmentIndex,
        sourceRelationIds: Object.freeze([relation.id]),
        sourceModelIds: Object.freeze([relation.modelId]),
        sourceQuantityIds: Object.freeze([...relation.quantityIds].sort()),
        boundaryRelationIds: Object.freeze([]),
        eliminatedQuantityIds: Object.freeze([]),
        assumptions: Object.freeze([
          ...(modelById.get(relation.modelId)?.assumptions.map(item => item.id) ?? []),
          ...relation.assumptions.map(item => item.id)
        ].sort()),
        constraintIds: Object.freeze([...constraintIds].sort()),
        nonZeroGuards: isolation.guards,
        provenance: Object.freeze([relation.provenance])
      });
      const key = JSON.stringify([
        candidate.targetQuantityId, candidate.sourceRelationIds,
        candidate.boundaryRelationIds, candidate.segmentIndex
      ]);
      if (!candidateKeys.has(key)) {
        candidateKeys.add(key);
        candidates.push(candidate);
      }
    }
  }

  const derived: EngineeringSolverIsolation[] = [];
  let count = 0;
  let truncated = false;
  let changed = true;

  // Each pass may extend a proof through one additional explicit boundary.
  // Candidate source relations and boundaries are never reused within a proof,
  // so the search is finite even when the topic graph contains cycles.
  while (changed) {
    changed = false;
    const available = [...candidates];
    for (const boundary of boundaries) {
      const equality = boundary.expression.status === "parsed"
        ? boundary.expression.equalities[0]
        : undefined;
      if (!equality) continue;
      const leftIds = new Set<string>();
      const rightIds = new Set<string>();
      collectExpressionQuantityIds(equality.left, leftIds);
      collectExpressionQuantityIds(equality.right, rightIds);
      if (leftIds.size !== 1 || rightIds.size !== 1) continue;
      const leftQuantityId = [...leftIds][0];
      const rightQuantityId = [...rightIds][0];
      if (!leftQuantityId || !rightQuantityId) continue;
      const leftQuantity = quantityById.get(leftQuantityId);
      const rightQuantity = quantityById.get(rightQuantityId);
      const leftSymbol = symbols.get(leftQuantityId);
      const rightSymbol = symbols.get(rightQuantityId);
      if (!leftQuantity || !rightQuantity || !leftSymbol || !rightSymbol ||
          leftQuantity.modelId === rightQuantity.modelId) continue;

      const boundaryLeft = convertExpression(equality.left, symbols);
      const boundaryRight = convertExpression(equality.right, symbols);
      if (!boundaryLeft || !boundaryRight) continue;
      const boundaryIsolation = solveLinearRationalAST(boundaryLeft, boundaryRight, leftSymbol);
      if (!boundaryIsolation.success || !boundaryIsolation.isolatedAST ||
          !astHasVariable(boundaryIsolation.isolatedAST, rightSymbol)) continue;
      const boundaryGuards = new Set<string>();
      collectNonZeroGuards(boundaryLeft, boundaryGuards);
      collectNonZeroGuards(boundaryRight, boundaryGuards);
      collectNonZeroGuards(boundaryIsolation.isolatedAST, boundaryGuards);

      const leftCandidates = available.filter(candidate =>
        candidate.targetQuantityId === leftQuantityId &&
        !candidate.boundaryRelationIds.includes(boundary.id)
      );
      const rightCandidates = available.filter(candidate =>
        candidate.targetQuantityId === rightQuantityId &&
        !candidate.boundaryRelationIds.includes(boundary.id)
      );

      for (const leftCandidate of leftCandidates) {
        for (const rightCandidate of rightCandidates) {
          // A source relation cannot be counted twice in one derivation.
          const leftRelations = new Set(leftCandidate.sourceRelationIds);
          if (rightCandidate.sourceRelationIds.some(id => leftRelations.has(id))) continue;
          const sourceRelationIds = sortedUnique([
            ...leftCandidate.sourceRelationIds, ...rightCandidate.sourceRelationIds
          ]);
          const sourceModelIds = sortedUnique([
            ...leftCandidate.sourceModelIds, ...rightCandidate.sourceModelIds
          ]);
          if (sourceModelIds.length < 2) continue;

          const convertedRight = substituteAst(
            boundaryIsolation.isolatedAST, rightSymbol, rightCandidate.ast
          );
          if (astHasVariable(convertedRight, rightSymbol) ||
              astHasVariable(convertedRight, leftSymbol)) continue;

          const sourceQuantityIds = sortedUnique([
            ...leftCandidate.sourceQuantityIds, ...rightCandidate.sourceQuantityIds
          ]);
          const eliminatedQuantityIds = sortedUnique([
            ...leftCandidate.eliminatedQuantityIds,
            ...rightCandidate.eliminatedQuantityIds,
            leftQuantityId,
            rightQuantityId
          ]);
          const eliminated = new Set(eliminatedQuantityIds);
          const targetQuantityIds = sourceQuantityIds.filter(id =>
            !eliminated.has(id) && id !== leftQuantityId && id !== rightQuantityId
          );
          const boundaryRelationIds = sortedUnique([
            ...leftCandidate.boundaryRelationIds,
            ...rightCandidate.boundaryRelationIds,
            boundary.id
          ]);
          const assumptions = sortedUnique([
            ...leftCandidate.assumptions,
            ...rightCandidate.assumptions,
            ...(modelById.get(boundary.modelId)?.assumptions.map(item => item.id) ?? []),
            ...boundary.assumptions.map(item => item.id)
          ]);
          const constraintIds = sortedUnique([
            ...leftCandidate.constraintIds,
            ...rightCandidate.constraintIds,
            ...(boundary.constraints.map(item => item.id)),
            ...sourceQuantityIds.flatMap(id => [...(constraintIdsByQuantity.get(id) ?? [])])
          ]);
          const guards = new Set([
            ...leftCandidate.nonZeroGuards,
            ...rightCandidate.nonZeroGuards,
            ...boundaryGuards
          ]);
          const provenance = mergeProvenance(
            leftCandidate.provenance, [...rightCandidate.provenance, boundary.provenance]
          );

          for (const targetQuantityId of targetQuantityIds) {
            if (count >= maxEliminations) {
              truncated = true;
              return Object.freeze({ isolations: Object.freeze(derived), count, truncated });
            }
            const targetSymbol = symbols.get(targetQuantityId);
            const target = quantityById.get(targetQuantityId);
            if (!targetSymbol || !target) continue;
            const result = solveLinearRationalAST(
              leftCandidate.ast, convertedRight, targetSymbol
            );
            if (!result.success || !result.isolatedAST ||
                astHasVariable(result.isolatedAST, targetSymbol)) continue;
            const outputGuards = new Set(guards);
            collectNonZeroGuards(result.isolatedAST, outputGuards);
            const id = JSON.stringify([
              "cross-model-elimination",
              boundaryRelationIds,
              sourceRelationIds,
              targetQuantityId,
              leftCandidate.segmentIndex,
              rightCandidate.segmentIndex
            ]);
            const key = JSON.stringify([
              targetQuantityId, sourceRelationIds, boundaryRelationIds,
              leftCandidate.segmentIndex, rightCandidate.segmentIndex
            ]);
            if (candidateKeys.has(key)) continue;
            candidateKeys.add(key);

            const candidate: SolverDerivationCandidate = Object.freeze({
              targetQuantityId,
              ast: result.isolatedAST,
              segmentIndex: Math.max(leftCandidate.segmentIndex, rightCandidate.segmentIndex),
              sourceRelationIds,
              sourceModelIds,
              sourceQuantityIds,
              boundaryRelationIds,
              eliminatedQuantityIds,
              assumptions,
              constraintIds,
              nonZeroGuards: Object.freeze([...outputGuards].sort()),
              provenance
            });
            candidates.push(candidate);
            changed = true;
            derived.push(Object.freeze({
              id,
              status: "exact-isolation",
              targetQuantityId,
              targetSymbol,
              expression: astToExprStr(result.isolatedAST),
              expressionAst: result.isolatedAST,
              sourceRelationIds,
              sourceModelIds,
              sourceQuantityIds,
              derivationKind: "cross-model-elimination",
              boundaryRelationIds,
              eliminatedQuantityIds,
              assumptions,
              constraintIds,
              nonZeroGuards: candidate.nonZeroGuards,
              targetUnit: target.unit,
              targetDimension: target.dimensionLabel,
              provenance: Object.freeze(provenance.map(item => Object.freeze({
                modelId: item.modelId,
                sourceEntityId: item.sourceEntityId,
                sourceField: item.sourceField,
                evidenceKind: item.evidenceKind
              })))
            }));
            count += 1;
          }
        }
      }
    }
  }

  return Object.freeze({
    isolations: Object.freeze(derived),
    count,
    truncated
  });
}

/**
 * Adapt every admitted relation in a theory/composition to the existing CAS.
 * A result is emitted only when the CAS can isolate a quantity exactly.
 * The CAS's algebra is reused; this module owns semantic identity and evidence.
 */
export function projectEngineeringTheoryForSolver(
  theory: EngineeringKnowledgeTheory,
  compositionId: string | null = null,
  options: { readonly maxEliminations?: number } = {}
): EngineeringSolverProjection {
  if (!theory || theory.version !== 1 || !Array.isArray(theory.relations) ||
      !Array.isArray(theory.quantities) || !Array.isArray(theory.models)) {
    throw new TypeError("A valid engineering knowledge theory is required.");
  }

  const quantities = [...theory.quantities].sort((left, right) => left.id.localeCompare(right.id));
  const symbols = new Map<string, string>();
  const quantitySymbols: Record<string, string> = {};
  quantities.forEach((quantity, index) => {
    const symbol = safeIdentifier("q", index);
    symbols.set(quantity.id, symbol);
    quantitySymbols[quantity.id] = symbol;
  });
  const quantityById = new Map<string, KnowledgeQuantityOccurrence>(quantities.map(quantity => [quantity.id, quantity]));
  const modelById = new Map<string, KnowledgeModelScope>(theory.models.map(model => [model.id, model]));
  const relevantRelations = relationsForProjection(theory, compositionId);
  const constraintIdsByQuantity = new Map<string, Set<string>>();
  for (const constraint of theory.constraints) {
    const ids = constraint.kind === "variable-domain"
      ? [constraint.quantityId]
      : constraint.kind === "linear"
        ? constraint.terms.map(term => term.quantityId)
        : constraint.kind === "relational"
          ? [constraint.leftQuantityId, ...(constraint.rightQuantityId ? [constraint.rightQuantityId] : [])]
          : [];
    for (const id of ids) {
      const values = constraintIdsByQuantity.get(id) ?? new Set<string>();
      values.add(constraint.id);
      constraintIdsByQuantity.set(id, values);
    }
  }

  const isolations: EngineeringSolverIsolation[] = [];
  let attemptedTargets = 0;
  let unsupportedExpressions = 0;
  for (const relation of relevantRelations) {
    if (relation.expression.status !== "parsed") {
      unsupportedExpressions += 1;
      continue;
    }
    const model = modelById.get(relation.modelId);
    const assumptions = [
      ...(model?.assumptions.map(item => item.id) ?? []),
      ...relation.assumptions.map(item => item.id)
    ];
    const constraintIds = new Set<string>();
    for (const id of relationQuantityIds(relation)) {
      for (const constraintId of constraintIdsByQuantity.get(id) ?? []) constraintIds.add(constraintId);
    }
    for (const constraint of relation.constraints) constraintIds.add(constraint.id);

    for (const equality of relation.expression.equalities) {
      const left = convertExpression(equality.left, symbols);
      const right = convertExpression(equality.right, symbols);
      if (!left || !right) {
        unsupportedExpressions += 1;
        continue;
      }
      const guards = new Set<string>();
      collectNonZeroGuards(left, guards);
      collectNonZeroGuards(right, guards);
      for (const quantityId of relation.quantityIds) {
        const symbol = symbols.get(quantityId);
        const quantity = quantityById.get(quantityId);
        if (!symbol || !quantity) continue;
        attemptedTargets += 1;
        const result = solveLinearRationalAST(left, right, symbol);
        if (!result.success || !result.isolatedAST || astHasVariable(result.isolatedAST, symbol)) continue;
        const outputGuards = new Set(guards);
        collectNonZeroGuards(result.isolatedAST, outputGuards);
        const provenance = [relation.provenance];
        const id = JSON.stringify([
          "solver-isolation",
          relation.id,
          equality.segmentIndex,
          quantityId
        ]);
        isolations.push(Object.freeze({
          id,
          status: "exact-isolation",
          targetQuantityId: quantityId,
          targetSymbol: symbol,
          expression: astToExprStr(result.isolatedAST),
          expressionAst: result.isolatedAST,
          sourceRelationIds: Object.freeze([relation.id]),
          sourceModelIds: Object.freeze([relation.modelId]),
          sourceQuantityIds: Object.freeze([...relation.quantityIds]),
          derivationKind: "source-isolation",
          boundaryRelationIds: Object.freeze([]),
          eliminatedQuantityIds: Object.freeze([]),
          assumptions: Object.freeze([...new Set(assumptions)].sort()),
          constraintIds: Object.freeze([...constraintIds].sort()),
          nonZeroGuards: Object.freeze([...outputGuards].sort()),
          targetUnit: quantity.unit,
          targetDimension: quantity.dimensionLabel,
          provenance: Object.freeze(provenance.map((item: KnowledgeProvenance) => Object.freeze({
            modelId: item.modelId,
            sourceEntityId: item.sourceEntityId,
            sourceField: item.sourceField,
            evidenceKind: item.evidenceKind
          })))
        }));
      }
    }
  }

  const maxEliminations = Number.isSafeInteger(options.maxEliminations)
    ? Math.max(0, Math.min(10000, options.maxEliminations as number))
    : 1000;
  const elimination = deriveCrossModelEliminations(
    theory,
    relevantRelations,
    symbols,
    quantityById,
    modelById,
    constraintIdsByQuantity,
    maxEliminations
  );
  isolations.push(...elimination.isolations);
  const unique = new Map(isolations.map(item => [item.id, item]));
  const ordered = [...unique.values()].sort((left, right) => left.id.localeCompare(right.id));
  return Object.freeze({
    version: 1,
    compositionId,
    quantitySymbols: Object.freeze(quantitySymbols),
    isolations: Object.freeze(ordered),
    diagnostics: Object.freeze({
      consideredRelations: relevantRelations.length,
      admittedRelations: relevantRelations.length,
      rejectedRelations: theory.relations.length - relevantRelations.length,
      attemptedTargets,
      derivedIsolations: ordered.length,
      unsupportedExpressions,
      derivedEliminations: elimination.count,
      truncated: elimination.truncated
    })
  });
}

