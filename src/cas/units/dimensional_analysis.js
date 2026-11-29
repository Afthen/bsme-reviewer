/**
 * Dimensional inference for canonical equation ASTs.
 *
 * This audit reasons from registered units and the formula tree; it does not
 * evaluate magnitudes or infer units from empirical coefficient values.
 */
import { parseMathAST } from "../ast.js";
import { getUnitAtomBag, isDimEqual } from "./definitions.js";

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

function sameDimensions(a, b) {
  return isDimEqual(a || ZERO, b || ZERO);
}

function inferNode(node, varsDb, requiredUnits, state) {
  if (!node) return null;
  if (node.type === "num") return {};
  if (node.type === "group") return inferNode(node.expr, varsDb, requiredUnits, state);
  if (node.type === "id") {
    if (["pi", "e"].includes(node.name)) return {};
    const meta = varsDb[node.name] || {};
    const unit = requiredUnits?.[node.name] || meta.unit;
    if (!unit) {
      state.unknown.add(node.name);
      return null;
    }
    const bag = getUnitAtomBag(unit, meta.dimension);
    if (bag.isUnknown) {
      state.unknown.add(node.name);
      return null;
    }
    return bag.dimMap;
  }
  if (node.type === "binary") {
    const left = inferNode(node.left, varsDb, requiredUnits, state);
    const right = inferNode(node.right, varsDb, requiredUnits, state);
    if (!left || !right) return null;
    if (node.op === "+" || node.op === "-") {
      if (!sameDimensions(left, right)) {
        state.errors.push(`Cannot ${node.op === "+" ? "add" : "subtract"} unlike dimensions`);
        return null;
      }
      return left;
    }
    if (node.op === "*" || node.op === "/") {
      // Radians retain a quantity kind, but SI treats plane angle as
      // dimensionless in products such as work = torque * angle.
      const physical = map => {
        const projected = { ...map };
        delete projected.Ang;
        return projected;
      };
      return mergeDimensions(physical(left), physical(right), node.op === "*" ? 1 : -1);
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
    const arg = inferNode(node.arg, varsDb, requiredUnits, state);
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
  const outputMeta = varsDb[lhs.name] || {};
  const outputUnit = requiredUnits?.[lhs.name] || outputMeta.unit;
  if (!outputUnit) {
    return Object.freeze({ status: "unknown", output: lhs.name, reason: "Output has no declared unit." });
  }
  const outputBag = getUnitAtomBag(outputUnit, outputMeta.dimension);
  if (outputBag.isUnknown) {
    return Object.freeze({ status: "unknown", output: lhs.name, outputUnit, reason: "Output unit is not registered." });
  }

  const state = { unknown: new Set(), errors: [] };
  const inferred = inferNode(rhs, varsDb, requiredUnits, state);
  if (!inferred) {
    return Object.freeze({
      status: state.errors.length ? "mismatch" : "unknown",
      output: lhs.name,
      outputUnit,
      errors: Object.freeze([...state.errors]),
      unresolved: Object.freeze([...state.unknown])
    });
  }
  const consistent = sameDimensions(inferred, outputBag.dimMap);
  return Object.freeze({
    status: consistent ? "consistent" : "mismatch",
    output: lhs.name,
    outputUnit,
    inferredDimension: Object.freeze(inferred),
    declaredDimension: Object.freeze({ ...outputBag.dimMap }),
    ...(consistent ? {} : { reason: "Right-hand side and output dimensions differ." })
  });
}

/** Audit canonical equations and every system variant as one equation identity. */
export function auditEquationEntity(equation, varsDb = {}) {
  const base = auditEquationDimensions(
    equation.baseFormula,
    varsDb,
    equation.requiredUnits || null
  );
  const variants = {};
  for (const [system, variant] of Object.entries(equation.variants || {})) {
    variants[system] = auditEquationDimensions(
      variant.baseFormula || variant.formula,
      varsDb,
      variant.requiredUnits || equation.requiredUnits || null
    );
  }
  return Object.freeze({ base, variants: Object.freeze(variants) });
}
