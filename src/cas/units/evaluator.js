/**
 * src/cas/units/evaluator.js
 * Universal physical AST evaluator:
 * - Pure physics relations: transforms all input variables into coherent SI base units
 *   via valueToCoherentBase, evaluates AST in coherent base, and projects the result
 *   into targetUnit via formatValueInUnit (ensuring exact affine & scale conversions)
 * - Empirical relations with requiredUnits: converts inputs to requiredUnits via preConversions,
 *   evaluates AST in required units, and projects result into targetUnit via numericConversionFactor
 * - Resolves bare angle tokens in degrees for trigonometric functions
 */

import { evalAST, getAstIdentifiers } from "../ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "../algebra.js";
import { solveUnitAlgebra } from "./analysis.js";
import { getUnitAtomBag, valueToCoherentBase, formatValueInUnit, convertUnitValue } from "./definitions.js";
import { DIMENSIONS } from "../../core/dimensions.js";
import { auditExpressionDimensions } from "./dimensional_analysis.js";

export function isExpressionInDegrees(node, S, varsDb) {
  if (!node) return false;
  if (node.type === "id") {
    const cKey = resolveCanonicalKey(node.name, varsDb);
    const u = S._u?.[cKey] || S._u?.[node.name] || varsDb[cKey]?.unit || varsDb[node.name]?.unit;
    const dim = varsDb[cKey]?.dimension || varsDb[node.name]?.dimension || DIMENSIONS.ANGLE;
    const bag = u ? getUnitAtomBag(u, dim) : null;
    return !!bag?.isDegree;
  }
  if (node.type === "group") return isExpressionInDegrees(node.expr, S, varsDb);
  if (node.type === "binary") {
    return isExpressionInDegrees(node.left, S, varsDb) || isExpressionInDegrees(node.right, S, varsDb);
  }
  return false;
}

export function evaluatePhysicalAST(node, S, targetVar, varsDb = {}, requiredUnits = null) {
  if (!node) return { value: NaN, unitAnalysis: null };
  const cTarget = resolveCanonicalKey(targetVar, varsDb);
  const targetUnit = S._u?.[cTarget] || S._u?.[targetVar] ||
    requiredUnits?.[cTarget] || requiredUnits?.[targetVar] ||
    varsDb[cTarget]?.unit || varsDb[targetVar]?.unit || "dimless";

  const effectiveUnits = { ...(S._u || {}), ...(requiredUnits || {}) };
  const dimensionalAudit = auditExpressionDimensions(
    node, targetVar, varsDb, effectiveUnits, targetUnit
  );
  const hasStrictUnitContract = Boolean(requiredUnits && typeof requiredUnits === "object");
  if (hasStrictUnitContract) {
    const requiredTokens = new Set([
      targetVar,
      ...getAstIdentifiers(node).filter(token => !isReservedMathToken(token))
    ]);
    const missing = [...requiredTokens].filter(token => {
      const canonical = resolveCanonicalKey(token, varsDb);
      return !Object.hasOwn(requiredUnits, token) && !Object.hasOwn(requiredUnits, canonical);
    });
    if (missing.length) {
      return {
        value: NaN,
        unitAnalysis: null,
        dimensionalAudit: {
          status: "unknown",
          reason: `Strict unit contract omits required token(s): ${missing.sort().join(", ")}.`,
          unresolved: missing.sort()
        }
      };
    }
  }
  if ((hasStrictUnitContract && dimensionalAudit.status !== "consistent") ||
      (!hasStrictUnitContract && dimensionalAudit.status === "mismatch")) {
    return { value: NaN, unitAnalysis: null, dimensionalAudit };
  }

  // 1. Empirical formulas with requiredUnits (e.g. Buckingham, Carrier, Liley, BSFC):
  //    Inputs convert into requiredUnits via preConversions; result converts into targetUnit
  if (requiredUnits && typeof requiredUnits === "object") {
    const unitAnalysis = solveUnitAlgebra(node, S, targetVar, targetUnit, varsDb, requiredUnits);
    const evalState = { ...S };
    if (unitAnalysis.preConversions && unitAnalysis.preConversions.length > 0) {
      unitAnalysis.preConversions.forEach(pc => {
        evalState[pc.token] = pc.convertedVal;
        evalState[pc.canonicalKey] = pc.convertedVal;
      });
    }

    const effectiveUnits = { ...(S._u || {}), ...requiredUnits };
    const unitResolver = (argNode, value) => isExpressionInDegrees(
      argNode, { ...evalState, _u: effectiveUnits }, varsDb
    ) ? convertUnitValue(value, "°", "rad", DIMENSIONS.ANGLE) : null;
    const rawNum = evalAST(node, evalState, unitResolver);
    if (!Number.isFinite(rawNum)) return { value: NaN, unitAnalysis, dimensionalAudit };

    const reqTargetU = requiredUnits[cTarget] || requiredUnits[targetVar];
    let finalValue = rawNum;
    if (reqTargetU && targetUnit && reqTargetU !== targetUnit) {
      const targetMeta = varsDb[cTarget] || varsDb[targetVar] || {};
      finalValue = formatValueInUnit(
        valueToCoherentBase(rawNum, reqTargetU, targetMeta.dimension),
        targetUnit,
        targetMeta.dimension
      );
    }
    return { value: finalValue, unitAnalysis, dimensionalAudit };
  }

  // 2. Pure physics relations: transform all input variables (including degrees -> radians)
  //    into coherent SI base units before AST evaluation so arbitrary angle expressions work
  const coherentState = { ...S };
  const varTokens = getAstIdentifiers(node).filter(t => !isReservedMathToken(t));

  varTokens.forEach(tok => {
    const cKey = resolveCanonicalKey(tok, varsDb);
    const meta = varsDb[cKey] || varsDb[tok] || {};
    const uName = S._u?.[cKey] || S._u?.[tok] || meta.unit || "";

    if (uName && uName !== "dimless" && uName !== "ratio") {
      const rawVal = S[cKey] !== undefined ? S[cKey] : S[tok];
      if (typeof rawVal === "number" && !isNaN(rawVal)) {
        const valInBase = valueToCoherentBase(rawVal, uName, meta.dimension);
        coherentState[tok] = valInBase;
        coherentState[cKey] = valInBase;
      }
    }
  });

  const coherentNum = evalAST(node, coherentState, null);
  if (!Number.isFinite(coherentNum)) return { value: NaN, unitAnalysis: null, dimensionalAudit };

  // Project coherent SI base result into requested targetUnit with target dimension awareness
  const targetMeta = varsDb[cTarget] || varsDb[targetVar] || {};
  const finalValue = formatValueInUnit(coherentNum, targetUnit, targetMeta.dimension);
  let cachedUA;
  return {
    value: finalValue,
    dimensionalAudit,
    get unitAnalysis() {
      if (cachedUA === undefined) {
        cachedUA = solveUnitAlgebra(node, S, targetVar, targetUnit, varsDb, requiredUnits);
      }
      return cachedUA;
    }
  };
}
