/**
 * One authoritative dimensional-admission decision for solver relations.
 *
 * Non-strict legacy relations remain eligible under their existing contract.
 * A declared strict unit contract must be complete and dimensionally valid
 * for every strict base/variant formula before the equation can enter a graph.
 */
import { parseMathAST, getAstIdentifiers } from "../cas/ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "../cas/algebra.js";
import { auditEquationDimensions } from "../cas/units/dimensional_analysis.js";

function strictUnitsFor(equation, variant = null) {
  if (variant?.requiredUnits) return variant.requiredUnits;
  if (variant?.unitContract?.strict) return variant.unitContract.units || null;
  if (equation.requiredUnits) return equation.requiredUnits;
  if (equation.unitContract?.strict) return equation.unitContract.units || null;
  return null;
}

function isStrictEquation(equation) {
  return Boolean(
    equation?.requiredUnits ||
    equation?.unitContract?.strict ||
    Object.values(equation?.variants || {}).some(variant =>
      variant?.requiredUnits || variant?.unitContract?.strict
    )
  );
}

function auditStrictSurface(equation, formula, units, varsDb, surface) {
  if (!units || typeof units !== "object" || Array.isArray(units)) {
    return { status: "unknown", surface, reason: "Strict unit contract is missing its unit map." };
  }
  if (typeof formula !== "string" || !formula.includes("=")) {
    return { status: "unknown", surface, reason: "Strict equation surface has no auditable equality formula." };
  }

  const separator = formula.indexOf("=");
  const lhs = parseMathAST(formula.slice(0, separator).trim());
  const rhs = parseMathAST(formula.slice(separator + 1).trim());
  if (!lhs || lhs.type !== "id" || !rhs) {
    return { status: "unknown", surface, reason: "Strict equation surface requires one declared output and a parseable RHS." };
  }

  const requiredTokens = new Set([
    lhs.name,
    ...getAstIdentifiers(rhs).filter(token => !isReservedMathToken(token))
  ]);
  const missing = [];
  for (const token of requiredTokens) {
    const canonical = resolveCanonicalKey(token, varsDb);
    if (!Object.hasOwn(units, token) && !Object.hasOwn(units, canonical)) {
      missing.push(token);
    }
  }
  if (missing.length) {
    return {
      status: "unknown",
      surface,
      missingUnits: Object.freeze(missing.sort()),
      reason: `Strict unit contract omits required token(s): ${missing.sort().join(", ")}.`
    };
  }

  const result = auditEquationDimensions(formula, varsDb, units);
  return Object.freeze({ ...result, surface });
}

/** Return the single auditable decision used by topic loading, generation, and solving. */
export function getSolverAdmission(equation, varsDb = {}) {
  if (!equation || equation.solverCapable === false ||
      typeof equation.baseFormula !== "string" || !Array.isArray(equation.nodes)) {
    return Object.freeze({
      admitted: false,
      strict: isStrictEquation(equation),
      reason: equation?.solverAdmission?.reason || "Equation is not solver-capable by definition.",
      audits: Object.freeze([])
    });
  }

  if (!isStrictEquation(equation)) {
    return Object.freeze({
      admitted: true,
      strict: false,
      reason: null,
      audits: Object.freeze([])
    });
  }

  const audits = [];
  const baseUnits = strictUnitsFor(equation);
  if (baseUnits) {
    audits.push(auditStrictSurface(equation, equation.baseFormula, baseUnits, varsDb, "base"));
  }

  for (const [system, variant] of Object.entries(equation.variants || {})) {
    const units = strictUnitsFor(equation, variant);
    if (!units) continue;
    audits.push(auditStrictSurface(
      equation,
      variant.baseFormula || variant.formula,
      units,
      varsDb,
      system
    ));
  }

  const failed = audits.filter(audit => audit.status !== "consistent");
  return Object.freeze({
    admitted: failed.length === 0 && audits.length > 0,
    strict: true,
    reason: failed.length
      ? failed.map(audit => `${audit.surface}: ${audit.reason || audit.status}`).join("; ")
      : audits.length === 0 ? "Strict contract has no auditable formula surface." : null,
    audits: Object.freeze(audits)
  });
}

/** Attach an inspectable admission record without changing canonical equation identity. */
export function applySolverAdmission(equations = [], varsDb = {}) {
  return Object.freeze((Array.isArray(equations) ? equations : []).map(equation => {
    if (Array.isArray(equation)) return applySolverAdmission(equation, varsDb);
    if (!equation || typeof equation !== "object" || !Array.isArray(equation.nodes)) return equation;
    const admission = getSolverAdmission(equation, varsDb);
    return Object.freeze({
      ...equation,
      solverCapable: equation.solverCapable !== false && admission.admitted,
      solverAdmission: admission
    });
  }));
}
