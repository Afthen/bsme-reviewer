/**
 * Dimensional inference for canonical equation ASTs.
 *
 * This audit reasons from registered units and the formula tree; it does not
 * evaluate magnitudes or infer units from empirical coefficient values.
 */
import type { MathAst } from "@cas/ast.js";
import type { VariableDatabase } from "@cas/algebra.js";
import { parseMathAST, getAstIdentifiers } from "@cas/ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "@cas/algebra.js";
import { getUnitAtomBag, isDimEqual, areQuantityKindsCompatible } from "@cas/units/definitions.js";

export type DimensionMap = Record<string, number>;
export type UnitOverrideMap = Readonly<Record<string, string>>;
type UnitAtomBag = ReturnType<typeof getUnitAtomBag>;
type TemperatureKind = UnitAtomBag["kind"] | "absolute" | null;
interface InferenceState { unknown: Set<string>; errors: string[]; }
interface InferredNode { dimensions: DimensionMap; temperatureKind: TemperatureKind; }
type UnitSelectionValidation =
  | { status: "unknown" | "mismatch"; message: string }
  | { status: "consistent" };
export interface DimensionalAuditResult {
  readonly status: "unknown" | "mismatch" | "consistent";
  readonly output?: string;
  readonly outputUnit?: string;
  readonly reason?: string;
  readonly errors?: readonly string[];
  readonly unresolved?: readonly string[];
  readonly inferredDimension?: Readonly<DimensionMap>;
  readonly declaredDimension?: Readonly<DimensionMap>;
}
export interface EquationVariant {
  readonly requiredUnits?: UnitOverrideMap;
  readonly unitContract?: { readonly strict?: boolean; readonly units?: UnitOverrideMap };
  readonly baseFormula?: string;
  readonly formula?: string;
}
export interface EquationEntity {
  readonly requiredUnits?: UnitOverrideMap;
  readonly unitContract?: { readonly strict?: boolean; readonly units?: UnitOverrideMap };
  readonly baseFormula: string;
  readonly variants?: Readonly<Record<string, EquationVariant>>;
}
export interface EquationEntityAudit {
  readonly base: DimensionalAuditResult;
  readonly variants: Readonly<Record<string, DimensionalAuditResult>>;
}

const ZERO: DimensionMap = Object.freeze({});

function mergeDimensions(a: DimensionMap = ZERO, b: DimensionMap = ZERO, sign = 1): DimensionMap {
  const out: DimensionMap = { ...a };
  for (const [key, exponent] of Object.entries(b)) {
    const value = (out[key] || 0) + sign * exponent;
    if (Math.abs(value) < 1e-12) delete out[key];
    else out[key] = value;
  }
  return out;
}

function scaleDimensions(a: DimensionMap = ZERO, factor = 1): DimensionMap {
  const out: DimensionMap = {};
  for (const [key, exponent] of Object.entries(a)) {
    const value = exponent * factor;
    if (Math.abs(value) >= 1e-12) out[key] = value;
  }
  return out;
}

// Plane angle, count, and percentage are named semantic quantities but
// dimensionless in physical dimensional algebra. Their quantity kinds remain
// available from the unit registry for unit-selection and conversion checks.
function physicalDimensions(map: DimensionMap = ZERO): DimensionMap {
  const projected: DimensionMap = { ...map };
  delete projected.Ang;
  delete projected.C;
  delete projected.Pct;
  return projected;
}

function sameDimensions(a: DimensionMap | null | undefined, b: DimensionMap | null | undefined): boolean {
  return isDimEqual(physicalDimensions(a || ZERO), physicalDimensions(b || ZERO));
}

function selectedUnitFor(token: string, canonicalKey: string, varsDb: VariableDatabase, unitOverrides: UnitOverrideMap | null): string {
  return unitOverrides?.[token] || unitOverrides?.[canonicalKey] ||
    varsDb[canonicalKey]?.unit || varsDb[token]?.unit || "";
}

function validateSelectedUnit(token: string, varsDb: VariableDatabase, unitOverrides: UnitOverrideMap | null): UnitSelectionValidation {
  const canonicalKey = resolveCanonicalKey(token, varsDb);
  const meta = varsDb[canonicalKey] || varsDb[token];
  const dimension = meta?.dimension ?? undefined;
  const selectedUnit = selectedUnitFor(token, canonicalKey, varsDb, unitOverrides);
  const declaredUnit = meta?.unit || unitOverrides?.[canonicalKey] || unitOverrides?.[token];
  if (!selectedUnit || !declaredUnit) {
    return { status: "unknown", message: `Variable "${token}" has no complete declared/selected unit contract.` };
  }

  const selected = getUnitAtomBag(selectedUnit, dimension);
  const declared = getUnitAtomBag(declaredUnit, dimension);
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

function isTemperatureDimension(dimensions: DimensionMap = ZERO): boolean {
  return isDimEqual(dimensions || ZERO, { Th: 1 });
}

function isDimensionless(dimensions: DimensionMap = ZERO): boolean {
  return Object.keys(physicalDimensions(dimensions || ZERO)).length === 0;
}

function numericConstant(node: MathAst | null | undefined): number | null {
  if (!node) return null;
  if (node.type === "num") {
    const value = Number(node.val);
    return Number.isFinite(value) ? value : null;
  }
  if (node.type === "group") return numericConstant(node.expr);
  if (node.type === "id") {
    if (node.name === "pi") return Math.PI;
    if (node.name === "e") return Math.E;
    return null;
  }
  if (node.type === "call" && node.fn === "sqrt") {
    const value = numericConstant(node.arg);
    return value !== null && value >= 0 ? Math.sqrt(value) : null;
  }
  if (node.type === "binary") {
    const left = numericConstant(node.left);
    const right = numericConstant(node.right);
    if (left === null || right === null) return null;
    let value: number | null = null;
    if (node.op === "+") value = left + right;
    else if (node.op === "-") value = left - right;
    else if (node.op === "*") value = left * right;
    else if (node.op === "/") value = right === 0 ? null : left / right;
    else if (node.op === "^") value = left ** right;
    else return null;
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

function isZeroLiteral(node: MathAst | null | undefined): boolean {
  if (!node) return false;
  if (node.type === "group") return isZeroLiteral(node.expr);
  return node.type === "num" && Number(node.val) === 0;
}

function inferNode(node: MathAst | null | undefined, varsDb: VariableDatabase, unitOverrides: UnitOverrideMap | null, state: InferenceState): InferredNode | null {
  if (!node) return null;
  if (node.type === "num") return { dimensions: {}, temperatureKind: null };
  if (node.type === "group") return inferNode(node.expr, varsDb, unitOverrides, state);
  if (node.type === "id") {
    if (["pi", "e"].includes(node.name)) return { dimensions: {}, temperatureKind: null };
    const canonicalKey = resolveCanonicalKey(node.name, varsDb);
    const dimension = varsDb[canonicalKey]?.dimension ?? varsDb[node.name]?.dimension;
    const unit = selectedUnitFor(node.name, canonicalKey, varsDb, unitOverrides);
    if (!unit) {
      state.unknown.add(node.name);
      return null;
    }
    const bag = getUnitAtomBag(unit, dimension);
    if (bag.isUnknown) {
      state.unknown.add(node.name);
      return null;
    }
    const dimensions = { ...bag.dimMap };
    return {
      dimensions,
      temperatureKind: isTemperatureDimension(dimensions)
        ? (bag.kind === "point" && bag.offset === 0 ? "absolute" : bag.kind)
        : null
    };
  }
  if (node.type === "binary") {
    const left = inferNode(node.left, varsDb, unitOverrides, state);
    const right = inferNode(node.right, varsDb, unitOverrides, state);
    if (!right) return null;
    // parseMathAST represents unary negation as the sentinel expression 0 - X.
    // Negation preserves the operand's dimensions; zero is not a physical addend.
    if (node.op === "-" && node.left?.type === "num" && Number(node.left.val) === 0) {
      return right;
    }
    if (!left) return null;
    if (node.op === "+" || node.op === "-") {
      // Literal zero is the additive identity and is dimension-polymorphic.
      // This also covers symbolic rearrangements that materialize a zero term.
      if (isZeroLiteral(node.left)) return right;
      if (isZeroLiteral(node.right)) return left;
      if (!sameDimensions(left.dimensions, right.dimensions)) {
        state.errors.push(`Cannot ${node.op === "+" ? "add" : "subtract"} unlike dimensions: ${JSON.stringify(physicalDimensions(left.dimensions))} vs ${JSON.stringify(physicalDimensions(right.dimensions))}`);
        return null;
      }

      if (!isTemperatureDimension(left.dimensions)) {
        return { dimensions: left.dimensions, temperatureKind: null };
      }

      const leftKind = left.temperatureKind || "linear";
      const rightKind = right.temperatureKind || "linear";
      let temperatureKind: TemperatureKind = "linear";
      if (node.op === "+") {
        if (leftKind === "point" || rightKind === "point") {
          temperatureKind = "point";
        } else if (leftKind === "absolute" || rightKind === "absolute") {
          temperatureKind = "absolute";
        } else if (leftKind === "delta" || rightKind === "delta") {
          temperatureKind = "delta";
        }
      } else {
        const leftAbsolute = leftKind === "point" || leftKind === "absolute";
        const rightAbsolute = rightKind === "point" || rightKind === "absolute";
        if (leftAbsolute && rightAbsolute) {
          temperatureKind = "delta";
        } else if (leftKind === "point" && rightKind === "delta") {
          temperatureKind = "point";
        } else if (leftKind === "absolute" && rightKind === "delta") {
          temperatureKind = "absolute";
        } else if (leftKind === "delta" && rightAbsolute) {
          state.errors.push("Cannot subtract an absolute temperature from a temperature interval");
          return null;
        } else if (leftKind === "delta" && rightKind === "delta") {
          temperatureKind = "delta";
        } else {
          temperatureKind = leftKind;
        }
      }
      return { dimensions: left.dimensions, temperatureKind };
    }
    if (node.op === "*" || node.op === "/") {
      const dimensions = mergeDimensions(
        left.dimensions,
        right.dimensions,
        node.op === "*" ? 1 : -1
      );
      let temperatureKind: TemperatureKind = null;
      if (isTemperatureDimension(dimensions)) {
        if (isTemperatureDimension(left.dimensions) && isDimensionless(right.dimensions)) {
          temperatureKind = left.temperatureKind;
        } else if (node.op === "*" &&
            isTemperatureDimension(right.dimensions) && isDimensionless(left.dimensions)) {
          temperatureKind = right.temperatureKind;
        } else {
          temperatureKind = "linear";
        }
      }
      return { dimensions, temperatureKind };
    }
    if (node.op === "^") {
      if (!isDimensionless(right.dimensions)) {
        state.errors.push("Dimensional exponents must be dimensionless");
        return null;
      }
      const exponent = numericConstant(node.right);
      if (exponent === null || !Number.isFinite(exponent)) {
        state.unknown.add("non-literal exponent");
        return null;
      }
      const dimensions = scaleDimensions(left.dimensions, exponent);
      return {
        dimensions,
        temperatureKind: isTemperatureDimension(dimensions)
          ? (exponent === 1 ? left.temperatureKind : "linear")
          : null
      };
    }
  }
  if (node.type === "call") {
    const arg = inferNode(node.arg, varsDb, unitOverrides, state);
    if (!arg) return null;
    if (node.fn === "sqrt") {
      const dimensions = scaleDimensions(arg.dimensions, 0.5);
      return {
        dimensions,
        temperatureKind: isTemperatureDimension(dimensions) ? "linear" : null
      };
    }
    if (["sin", "cos", "tan"].includes(node.fn)) {
      const keys = Object.keys(arg.dimensions);
      if (keys.length && !(keys.length === 1 && keys[0] === "Ang" && arg.dimensions.Ang === 1)) {
        state.errors.push(`${node.fn} requires an angle or dimensionless argument`);
        return null;
      }
      return { dimensions: {}, temperatureKind: null };
    }
    if (["exp", "log", "ln"].includes(node.fn)) {
      if (!isDimensionless(arg.dimensions)) {
        state.errors.push(`${node.fn} requires a dimensionless argument`);
        return null;
      }
      return { dimensions: {}, temperatureKind: null };
    }
  }
  state.unknown.add(node.type || "unsupported AST node");
  return null;
}

/** Audit an expression AST against its declared target and active unit frame. */
export function auditExpressionDimensions(exprOrAst: string | MathAst | null | undefined, targetVar: string, varsDb: VariableDatabase = {}, unitOverrides: UnitOverrideMap | null = null, targetUnitOverride: string | null = null): DimensionalAuditResult {
  const ast = typeof exprOrAst === "string" ? parseMathAST(exprOrAst) : exprOrAst;
  if (!ast) return Object.freeze({ status: "unknown", reason: "Expression could not be parsed." });

  const canonicalTarget = resolveCanonicalKey(targetVar, varsDb);
  const targetDimension = varsDb[canonicalTarget]?.dimension ?? varsDb[targetVar]?.dimension;
  const targetUnit = targetUnitOverride || selectedUnitFor(targetVar, canonicalTarget, varsDb, unitOverrides);
  if (!targetUnit) {
    return Object.freeze({ status: "unknown", output: canonicalTarget, reason: "Output has no declared/selected unit." });
  }

  const outputBag = getUnitAtomBag(targetUnit, targetDimension);
  if (outputBag.isUnknown) {
    return Object.freeze({ status: "unknown", output: canonicalTarget, outputUnit: targetUnit, reason: "Output unit is not registered." });
  }

  const state: InferenceState = { unknown: new Set<string>(), errors: [] };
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

  const dimensionsMatch = sameDimensions(inferred.dimensions, outputBag.dimMap);
  // Absolute/interval temperature arithmetic is governed by the unit-frame
  // conversion contract. This audit enforces physical dimensions, not affine
  // quantity-kind algebra.
  const consistent = dimensionsMatch;
  return Object.freeze({
    status: consistent ? "consistent" : "mismatch",
    output: canonicalTarget,
    outputUnit: targetUnit,
    inferredDimension: Object.freeze(inferred.dimensions),
    declaredDimension: Object.freeze({ ...outputBag.dimMap }),
    ...(!dimensionsMatch
      ? { reason: "Right-hand side and output dimensions differ." }
      : {})
  });
}

/** Infer and compare the RHS dimension against the declared LHS quantity. */
export function auditEquationDimensions(formula: string, varsDb: VariableDatabase = {}, requiredUnits: UnitOverrideMap | null = null): DimensionalAuditResult {
  if (typeof formula !== "string" || !formula.includes("=")) {
    return Object.freeze({ status: "unknown", reason: "Equation has no auditable equality formula." });
  }
  const separator = formula.indexOf("=");
  const lhs = parseMathAST(formula.slice(0, separator).trim());
  const rhs = parseMathAST(formula.slice(separator + 1).trim());
  if (!lhs || lhs.type !== "id" || !rhs) {
    return Object.freeze({ status: "unknown", reason: "Audit requires a single declared output variable." });
  }
  const overrides = requiredUnits ?? null;
  return auditExpressionDimensions(rhs, lhs.name, varsDb, overrides,
    overrides?.[resolveCanonicalKey(lhs.name, varsDb)] || overrides?.[lhs.name] || null);
}

/** Audit canonical equations and every system variant as one equation identity. */
export function auditEquationEntity(equation: EquationEntity, varsDb: VariableDatabase = {}): EquationEntityAudit {
  const baseUnits: UnitOverrideMap | null = equation.requiredUnits ??
    (equation.unitContract?.strict ? equation.unitContract.units ?? null : null);
  const base = auditEquationDimensions(equation.baseFormula, varsDb, baseUnits);
  const variants: Record<string, DimensionalAuditResult> = {};
  for (const [system, variant] of Object.entries(equation.variants || {})) {
    const variantUnits: UnitOverrideMap | null = variant.requiredUnits ??
      (variant.unitContract?.strict ? variant.unitContract.units ?? null : null) ??
      baseUnits;
    variants[system] = auditEquationDimensions(
      variant.baseFormula || variant.formula || "",
      varsDb,
      variantUnits
    );
  }
  return Object.freeze({ base, variants: Object.freeze(variants) });
}
