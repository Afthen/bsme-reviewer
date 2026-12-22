/**
 * Runtime discovery and conservative composition of cross-subject problems.
 *
 * Connections are derived from canonical variable identity, compatible
 * dimensional metadata, and solver-capable relations on both topic sides.
 * No topic-pair registry or narrative ontology is maintained.
 */
import { convertUnitValue } from "../cas/units/definitions.js";
import type { VariableDatabase, VariableMetadata } from "../cas/algebra.js";
import type { EquationEntityLike } from "./equation.js";
import type { PhysicalConstraint } from "./physical_constraints.js";
import type { GeneratedProblem } from "./problem_types.js";
import type { MasteryLookup } from "./graph_solver.js";
import { generateProblem, recomputeTopicSystemFromGivens } from "./problem_gen.js";
import { renderProblemStatementComposition } from "./problem_statement.js";
import type {
  StatementBlock,
  StatementComposition,
  StatementIR,
  StatementTopicConfig,
  StatementVariableDatabase
} from "./statement_types.js";

type SystemMode = "SI" | "US";
type SystemState = Record<string, unknown>;

export interface CrossSubjectTopic {
  readonly id: string;
  readonly title?: string;
  readonly subject?: string;
  readonly varsDb: VariableDatabase;
  readonly equations: readonly EquationEntityLike[];
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly constraints?: readonly PhysicalConstraint[];
  readonly createSystem: (options: { readonly sys: SystemMode }) => SystemState;
  readonly instantiate?: unknown;
  readonly countRange?: unknown;
  readonly createSpatialModel?: unknown;
}

export interface SharedVariableEvidence {
  readonly key: string;
  readonly dimension: string;
  readonly unit: string;
  readonly relationIdsByTopic: Readonly<Record<string, readonly string[]>>;
}

export interface CrossSubjectConnection {
  readonly topicIds: readonly [string, string];
  readonly subjects: readonly [string, string];
  readonly sharedVariables: readonly SharedVariableEvidence[];
}

export interface CrossSubjectProblem extends GeneratedProblem {
  readonly crossSubject: true;
  readonly sourceTopicIds: readonly string[];
  readonly sourceSubjects: readonly string[];
  readonly sourceTopicTitles: readonly string[];
  readonly connectionEvidence: readonly SharedVariableEvidence[];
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

function flattenEquations(equations: readonly unknown[]): EquationEntityLike[] {
  const result: EquationEntityLike[] = [];
  const visit = (items: readonly unknown[]): void => {
    for (const item of items) {
      if (Array.isArray(item)) {
        visit(item);
      } else if (item && typeof item === "object" &&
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
  const dimension = normalizedDimension(left);
  const otherDimension = normalizedDimension(right);
  const unit = typeof left?.unit === "string" ? left.unit : "";
  const otherUnit = typeof right?.unit === "string" ? right.unit : "";
  if (!dimension || dimension !== otherDimension || !unit || !otherUnit) {
    return { compatible: false, dimension, unit };
  }
  const leftKind = typeof left?.quantityKind === "string" ? left.quantityKind : "";
  const rightKind = typeof right?.quantityKind === "string" ? right.quantityKind : "";
  if (leftKind && rightKind && leftKind !== rightKind) {
    return { compatible: false, dimension, unit };
  }
  try {
    const converted = convertUnitValue(1, otherUnit, unit, left?.dimension ?? null);
    return { compatible: Number.isFinite(converted), dimension, unit };
  } catch {
    return { compatible: false, dimension, unit };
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
 * Discover cross-subject links from the actual loaded topic schemas and
 * solver-relation inventories. Only canonical variable keys are identities;
 * matching display aliases or topic names are deliberately insufficient.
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
  const ordered = [...uniqueTopics.values()].sort((a, b) => a.id.localeCompare(b.id));
  const connections: CrossSubjectConnection[] = [];

  for (let leftIndex = 0; leftIndex < ordered.length; leftIndex++) {
    const left = ordered[leftIndex]!;
    for (let rightIndex = leftIndex + 1; rightIndex < ordered.length; rightIndex++) {
      const right = ordered[rightIndex]!;
      const leftSubject = (left.subject || "General Engineering").trim();
      const rightSubject = (right.subject || "General Engineering").trim();
      if (!leftSubject || !rightSubject || leftSubject === rightSubject) continue;

      const sharedVariables: SharedVariableEvidence[] = [];
      const sharedKeys = Object.keys(left.varsDb).filter(key =>
        Object.prototype.hasOwnProperty.call(right.varsDb, key)
      ).sort();

      for (const key of sharedKeys) {
        const compatibility = compatibleVariableMetadata(left.varsDb[key], right.varsDb[key]);
        if (!compatibility.compatible) continue;
        const leftRelations = relationIdsFor(left, key);
        const rightRelations = relationIdsFor(right, key);
        if (!leftRelations.length || !rightRelations.length) continue;
        sharedVariables.push(Object.freeze({
          key,
          dimension: compatibility.dimension,
          unit: compatibility.unit,
          relationIdsByTopic: Object.freeze({
            [left.id]: Object.freeze(leftRelations),
            [right.id]: Object.freeze(rightRelations)
          })
        }));
      }

      if (sharedVariables.length) {
        connections.push(Object.freeze({
          topicIds: Object.freeze([left.id, right.id]) as readonly [string, string],
          subjects: Object.freeze([leftSubject, rightSubject]) as readonly [string, string],
          sharedVariables: Object.freeze(sharedVariables)
        }));
      }
    }
  }
  return connections;
}

function mergeMetadata(
  target: Record<string, VariableMetadata>,
  source: VariableDatabase,
  topicId: string
): void {
  for (const [key, metadata] of Object.entries(source)) {
    if (!metadata) continue;
    const existing = target[key];
    if (!existing) {
      target[key] = metadata;
      continue;
    }
    const compatibility = compatibleVariableMetadata(existing, metadata);
    if (!compatibility.compatible) {
      throw new TypeError(`Cross-subject variable [${key}] has incompatible dimension or units in [${topicId}].`);
    }
    target[key] = Object.freeze({
      ...existing,
      aliases: Object.freeze([...new Set([...(existing.aliases ?? []), ...(metadata.aliases ?? [])])]),
      nameAliases: Object.freeze([...new Set([...(existing.nameAliases ?? []), ...(metadata.nameAliases ?? [])])]),
      symbolAliases: Object.freeze([...new Set([...(existing.symbolAliases ?? []), ...(metadata.symbolAliases ?? [])])])
    });
  }
}

function prefixEquations(topic: CrossSubjectTopic): EquationEntityLike[] {
  return flattenEquations(topic.equations).map(equation => Object.freeze({
    ...equation,
    id: topic.id + "::" + equation.id
  }));
}

function mergeSystemStates(
  topics: readonly [CrossSubjectTopic, CrossSubjectTopic],
  options: { readonly sys: SystemMode },
  connection: CrossSubjectConnection
): SystemState {
  const [anchorTopic, dependentTopic] = topics;
  const anchor = anchorTopic.createSystem(options);
  const dependentRaw = dependentTopic.createSystem(options);
  if (!anchor || typeof anchor !== "object" || Array.isArray(anchor) ||
      !dependentRaw || typeof dependentRaw !== "object" || Array.isArray(dependentRaw)) {
    throw new TypeError("A cross-subject topic returned an invalid system state.");
  }

  const sharedKeys = new Set(connection.sharedVariables.map(item => item.key));
  const dependent = { ...dependentRaw } as SystemState;
  const dependentUnits = {
    ...((dependentRaw._u && typeof dependentRaw._u === "object")
      ? dependentRaw._u as Record<string, string>
      : {})
  };
  const anchorUnits = (anchor._u && typeof anchor._u === "object")
    ? anchor._u as Record<string, string>
    : {};

  for (const key of sharedKeys) {
    const anchorValue = anchor[key];
    if (typeof anchorValue !== "number" || !Number.isFinite(anchorValue)) {
      throw new TypeError(`Anchor topic [${anchorTopic.id}] has no finite shared boundary value for [${key}].`);
    }
    const fromUnit = anchorUnits[key] || anchorTopic.varsDb[key]?.unit;
    const toUnit = dependentUnits[key] || dependentTopic.varsDb[key]?.unit;
    if (!fromUnit || !toUnit) {
      throw new TypeError(`Shared boundary [${key}] has no explicit source and target unit.`);
    }
    dependent[key] = fromUnit === toUnit
      ? anchorValue
      : convertUnitValue(anchorValue, fromUnit, toUnit, anchorTopic.varsDb[key]?.dimension ?? null);
    dependentUnits[key] = toUnit;
  }
  dependent._u = dependentUnits;

  const sampledRaw = dependentRaw._sampledParameters;
  const sampled = sampledRaw instanceof Set
    ? [...sampledRaw].filter((key): key is string => typeof key === "string" && !sharedKeys.has(key))
    : [];
  if (!(sampledRaw instanceof Set) || sampled.length === 0) {
    throw new TypeError(`Topic [${dependentTopic.id}] does not expose sampled source parameters; dependent state cannot be safely recomposed.`);
  }
  const boundaryGivens = [...new Set([...sampled, ...sharedKeys])];
  for (const key of boundaryGivens) {
    if (typeof dependent[key] !== "number" || !Number.isFinite(dependent[key])) {
      throw new TypeError(`Topic [${dependentTopic.id}] is missing finite boundary input [${key}].`);
    }
  }

  // Recompute every reachable dependent value from sampled source parameters
  // plus the shared boundary values. Values derived from the independent
  // original draw are not silently retained as givens.
  const recomposed = recomputeTopicSystemFromGivens(
    dependentTopic as unknown as Parameters<typeof recomputeTopicSystemFromGivens>[0],
    dependent as unknown as Parameters<typeof recomputeTopicSystemFromGivens>[1],
    boundaryGivens
  ) as SystemState;

  const merged: SystemState = { ...anchor };
  const nestedMaps = new Set(["_u", "_names", "_displayNames", "_displaySymbols"]);
  const mergedSampled = new Set<string>(
    anchor._sampledParameters instanceof Set
      ? [...anchor._sampledParameters].filter(key => !sharedKeys.has(key))
      : []
  );

  for (const [key, value] of Object.entries(recomposed)) {
    if (sharedKeys.has(key)) continue;
    if (key === "_sampledParameters") {
      if (value instanceof Set) {
        for (const sampledKey of value) {
          if (typeof sampledKey === "string" && !sharedKeys.has(sampledKey)) mergedSampled.add(sampledKey);
        }
      }
      continue;
    }
    if (nestedMaps.has(key) && value && typeof value === "object" && !Array.isArray(value)) {
      const previous = (merged[key] && typeof merged[key] === "object")
        ? merged[key] as Record<string, unknown>
        : {};
      const next = value as Record<string, unknown>;
      for (const [nestedKey, nestedValue] of Object.entries(next)) {
        if (sharedKeys.has(nestedKey)) continue;
        if (Object.prototype.hasOwnProperty.call(previous, nestedKey) &&
            previous[nestedKey] !== nestedValue) {
          throw new RangeError(`Cross-subject state metadata conflicts for [${nestedKey}] in [${key}].`);
        }
        previous[nestedKey] = nestedValue;
      }
      merged[key] = previous;
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(merged, key)) {
      merged[key] = value;
      continue;
    }
    const previous = merged[key];
    if (typeof previous === "number" && typeof value === "number") {
      const tolerance = 1e-10 * Math.max(1, Math.abs(previous), Math.abs(value));
      if (Math.abs(previous - value) > tolerance) {
        throw new RangeError(`Cross-subject recomposed states conflict at [${key}].`);
      }
    } else if (previous !== value) {
      throw new RangeError(`Cross-subject recomposed states conflict at [${key}].`);
    }
  }
  merged._sampledParameters = mergedSampled;
  return merged;
}

function buildCrossSubjectAdapter(
  topics: readonly [CrossSubjectTopic, CrossSubjectTopic],
  connection: CrossSubjectConnection
): Parameters<typeof generateProblem>[0] {
  const [left, right] = topics;
  if (left.instantiate || right.instantiate || left.countRange || right.countRange) {
    throw new TypeError("Cross-subject generation currently requires fixed-schema topic adapters; instanced topic families are rejected.");
  }
  if (left.createSpatialModel || right.createSpatialModel) {
    throw new TypeError("Cross-subject generation rejects legacy spatial-model adapters.");
  }

  const varsDb: Record<string, VariableMetadata> = {};
  mergeMetadata(varsDb, left.varsDb, left.id);
  mergeMetadata(varsDb, right.varsDb, right.id);

  const equations = [...prefixEquations(left), ...prefixEquations(right)];
  const solverRelations = [
    ...flattenEquations(left.solverRelations ?? left.equations).map(equation =>
      Object.freeze({ ...equation, id: left.id + "::" + equation.id })
    ),
    ...flattenEquations(right.solverRelations ?? right.equations).map(equation =>
      Object.freeze({ ...equation, id: right.id + "::" + equation.id })
    )
  ];
  const constraints = [...(left.constraints ?? []), ...(right.constraints ?? [])];
  const sourceTopicIds = [left.id, right.id] as const;
  const sourceSubjects = [left.subject || "General Engineering", right.subject || "General Engineering"] as const;

  const statementComposer: NonNullable<StatementTopicConfig["statementComposer"]> = (...args: unknown[]): StatementBlock[] => {
    const ir = args[6] as StatementIR;
    const composition = args[7] as { readonly selected: StatementComposition };
    const selected = ir.facts.filter(fact => fact.kind === "selectedRelation");
    const shared = connection.sharedVariables.find(variable => {
      const leftUsed = selected.some(fact =>
        fact.payload.relationId.startsWith(left.id + "::") && fact.payload.nodes.includes(variable.key)
      );
      const rightUsed = selected.some(fact =>
        fact.payload.relationId.startsWith(right.id + "::") && fact.payload.nodes.includes(variable.key)
      );
      return leftUsed && rightUsed;
    });
    if (!shared) {
      throw new Error("Selected solution path does not prove a shared-variable connection across both subjects.");
    }
    const meta = varsDb[shared.key];
    const name = meta?.nameAliases?.[0] || meta?.name || shared.key;
    const symbol = meta?.symbolAliases?.[0] || meta?.symbol || shared.key;
    const premise: StatementBlock = {
      type: "paragraph",
      role: "cross-subject-premise",
      content: [{
        type: "text",
        text: `This integrated problem connects ${left.title || left.id} and ${right.title || right.id} through the shared ${name} (${symbol}) quantity.`
      }],
      sourceFactIds: []
    };
    return [premise, ...renderProblemStatementComposition(ir, composition.selected)];
  };

  const adapter = {
    id: "cross_subject_" + sourceTopicIds.join("_"),
    title: [left.title || left.id, right.title || right.id].join(" + "),
    subject: "Cross-subject engineering",
    noun: [left.title || left.id, right.title || right.id].join(" and ") + " system",
    varsDb: Object.freeze(varsDb) as VariableDatabase,
    equations: Object.freeze(equations),
    solverRelations: Object.freeze(solverRelations),
    constraints: Object.freeze(constraints),
    statementComposer,
    createSystem: (options: { readonly sys: SystemMode }) =>
      mergeSystemStates(topics, options, connection)
  };
  return adapter as unknown as Parameters<typeof generateProblem>[0];
}

/**
 * Generate a single solved problem whose selected equation path actually
 * traverses two subject-specific relation inventories. Candidate discovery is
 * automatic; incompatible source states and unproven paths fail closed.
 */
export function generateCrossSubjectProblem(
  topics: readonly CrossSubjectTopic[],
  getMastery: MasteryLookup = () => 0,
  options: Parameters<typeof generateProblem>[2] = {}
): CrossSubjectProblem {
  const connections = discoverCrossSubjectConnections(topics);
  if (!connections.length) {
    throw new CrossSubjectGenerationError(["no canonical shared-variable relation links were discovered"]);
  }
  const byId = new Map(topics.map(topic => [topic.id, topic]));
  const reasons: string[] = [];
  for (const connection of connections) {
    const left = byId.get(connection.topicIds[0]);
    const right = byId.get(connection.topicIds[1]);
    if (!left || !right) continue;
    try {
      const adapter = buildCrossSubjectAdapter([left, right], connection);
      const problem = generateProblem(adapter, getMastery, options);
      const selectedIds = problem.solution.map(step => step.eqId || step.id || "");
      const hasLeft = selectedIds.some(id => id.startsWith(left.id + "::"));
      const hasRight = selectedIds.some(id => id.startsWith(right.id + "::"));
      if (!hasLeft || !hasRight) {
        reasons.push(`${left.id}+${right.id}: selected path stayed within one subject`);
        continue;
      }
      const selectedShared = connection.sharedVariables.find(variable =>
        selectedIds.some(id => id.startsWith(left.id + "::") &&
          relationIdsFor(left, variable.key).includes(id.slice(left.id.length + 2))) &&
        selectedIds.some(id => id.startsWith(right.id + "::") &&
          relationIdsFor(right, variable.key).includes(id.slice(right.id.length + 2)))
      );
      if (!selectedShared) {
        reasons.push(`${left.id}+${right.id}: no shared quantity appears in the selected cross-subject path`);
        continue;
      }
      return Object.freeze({
        ...problem,
        crossSubject: true,
        sourceTopicIds: Object.freeze([left.id, right.id]),
        sourceSubjects: Object.freeze([left.subject || "General Engineering", right.subject || "General Engineering"]),
        sourceTopicTitles: Object.freeze([left.title || left.id, right.title || right.id]),
        connectionEvidence: Object.freeze([selectedShared])
      });
    } catch (error) {
      reasons.push(`${connection.topicIds.join("+")}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new CrossSubjectGenerationError(reasons.length ? reasons : ["no compatible candidate pair could be generated"]);
}
