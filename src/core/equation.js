/**
 * Canonical equation entities and their graph projections.
 *
 * An equation exists independently of whether the numerical solver can consume it.
 * Solver-capable equations are projected into the relation graph; all equations
 * remain available to taxonomy, derivations, and reference resolution.
 */
import { defineRelation } from "./relation_builder.js";
import { auditEquationEntity } from "../cas/units/dimensional_analysis.js";

export function defineEquation(spec = {}, options = {}) {
  const { id, name, canonicalTex } = spec;
  if (typeof id !== "string" || !id.trim()) throw new Error("Equation requires a non-empty globally unique id.");
  if (typeof name !== "string" || !name.trim()) throw new Error(`Equation [${id}] requires a non-empty name.`);
  if (typeof canonicalTex !== "string" || !canonicalTex.trim()) throw new Error(`Equation [${id}] requires canonicalTex.`);

  const solverSpec = spec.solver || ((spec.formula || spec.baseFormula) ? spec : null);
  const derivation = spec.derivation ?? null;
  const kind = typeof spec.kind === "string" && spec.kind.trim() ? spec.kind : "principle";

  if (solverSpec) {
    const relationSpec = {
      ...spec, ...solverSpec, id, name, canonicalTex,
      formula: solverSpec.formula || solverSpec.baseFormula,
      derivation
    };
    delete relationSpec.solver;
    const compiled = defineRelation(relationSpec, options);
    const relations = Array.isArray(compiled) ? compiled : [compiled];
    const entities = relations.map(relation => Object.freeze({
      ...relation, kind, mastery: spec.mastery ?? true, solverCapable: true,
      ...(derivation ? { derivation } : {})
    }));
    return Array.isArray(compiled) ? Object.freeze(entities) : entities[0];
  }

  const classification = spec.classification || "universal";
  return Object.freeze({
    id, name, canonicalTex, kind, mastery: spec.mastery === true,
    solverCapable: false,
    classification,
    ...(spec.requiredUnits ? { unitContract: Object.freeze({ strict: true, units: spec.requiredUnits }) } : {}),
    ...(derivation ? { derivation } : {}),
    ...(spec.provenance ? { provenance: spec.provenance } : {})
  });
}

/**
 * Attach the authoritative dimensional audit and fail closed for strict
 * solver contracts whose base equation or any system variant is not auditable.
 * Equations remain in the canonical inventory; only their solver projection is
 * excluded, with a machine-readable reason.
 */
export function applyDimensionalSolverAdmission(equation, varsDb = {}) {
  const dimensionalAudit = auditEquationEntity(equation, varsDb);
  const variants = Object.entries(equation.variants || {});
  const hasStrictContract = equation.requiredUnits != null ||
    equation.unitContract?.strict === true ||
    variants.some(([, variant]) =>
      variant.requiredUnits != null || variant.unitContract?.strict === true
    );

  if (!hasStrictContract) {
    return Object.freeze({ ...equation, dimensionalAudit });
  }

  const failures = [];
  const baseUnitMap = equation.requiredUnits ??
    (equation.unitContract?.strict ? equation.unitContract.units : null);
  if (baseUnitMap && Object.keys(baseUnitMap).length === 0) {
    failures.push({ scope: "base", status: "unknown", reason: "Strict unit contract is empty." });
  } else if (equation.unitContract?.strict && !baseUnitMap) {
    failures.push({ scope: "base", status: "unknown", reason: "Strict unit contract has no unit map." });
  }
  if (dimensionalAudit.base.status !== "consistent") {
    failures.push({
      scope: "base",
      status: dimensionalAudit.base.status,
      reason: dimensionalAudit.base.reason ||
        dimensionalAudit.base.errors?.join("; ") ||
        dimensionalAudit.base.unresolved?.join(", ") ||
        "Base equation dimensional audit did not pass."
    });
  }

  for (const [system, variant] of variants) {
    const unitMap = variant.requiredUnits ??
      (variant.unitContract?.strict ? variant.unitContract.units : null);
    if (unitMap && Object.keys(unitMap).length === 0) {
      failures.push({ scope: system, status: "unknown", reason: "Strict variant unit contract is empty." });
    } else if (variant.unitContract?.strict && !unitMap) {
      failures.push({ scope: system, status: "unknown", reason: "Strict variant unit contract has no unit map." });
    }
    const audit = dimensionalAudit.variants[system];
    if (!audit || audit.status !== "consistent") {
      failures.push({
        scope: system,
        status: audit?.status || "unknown",
        reason: audit?.reason || audit?.errors?.join("; ") ||
          audit?.unresolved?.join(", ") ||
          "System variant dimensional audit did not pass."
      });
    }
  }

  const excluded = failures.length > 0;
  return Object.freeze({
    ...equation,
    dimensionalAudit,
    ...(equation.requiredUnits && !equation.unitContract
      ? { unitContract: Object.freeze({ strict: true, units: equation.requiredUnits }) }
      : {}),
    solverCapable: equation.solverCapable !== false && !excluded,
    ...(excluded ? {
      solverExclusion: Object.freeze({
        code: "STRICT_DIMENSIONAL_AUDIT_FAILED",
        message: "Strict dimensional contract is not fully consistent across the base equation and system variants.",
        failures: Object.freeze(failures.map(failure => Object.freeze(failure)))
      })
    } : {})
  });
}

export function isSolverEquation(equation) {
  return Boolean(equation && equation.solverCapable !== false &&
    typeof equation.baseFormula === "string" && Array.isArray(equation.nodes));
}

export function getSolverRelations(equations = [], varsDb = null) {
  const relations = [];
  for (const equation of Array.isArray(equations) ? equations : []) {
    if (Array.isArray(equation)) {
      relations.push(...getSolverRelations(equation, varsDb));
      continue;
    }
    if (!equation) continue;
    const admitted = varsDb
      ? applyDimensionalSolverAdmission(equation, varsDb)
      : equation;
    if (isSolverEquation(admitted)) relations.push(admitted);
  }
  return Object.freeze(relations);
}

function derivationNodes(derivation) {
  if (!derivation || typeof derivation !== "object") return [];
  if (Array.isArray(derivation.nodes)) return derivation.nodes;
  if (Array.isArray(derivation.steps)) return derivation.steps.map((step, index) => ({
    ...step, id: step.id || `step_${index + 1}`
  }));
  return [];
}

function derivationEdges(derivation, nodes) {
  if (Array.isArray(derivation?.edges)) return derivation.edges;
  if (!Array.isArray(derivation?.steps)) return [];
  return nodes.slice(1).map((node, index) => ({
    from: nodes[index].id, to: node.id, operation: "continues"
  }));
}

/** Validate equation identities and all derivation graph references in one topic. */
export function validateEquationDerivations(equations = []) {
  if (!Array.isArray(equations)) throw new TypeError("equations must be an array.");
  const byId = new Map();
  for (const equation of equations) {
    if (!equation || typeof equation.id !== "string" || !equation.id.trim()) {
      throw new Error("Equation inventory contains an entry without a valid id.");
    }
    if (byId.has(equation.id)) throw new Error(`Duplicate equation id [${equation.id}] in one topic.`);
    if (typeof equation.name !== "string" || !equation.name.trim() ||
        typeof equation.canonicalTex !== "string" || !equation.canonicalTex.trim()) {
      throw new Error(`Equation [${equation.id}] requires name and canonicalTex.`);
    }
    byId.set(equation.id, equation);
  }

  function validateDerivation(ownerId, derivation) {
    if (!derivation) return;
    const nodes = derivationNodes(derivation);
    if (!nodes.length) throw new Error(`Derivation on equation [${ownerId}] requires nodes.`);
    const nodeIds = new Set();
    for (const node of nodes) {
      if (!node || typeof node.id !== "string" || !node.id.trim()) {
        throw new Error(`Derivation on equation [${ownerId}] has a node without an id.`);
      }
      if (nodeIds.has(node.id)) throw new Error(`Derivation on equation [${ownerId}] has duplicate node [${node.id}].`);
      nodeIds.add(node.id);
      if (typeof node.equationId !== "string" || !byId.has(node.equationId)) {
        throw new Error(`Derivation on equation [${ownerId}] references missing equation [${node.equationId}].`);
      }
    }

    const edges = derivationEdges(derivation, nodes);
    const indegree = new Map(nodes.map(node => [node.id, 0]));
    const outgoing = new Map(nodes.map(node => [node.id, []]));
    for (const edge of edges) {
      if (!edge || !nodeIds.has(edge.from) || !nodeIds.has(edge.to) || edge.from === edge.to) {
        throw new Error(`Derivation on equation [${ownerId}] has an invalid edge.`);
      }
      outgoing.get(edge.from).push(edge.to);
      indegree.set(edge.to, indegree.get(edge.to) + 1);
    }
    const queue = nodes.filter(node => indegree.get(node.id) === 0).map(node => node.id);
    let visited = 0;
    while (queue.length) {
      const id = queue.shift();
      visited++;
      for (const next of outgoing.get(id)) {
        indegree.set(next, indegree.get(next) - 1);
        if (indegree.get(next) === 0) queue.push(next);
      }
    }
    if (visited !== nodes.length) throw new Error(`Derivation on equation [${ownerId}] contains a cycle.`);
  }

  for (const equation of equations) {
    validateDerivation(equation.id, equation.derivation);
    for (const [system, variant] of Object.entries(equation.variants || {})) {
      if (variant?.derivation) validateDerivation(`${equation.id}[${system}]`, variant.derivation);
    }
  }
  return true;
}

export function getDerivationGraph(derivation = {}) {
  const nodes = derivationNodes(derivation);
  const edges = derivationEdges(derivation, nodes);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const indegree = new Map(nodes.map(node => [node.id, 0]));
  const outgoing = new Map(nodes.map(node => [node.id, []]));
  for (const edge of edges) {
    if (!byId.has(edge.from) || !byId.has(edge.to)) continue;
    outgoing.get(edge.from).push(edge.to);
    indegree.set(edge.to, indegree.get(edge.to) + 1);
  }
  const queue = nodes.filter(node => indegree.get(node.id) === 0).map(node => node.id);
  const ordered = [];
  while (queue.length) {
    const id = queue.shift();
    ordered.push(byId.get(id));
    for (const next of outgoing.get(id)) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  if (ordered.length !== nodes.length) throw new Error("Cannot render a cyclic equation derivation graph.");
  return { nodes: ordered, edges, byId };
}
