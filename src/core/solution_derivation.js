/**
 * Compose the symbolic application layer from an authored canonical equation
 * derivation graph. Numeric substitution is delegated to the existing
 * learner-knowledge projection and aligned derivation renderer.
 */
import {
  parseMathAST, astToExprStr, astHasVariable, countVariableOccurrences,
  getAstIdentifiers, unwrapGroup
} from "../cas/ast.js";
import { astToLatex } from "../cas/latex.js";
import { isolateVariable, resolveCanonicalKey } from "../cas/algebra.js";
import { getDerivationGraph } from "./equation.js";

function activeEquation(equation, system) {
  if (!equation) return null;
  const variant = equation.variants?.[system?.sys];
  return variant ? { ...equation, ...variant } : equation;
}

function equationParts(equation) {
  const formula = equation?.baseFormula || equation?.formula || "";
  const separator = formula.indexOf("=");
  if (separator <= 0 || formula.indexOf("=", separator + 1) >= 0) return null;
  const lhs = parseMathAST(formula.slice(0, separator).trim());
  const rhs = parseMathAST(formula.slice(separator + 1).trim());
  const output = unwrapGroup(lhs);
  if (!lhs || !rhs || output?.type !== "id" || astHasVariable(rhs, output.name)) return null;
  return { lhs, rhs, outputVar: output.name };
}

/** Simultaneous identifier substitution; replacement trees are not re-walked. */
function substituteIdentifier(node, identifier, replacement) {
  if (!node) return null;
  if (node.type === "id") {
    return node.name === identifier
      ? { type: "group", expr: structuredCloneAst(replacement) }
      : { ...node };
  }
  if (node.type === "group") {
    return { type: "group", expr: substituteIdentifier(node.expr, identifier, replacement) };
  }
  if (node.type === "call") {
    return { type: "call", fn: node.fn, arg: substituteIdentifier(node.arg, identifier, replacement) };
  }
  if (node.type === "binary") {
    return {
      type: "binary",
      op: node.op,
      left: substituteIdentifier(node.left, identifier, replacement),
      right: substituteIdentifier(node.right, identifier, replacement)
    };
  }
  return { ...node };
}

function structuredCloneAst(node) {
  if (!node) return null;
  if (node.type === "group") return { type: "group", expr: structuredCloneAst(node.expr) };
  if (node.type === "call") return { type: "call", fn: node.fn, arg: structuredCloneAst(node.arg) };
  if (node.type === "binary") {
    return {
      type: "binary",
      op: node.op,
      left: structuredCloneAst(node.left),
      right: structuredCloneAst(node.right)
    };
  }
  return { ...node };
}

function unitRequirements(equation) {
  return equation?.requiredUnits || equation?.unitContract?.units || {};
}

function mergeUnitRequirements(target, source) {
  for (const [key, unit] of Object.entries(source || {})) {
    if (target[key] && target[key] !== unit) return false;
    target[key] = unit;
  }
  return true;
}

/**
 * Build Principle → Application → Instance layers for a numerical solver step.
 *
 * Application composition is intentionally limited to direct symbolic
 * substitutions represented by the authored derivation DAG. Edges requiring
 * cancellation or algebraic rearrangement fail closed to the legacy display.
 */
export function buildSolutionDerivationLayers({
  step,
  derivation = step?.derivation,
  equations = [],
  relations = [],
  system = {},
  varsDb = {},
  knownVariables = []
} = {}) {
  if (!step?.targetVar || !derivation || !Array.isArray(equations)) return null;

  const graph = getDerivationGraph(derivation);
  if (!graph.nodes.length || !graph.edges.length) return null;

  const inventory = new Map();
  for (const equation of [...equations, ...relations]) {
    if (equation?.id && !inventory.has(equation.id)) inventory.set(equation.id, equation);
  }

  const targetIds = new Set([step.eqId, step.id, step.masteryId].filter(Boolean));
  const targetNode = graph.nodes.find(node => targetIds.has(node.equationId));
  if (!targetNode) return null;

  const knownValues = knownVariables instanceof Set || Array.isArray(knownVariables)
    ? [...knownVariables]
    : [];
  const learnerKnown = new Set(knownValues
    .map(key => resolveCanonicalKey(key, varsDb))
    .filter(Boolean));

  const composed = new Map();
  const requiredUnits = {};
  if (!mergeUnitRequirements(requiredUnits, unitRequirements(step))) return null;

  for (const node of graph.nodes) {
    const isTarget = node.id === targetNode.id;
    const sourceEquation = isTarget
      ? step
      : activeEquation(inventory.get(node.equationId), system);
    const parts = equationParts(sourceEquation);
    if (!parts) return null;
    const outputIsLearnerKnown = !isTarget &&
      learnerKnown.has(resolveCanonicalKey(parts.outputVar, varsDb));
    if (!isTarget && !outputIsLearnerKnown &&
        !mergeUnitRequirements(requiredUnits, unitRequirements(sourceEquation))) return null;

    let lhs = parts.lhs;
    let rhs = parts.rhs;
    const incoming = graph.edges.filter(edge => edge.to === node.id);

    // A demonstrated parent output is a leaf in the learner's current
    // derivation frontier. Its own source equation is not expanded here.
    if (outputIsLearnerKnown) {
      composed.set(node.id, { lhs, rhs, outputVar: parts.outputVar });
      continue;
    }

    for (const edge of incoming) {
      const parent = composed.get(edge.from);
      if (!parent) return null;
      const occurrences =
        countVariableOccurrences(lhs, parent.outputVar) +
        countVariableOccurrences(rhs, parent.outputVar);
      // Some authored edges describe cancellation or rearrangement. Those
      // operations are not inferred from prose; only explicit substitutions
      // are composed here.
      if (occurrences === 0) return null;

      // Preserve already-known parent outputs as symbolic leaves. Only
      // unresolved parent outputs are recursively substituted.
      if (learnerKnown.has(resolveCanonicalKey(parent.outputVar, varsDb))) continue;
      lhs = substituteIdentifier(lhs, parent.outputVar, parent.rhs);
      rhs = substituteIdentifier(rhs, parent.outputVar, parent.rhs);
    }

    const output = unwrapGroup(lhs);
    if (output?.type !== "id" || astHasVariable(rhs, output.name)) return null;
    composed.set(node.id, { lhs, rhs, outputVar: output.name });
    if (isTarget && incoming.length === 0) return null;
  }

  const application = composed.get(targetNode.id);
  if (!application) return null;

  const applicationFormula = `${astToExprStr(application.lhs)} = ${astToExprStr(application.rhs)}`;
  const applicationTex = `${astToLatex(application.lhs, null, varsDb)} = ${astToLatex(application.rhs, null, varsDb)}`;
  const originalFormula = step.baseFormula || step.formula || "";
  if (!applicationFormula || applicationFormula === originalFormula) return null;

  const isolated = isolateVariable(applicationFormula, step.targetVar, varsDb);
  if (!isolated.success || !isolated.isolatedRhs) return null;

  const instanceStep = {
    ...step,
    baseFormula: applicationFormula,
    canonicalTex: applicationTex,
    rhsExpr: isolated.isolatedRhs,
    equationTex: isolated.texEquation,
    requiredUnits: Object.keys(requiredUnits).length ? requiredUnits : (step.requiredUnits || null),
    // The target may be ground truth in the full system, but it is not learner
    // knowledge until it is a given or correctly answered intermediate.
    suppressTargetResultUntilKnown: true,
    nodes: [...new Set(getAstIdentifiers(application.rhs).concat(getAstIdentifiers(application.lhs)))]
  };

  const principleParts = equationParts(step);
  const principleTex = step.canonicalTex || (principleParts
    ? `${astToLatex(principleParts.lhs, null, varsDb)} = ${astToLatex(principleParts.rhs, null, varsDb)}`
    : "");
  if (!principleTex) return null;

  return {
    principleTex,
    principleDescription: typeof step.principle === "string" ? step.principle : "",
    applicationTex,
    applicationDescription: typeof step.application === "string" ? step.application : "",
    applicationFormula,
    instanceStep
  };
}
