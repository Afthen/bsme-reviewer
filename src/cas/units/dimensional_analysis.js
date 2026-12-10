/**
 * Dimensional inference for canonical equation ASTs and runtime expressions.
 *
 * This audit reasons from registered units and formula trees; it does not
 * evaluate magnitudes or infer units from empirical coefficient values.
 */
import { parseMathAST } from "../ast.js";
import { resolveCanonicalKey } from "../algebra.js";
import { getUnitAtomBag, getUnitKind, isDimEqual } from "./definitions.js";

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

function canonicalMeta(token, varsDb) {
  const key = resolveCanonicalKey(token, varsDb);
  return { key, meta: varsDb[key] || varsDb[token] || {} };
}

function unitFor(token, key, meta, requiredUnits, activeUnits) {
  return requiredUnits?.[key] || requiredUnits?.[token] ||
    activeUnits?.[key] || activeUnits?.[token] || meta.unit || "";
}

function inferNode(node, varsDb, requiredUnits, activeUnits, state) {
  if (!node) return null;
  if (node.type === "num") return {};
  if (node.type === "group") return inferNode(node.expr, varsDb, requiredUnits, activeUnits, state);
  if (node.type === "id") {
    if (["pi", "e"].includes(node.name)) return {};
    const { key, meta } = canonicalMeta(node.name, varsDb);
    const unit = unitFor(node.name, key, meta, requiredUnits, activeUnits);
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
    const left = inferNode(node.left, varsDb, requiredUnits, activeUnits, state);
    const right = inferNode(node.right, varsDb, requiredUnits, activeUnits, state);
    if (!left || !right) return null;
    if (node.op === "+" || node.op === "-") {
      if (!sameDimensions(left, right)) {
        state.errors.push(`Cannot ${node.op === "+" ? "add" : "subtract"} unlike dimensions`);
        return null;
      }
      return left;
    }
    if (node.op === "*" || node.op === "/") {
      // Plane angle remains a named quantity but is dimensionless in SI products.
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
    const arg = inferNode(node.arg, varsDb, requiredUnits, activeUnits, state);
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

function inferTemperatureState(node, varsDb, requiredUnits, activeUnits, state) {
  const none = () => "none";
  if (!node || node.type === "num") return none();
  if (node.type === "group") return inferTemperatureState(node.expr, varsDb, requiredUnits, activeUnits, state);
  if (node.type === "id") {
    if (["pi", "e"].includes(node.name)) return none();
    const { key, meta } = canonicalMeta(node.name, varsDb);
    const unit = unitFor(node.name, key, meta, requiredUnits, activeUnits);
    if (!unit) return none();
    const kind = getUnitKind(unit, meta.dimension);
    return kind === "point" || kind === "delta" ? kind : "none";
  }
  if (node.type === "call") {
    const arg = inferTemperatureState(node.arg, varsDb, requiredUnits, activeUnits, state);
    if (arg === "point" || arg === "delta") {
      state.errors.push(`${node.fn} cannot operate on an absolute temperature or temperature interval`);
    }
    return "none";
  }
  if (node.type !== "binary") return none();

  const left = inferTemperatureState(node.left, varsDb, requiredUnits, activeUnits, state);
  const right = inferTemperatureState(node.right, varsDb, requiredUnits, activeUnits, state);
  if (node.op === "+" || node.op === "-") {
    if (left === "point" && right === "point") {
      if (node.op === "+") {
        state.errors.push("Absolute temperatures cannot be added");
        return "none";
      }
      return "delta";
    }
    if (left === "point" && right === "delta") return "point";
    if (left === "delta" && right === "point") {
      if (node.op === "+") return "point";
      state.errors.push("A temperature interval cannot subtract an absolute temperature");
      return "none";
    }
    if (left === "delta" && right === "delta") return "delta";
    return "none";
  }
  if (node.op === "*" || node.op === "/" || node.op === "^") {
    if (left === "point" || right === "point") {
      state.errors.push("Absolute temperatures cannot be multiplied, divided, or exponentiated");
    }
    return "none";
  }
  return none();
}

/**
 * Infer an expression's dimension and compare it with its target variable.
 * activeUnits is normally the runtime state's _u map; requiredUnits overrides it.
 */
export function auditExpressionDimensions(
  expression,
  targetVar,
  varsDb = {},
  requiredUnits = null,
  activeUnits = null
) {
  const ast = typeof expression === "string" ? parseMathAST(expression) : expression;
  if (!ast || !targetVar) {
    return Object.freeze({ status: "unknown", reason: "Expression and target variable are required." });
  }
  const { key: targetKey, meta: targetMeta } = canonicalMeta(targetVar, varsDb);
  const targetUnit = unitFor(targetVar, targetKey, targetMeta, requiredUnits, activeUnits);
  if (!targetUnit) {
    return Object.freeze({ status: "unknown", output: targetVar, reason: "Output has no declared unit." });
  }
  const targetBag = getUnitAtomBag(targetUnit, targetMeta.dimension);
  if (targetBag.isUnknown) {
    return Object.freeze({ status: "unknown", output: targetVar, outputUnit: targetUnit, reason: "Output unit is not registered for its declared quantity." });
  }

  const state = { unknown: new Set(), errors: [] };
  const inferred = inferNode(ast, varsDb, requiredUnits, activeUnits, state);
  if (!inferred) {
    return Object.freeze({
      status: state.errors.length ? "mismatch" : "unknown",
      output: targetVar,
      outputUnit: targetUnit,
      errors: Object.freeze([...state.errors]),
      unresolved: Object.freeze([...state.unknown])
    });
  }
  const temperatureState = { errors: [] };
  const inferredTemperature = inferTemperatureState(ast, varsDb, requiredUnits, activeUnits, temperatureState);
  state.errors.push(...temperatureState.errors);
  const temperatureTargetKind = getUnitKind(targetUnit, targetMeta.dimension);
  if (Object.keys(inferred).length === 1 && inferred.Th === 1 &&
      (temperatureTargetKind === "point" || temperatureTargetKind === "delta") &&
      inferredTemperature !== temperatureTargetKind) {
    state.errors.push(`Expression temperature kind ${inferredTemperature} does not match target kind ${temperatureTargetKind}`);
  }
  if (state.errors.length) {
    return Object.freeze({
      status: "mismatch",
      output: targetVar,
      outputUnit: targetUnit,
      errors: Object.freeze([...state.errors]),
      inferredDimension: Object.freeze(inferred),
      declaredDimension: Object.freeze({ ...targetBag.dimMap })
    });
  }

  const consistent = sameDimensions(inferred, targetBag.dimMap);
  return Object.freeze({
    status: consistent ? "consistent" : "mismatch",
    output: targetVar,
    outputUnit: targetUnit,
    inferredDimension: Object.freeze(inferred),
    declaredDimension: Object.freeze({ ...targetBag.dimMap }),
    ...(consistent ? {} : { reason: "Expression and output dimensions differ." })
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
  return auditExpressionDimensions(rhs, lhs.name, varsDb, requiredUnits);
}

/** Audit canonical equations and every system variant as one equation identity. */
export function auditEquationEntity(equation, varsDb = {}) {
  const baseUnits = equation.requiredUnits || equation.unitContract?.units || null;
  const base = auditEquationDimensions(equation.baseFormula, varsDb, baseUnits);
  const variants = {};
  for (const [system, variant] of Object.entries(equation.variants || {})) {
    variants[system] = auditEquationDimensions(
      variant.baseFormula || variant.formula,
      varsDb,
      variant.requiredUnits || variant.unitContract?.units || baseUnits
    );
  }
  return Object.freeze({ base, variants: Object.freeze(variants) });
}

export class DimensionalContractError extends TypeError {
  constructor(audit, context = {}) {
    const detail = audit?.reason || audit?.errors?.join("; ") ||
      audit?.unresolved?.join(", ") || "dimensional contract is not consistent";
    super(`Dimensional contract violation: ${detail}.`);
    this.name = "DimensionalContractError";
    this.code = "DIMENSIONAL_CONTRACT_VIOLATION";
    this.details = Object.freeze({ ...context, audit });
  }
}
