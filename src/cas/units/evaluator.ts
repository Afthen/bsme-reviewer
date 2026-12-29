/**
 * src/cas/units/evaluator.ts
 * Universal physical AST evaluator. Numerical evaluation is separate from
 * dimensional inference and unit-frame analysis.
 */

import type { MathAst, UnitResolver } from "@cas/ast";
import type { VariableDatabase } from "@cas/algebra.js";
import type { DimensionalAuditResult, UnitOverrideMap } from "@cas/units/dimensional_analysis.js";
import type { PhysicalEvaluationState, UnitAnalysisResult } from "@cas/units/analysis.js";
import { evalAST, getAstIdentifiers } from "@cas/ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "@cas/algebra.js";
import { solveUnitAlgebra } from "@cas/units/analysis.js";
import { getUnitAtomBag, valueToCoherentBase, formatValueInUnit, convertUnitValue } from "@cas/units/definitions.js";
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { auditExpressionDimensions } from "@cas/units/dimensional_analysis.js";

export interface PhysicalEvaluationResult {
  readonly value: number;
  readonly unitAnalysis: UnitAnalysisResult | null;
  readonly dimensionalAudit?: DimensionalAuditResult;
}

export function isExpressionInDegrees(
  node: MathAst | null | undefined,
  state: PhysicalEvaluationState,
  varsDb: VariableDatabase,
): boolean {
  if (!node) return false;
  if (node.type === "id") {
    const canonicalKey = resolveCanonicalKey(node.name, varsDb);
    const unit = state._u?.[canonicalKey] || state._u?.[node.name] ||
      varsDb[canonicalKey]?.unit || varsDb[node.name]?.unit;
    const dimension = varsDb[canonicalKey]?.dimension || varsDb[node.name]?.dimension || DIMENSIONS.ANGLE;
    const bag = unit ? getUnitAtomBag(unit, dimension) : null;
    return !!bag?.isDegree;
  }
  if (node.type === "group") return isExpressionInDegrees(node.expr, state, varsDb);
  if (node.type === "binary") {
    return isExpressionInDegrees(node.left, state, varsDb) || isExpressionInDegrees(node.right, state, varsDb);
  }
  return false;
}

export function evaluatePhysicalAST(
  node: MathAst | null | undefined,
  state: PhysicalEvaluationState,
  targetVar: string,
  varsDb: VariableDatabase = {},
  requiredUnits: UnitOverrideMap | null = null,
): PhysicalEvaluationResult {
  if (!node) return { value: Number.NaN, unitAnalysis: null };

  const canonicalTarget = resolveCanonicalKey(targetVar, varsDb);
  const targetUnit = state._u?.[canonicalTarget] || state._u?.[targetVar] ||
    requiredUnits?.[canonicalTarget] || requiredUnits?.[targetVar] ||
    varsDb[canonicalTarget]?.unit || varsDb[targetVar]?.unit || "dimless";

  const effectiveUnits: UnitOverrideMap = { ...(state._u || {}), ...(requiredUnits || {}) };
  const dimensionalAudit = auditExpressionDimensions(node, targetVar, varsDb, effectiveUnits, targetUnit);
  const hasStrictUnitContract = Boolean(requiredUnits && typeof requiredUnits === "object");

  if (hasStrictUnitContract && requiredUnits) {
    const requiredTokens = new Set<string>([
      targetVar,
      ...getAstIdentifiers(node).filter(token => !isReservedMathToken(token))
    ]);
    const missing = [...requiredTokens].filter(token => {
      const canonical = resolveCanonicalKey(token, varsDb);
      return !Object.hasOwn(requiredUnits, token) && !Object.hasOwn(requiredUnits, canonical);
    });
    if (missing.length) {
      const unresolved = missing.sort();
      return {
        value: Number.NaN,
        unitAnalysis: null,
        dimensionalAudit: {
          status: "unknown",
          reason: `Strict unit contract omits required token(s): ${unresolved.join(", ")}.`,
          unresolved
        }
      };
    }
  }

  if ((hasStrictUnitContract && dimensionalAudit.status !== "consistent") ||
      (!hasStrictUnitContract && dimensionalAudit.status === "mismatch")) {
    return { value: Number.NaN, unitAnalysis: null, dimensionalAudit };
  }

  // Empirical formulas evaluate in their required unit frame.
  if (requiredUnits) {
    const unitAnalysis = solveUnitAlgebra(node, state, targetVar, targetUnit, varsDb, requiredUnits);
    const evalState: PhysicalEvaluationState = { ...state };
    for (const conversion of unitAnalysis.preConversions) {
      evalState[conversion.token] = conversion.convertedVal;
      evalState[conversion.canonicalKey] = conversion.convertedVal;
    }

    const evaluationUnits: UnitOverrideMap = { ...(state._u || {}), ...requiredUnits };
    const unitResolver: UnitResolver = (argumentNode, value) =>
      isExpressionInDegrees(argumentNode, { ...evalState, _u: evaluationUnits }, varsDb)
        ? convertUnitValue(value, "°", "rad", DIMENSIONS.ANGLE)
        : null;

    const rawNumber = evalAST(node, evalState, unitResolver);
    if (!Number.isFinite(rawNumber)) return { value: Number.NaN, unitAnalysis, dimensionalAudit };

    const requiredTargetUnit = requiredUnits[canonicalTarget] || requiredUnits[targetVar];
    let finalValue = rawNumber;
    if (requiredTargetUnit && targetUnit && requiredTargetUnit !== targetUnit) {
      const targetDimension = varsDb[canonicalTarget]?.dimension ?? varsDb[targetVar]?.dimension;
      finalValue = formatValueInUnit(
        valueToCoherentBase(rawNumber, requiredTargetUnit, targetDimension),
        targetUnit,
        targetDimension
      );
    }
    return { value: finalValue, unitAnalysis, dimensionalAudit };
  }

  // Pure-physics formulas evaluate in coherent SI base units.
  const coherentState: PhysicalEvaluationState = { ...state };
  const variableTokens = getAstIdentifiers(node).filter(token => !isReservedMathToken(token));

  for (const token of variableTokens) {
    const canonicalKey = resolveCanonicalKey(token, varsDb);
    const metadata = varsDb[canonicalKey] || varsDb[token];
    const unit = state._u?.[canonicalKey] || state._u?.[token] || metadata?.unit || "";

    if (unit && unit !== "dimless" && unit !== "ratio") {
      const rawValue = state[canonicalKey] !== undefined ? state[canonicalKey] : state[token];
      if (typeof rawValue === "number" && !Number.isNaN(rawValue)) {
        const valueInBase = valueToCoherentBase(rawValue, unit, metadata?.dimension);
        coherentState[token] = valueInBase;
        coherentState[canonicalKey] = valueInBase;
      }
    }
  }

  const coherentNumber = evalAST(node, coherentState, null);
  if (!Number.isFinite(coherentNumber)) return { value: Number.NaN, unitAnalysis: null, dimensionalAudit };

  const targetDimension = varsDb[canonicalTarget]?.dimension ?? varsDb[targetVar]?.dimension;
  const finalValue = formatValueInUnit(coherentNumber, targetUnit, targetDimension);
  let cachedUnitAnalysis: UnitAnalysisResult | undefined;

  return {
    value: finalValue,
    dimensionalAudit,
    get unitAnalysis(): UnitAnalysisResult {
      if (cachedUnitAnalysis === undefined) {
        cachedUnitAnalysis = solveUnitAlgebra(node, state, targetVar, targetUnit, varsDb, requiredUnits);
      }
      return cachedUnitAnalysis;
    }
  };
}
