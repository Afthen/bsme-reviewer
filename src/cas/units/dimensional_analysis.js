/**
 * Dimensional inference for canonical equation ASTs.
 *
 * This audit reasons from registered units and the formula tree; it does not
 * evaluate magnitudes or infer units from empirical coefficient values.
 */
import { parseMathAST, getAstIdentifiers } from "../ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "../algebra.js";
import { getUnitAtomBag, isDimEqual, areQuantityKindsCompatible } from "./definitions.js";

const ZERO = Object.freeze({});

function mergeDimensions(a = {}, b = {}, sign = 1) {
  const out = { ...a };
  for (const [key, exponent] of Object.entries(b)) {
    const value = (out[key] || 0) + sign * exponent;
    if (Math.abs(value) < 1e-12) delete out[key];
    else out[key] = value;
  }
  return out;
}

function scaleDimensions(a = {}, factor = 1) {
  return Object.fromEntries(Object.entries(a)
    .map(([key, exponent]) => [key, exponent * factor])
    .filter(([, exponent]) => Math.abs(exponent) >= 1e-12));
}

// Plane angle, count, and percentage are named semantic quantities but
// dimensionless in physical dimensional algebra. Their quantity kinds remain
// available from the unit registry for unit-selection and conversion checks.
function physicalDimensions(map = ZERO) {
  const projected = { ...map };
  delete projected.Ang;
  delete projected.C;
  delete projected.Pct;
  return projected;
}

function sameDimensions(a, b) {
  return isDimEqual(physicalDimensions(a || ZERO), physicalDimensions(b || ZERO));
}

function selectedUnitFor(token, canonicalKey, varsDb, unitOverrides) {
  return unitOverrides?.[token] || unitOverrides?.[canonicalKey] ||
    varsDb[canonicalKey]?.unit || varsDb[token]?.unit || "";
}

function validateSelectedUnit(token, varsDb, unitOverrides) {
  const canonicalKey = resolveCanonicalKey(token, varsDb);
  const meta = varsDb[canonicalKey] || varsDb[token] || {};
  const selectedUnit = selectedUnitFor(token, canonicalKey, varsDb, unitOverrides);
  const declaredUnit = meta.unit;
  if (!selectedUnit || !declaredUnit) {
    return { status: "unknown", message: `Variable "${token}" has no complete declared/selected unit contract.` };
  }

  const selected = getUnitAtomBag(selectedUnit, meta.dimension);
  const declared = getUnitAtomBag(declaredUnit, meta.dimension);
  if (selected.isUnknown || declared.isUnknown) {
    return { status: "unknown", message: `Variable "${token}" uses an unregistered unit (${selected.isUnknown ? selectedUnit : declaredUnit}).` };
  }
  if (!sameDimensions(selected.dimMap, declared.dimMap)) {
    return { status: "mismatch", message: `Variable "${token}" selected unit "${selectedUnit}" is dimensionally incompatible with declared unit "${declaredUnit}".` };
  }
  if ((selected.kind === "point") !== (declared.kind === "point") ||
      (selected.kind === "delta") !== (declared.kind === "delta") ||
      !areQuantityKindsCompatible(selected.quantityKind, declared.quantityKind)) {
    return { status: "mismatch", message: `Variable "${token}" selected unit "${selectedUnit}" changes the declared quantity kind of "${declaredUnit}".` };
  }
  return { status: "consistent" };
}

function inferNode(node, varsDb, unitOverrides, state) {
  if (!node) return null;
  if (node.type === "num") return {};
  if (node.type === "group") return inferNode(node.expr, varsDb, unitOverrides, state);
  if (node.type === "id") {
    if (["pi", "e"].includes(node.name)) return {};
    const canonicalKey = resolveCanonicalKey(node.name, varsDb);
    const meta = varsDb[canonicalKey] || varsDb[node.name] || {};
    const unit = selectedUnitFor(node.name, canonicalKey, varsDb, unitOverrides);
    if (!unit) {
      state.unknown.add(node.name);
      return null;
    }
    const bag = getUnitAtomBag(unit, meta.dimension);
    if (bag.isUnknown) {
      state.unknown.add(node.name);
      return null;
    }
    return physicalDimensions(bag.dimMap);
  }
  if (node.type === "binary") {
    const left = inferNode(node.left, varsDb, unitOverrides, state);
    const right = inferNode(node.right, varsDb, unitOverrides, state);
    if (!left || !right) return null;
    if (node.op === "+" || node.op === "-") {
      if (!sameDimensions(left, right)) {
        state.errors.push(`Cannot ${node.op === "+" ? "add" : "subtract"} unlike dimensions`);
        return null;
      }
      return left;
    }
    if (node.op === "*" || node.op === "/") {
      return mergeDimensions(left, right, node.op === "*" ? 1 : -1);
    }
    if (node.op === "^") {
      if (Object.keys(right).length) {
        state.errors.push("Dimensional exponents must be dimensionless");
        return null;
      }
      const exponent = Number(node.right?.val);
      if (!Number.isFinite(exponent)) {
        state.unknown.add("non-literal exponent");
        return null;
      }
      return scaleDimensions(left, exponent);
    }
  }
  if (node.type === "call") {
    const arg = inferNode(node.arg, varsDb, unitOverrides, state);
    if (!arg) return null;
    if (node.fn === "sqrt") return scaleDimensions(arg, 0.5);
    if (["sin", "cos", "tan"].includes(node.fn)) {
      const keys = Object.keys(arg);
      if (keys.length && !(keys.length === 1 && keys[0] === "Ang" && arg.Ang === 1)) {
        state.errors.push(`${node.fn} requires an angle or dimensionless argument`);
        return null;
      }
      return {};
    }
    if (["exp", "log"].includes(node.fn)) {
      if (Object.keys(arg).length) {
        state.errors.push(`${node.fn} requires a dimensionless argument`);
        return null;
      }
      return {};
    }
  }
  state.unknown.add(node.type || "unsupported AST node");
  return null;
}

/** Audit an expression AST against its declared target and active unit frame. */
export function auditExpressionDimensions(exprOrAst, targetVar, varsDb = {}, unitOverrides = null, targetUnitOverride = null) {
  const ast = typeof exprOrAst === "string" ? parseMathAST(exprOrAst) : exprOrAst;
  if (!ast) return Object.freeze({ status: "unknown", reason: "Expression could not be parsed." });

  const canonicalTarget = resolveCanonicalKey(targetVar, varsDb);
  const targetMeta = varsDb[canonicalTarget] || varsDb[targetVar] || {};
  const targetUnit = targetUnitOverride || selectedUnitFor(targetVar, canonicalTarget, varsDb, unitOverrides);
  if (!targetUnit) {
    return Object.freeze({ status: "unknown", output: canonicalTarget, reason: "Output has no declared/selected unit." });
  }

  const outputBag = getUnitAtomBag(targetUnit, targetMeta.dimension);
  if (outputBag.isUnknown) {
    return Object.freeze({ status: "unknown", output: canonicalTarget, outputUnit: targetUnit, reason: "Output unit is not registered." });
  }

  const state = { unknown: new Set(), errors: [] };
  const tokens = new Set([
    ...getAstIdentifiers(ast).filter(token => !isReservedMathToken(token)),
    canonicalTarget
  ]);
  for (const token of tokens) {
    const result = validateSelectedUnit(token, varsDb, unitOverrides);
    if (result.status === "mismatch") state.errors.push(result.message);
    else if (result.status === "unknown") state.unknown.add(token);
  }

  const inferred = inferNode(ast, varsDb, unitOverrides, state);
  if (!inferred || state.errors.length || state.unknown.size) {
    return Object.freeze({
      status: state.errors.length ? "mismatch" : "unknown",
      output: canonicalTarget,
      outputUnit: targetUnit,
      errors: Object.freeze([...state.errors]),
      unresolved: Object.freeze([...state.unknown])
    });
  }

  const consistent = sameDimensions(inferred, outputBag.dimMap);
  return Object.freeze({
    status: consistent ? "consistent" : "mismatch",
    output: canonicalTarget,
    outputUnit: targetUnit,
    inferredDimension: Object.freeze(inferred),
    declaredDimension: Object.freeze({ ...outputBag.dimMap }),
    ...(consistent ? {} : { reason: "Right-hand side and output dimensions differ." })
  });
}

/** Infer and compare the RHS dimension against the declared LHS quantity. */
export function auditEquationDimensions(formula, varsDb = {}, requiredUnits = null) {
  if (typeof formula !== "string" || !formula.includes("=")) {
    return Object.freeze({ status: "unknown", reason: "Equation has no auditable equality formula." });
  }
  const separator = formula.indexOf("=");
  const lhs = parseMathAST(formula.slice(0, separator).trim());
  const rhs = parseMathAST(formula.slice(separator + 1).trim());
  if (!lhs || lhs.type !== "id" || !rhs) {
    return Object.freeze({ status: "unknown", reason: "Audit requires a single declared output variable." });
  }
  const overrides = requiredUnits || null;
  return auditExpressionDimensions(rhs, lhs.name, varsDb, overrides,
    overrides?.[resolveCanonicalKey(lhs.name, varsDb)] || overrides?.[lhs.name] || null);
}

/** Audit canonical equations and every system variant as one equation identity. */
export function auditEquationEntity(equation, varsDb = {}) {
  const baseUnits = equation.requiredUnits ||
    (equation.unitContract?.strict ? equation.unitContract.units : null);
  const base = auditEquationDimensions(equation.baseFormula, varsDb, baseUnits);
  const variants = {};
  for (const [system, variant] of Object.entries(equation.variants || {})) {
    const variantUnits = variant.requiredUnits ||
      (variant.unitContract?.strict ? variant.unitContract.units : null) ||
      baseUnits;
    variants[system] = auditEquationDimensions(
      variant.baseFormula || variant.formula,
      varsDb,
      variantUnits
    );
  }
  return Object.freeze({ base, variants: Object.freeze(variants) });
}
