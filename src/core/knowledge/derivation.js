/**
 * src/core/knowledge/derivation.ts
 * ============================================================================
 * ARCHITECTURAL PILLAR: Pure AST-Driven Aligned Derivations
 * - Zero regex; full AST-based subtree mutation and factoring
 * - Additive terms of identical units combined into (a ± b ± ...)\\,unit
 * - Variable symbols consistently drawn from S._displaySymbols
 * - In-situ factor-label unit conversions with "omit 1" rule
 * ============================================================================
 */
import { parseMathAST, getAstIdentifiers, countVariableOccurrences, unwrapGroup } from "../../cas/ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "../../cas/algebra.js";
import { casToTex, astToLatex, toLatexSymbol } from "../../cas/latex.js";
import { solveUnitAlgebra, analyzeTempAST, toPointUnit, getUnitAtomBag, getUnitOffset, getUnitKind, getAbsoluteCompanionUnit, toDeltaUnit, parseUnitToSemanticAST, buildCompoundTokenConversions, isCanonicalScaleFactor, isDimEqual, unitToTex, unitToCancelledTex, formatPairConversion, fmtScale, convertUnitValue, valueToCoherentBase, formatValueInUnit } from "../../cas/units/index.js";
import { CONSTANTS_DB } from "../physics/constants_registry.js";
import { DIMENSIONS, fmtSigFig, formatGivenValue, displayFloorOk } from "../physics/dimensions.js";
const EMPTY_META = Object.freeze({});
function getDisplayMetadata(meta) {
    const display = "display" in meta ? meta.display : undefined;
    return {
        isConstant: meta["isConstant"] === true,
        ...(meta.unit ? { unit: meta.unit } : {}),
        display: typeof display === "string" || typeof display === "number" ? display : null
    };
}
function getConstantMetadata(key) {
    if (!Object.prototype.hasOwnProperty.call(CONSTANTS_DB, key))
        return undefined;
    return CONSTANTS_DB[key];
}
function countConversionItems(analysis) {
    let count = analysis.globalConversionTex ? 1 : 0;
    for (const list of Object.values(analysis.tokenConversions || {})) {
        if (Array.isArray(list))
            count += list.length;
    }
    return count;
}
function isUnitFrameChange(fromUnit, toUnit, dimension = null) {
    const a = getUnitAtomBag(fromUnit, dimension);
    const b = getUnitAtomBag(toUnit, dimension);
    if (a.isUnknown || b.isUnknown)
        return true;
    return a.kind !== b.kind
        || !isDimEqual(a.dimMap, b.dimMap)
        || Math.abs(a.scale - b.scale) > 1e-9
        || Math.abs(a.offset - b.offset) > 1e-9;
}
function withoutAngleDimension(dimMap = {}) {
    return Object.fromEntries(Object.entries(dimMap)
        .filter(([key, power]) => key !== "Ang" && Math.abs(power) > 1e-9));
}
// Radians are dimensionless in mechanical equations, but angular display units
// retain their scale. Permit a result frame to differ from its target only by
// an angular factor, then make that scale explicit in the final conversion row.
function isAngleEquivalentFrame(fromUnit, toUnit, dimension = null) {
    const from = getUnitAtomBag(fromUnit, dimension);
    const to = getUnitAtomBag(toUnit, dimension);
    if (from.isUnknown || to.isUnknown || from.kind !== "linear" || to.kind !== "linear")
        return false;
    if (Math.abs(from.offset || 0) > 1e-9 || Math.abs(to.offset || 0) > 1e-9)
        return false;
    const fromAnglePower = from.dimMap?.Ang || 0;
    const toAnglePower = to.dimMap?.Ang || 0;
    if (Math.abs(fromAnglePower - toAnglePower) < 1e-9)
        return false;
    return isDimEqual(withoutAngleDimension(from.dimMap), withoutAngleDimension(to.dimMap));
}
function resultFrameQuantityCompatible(resultBag, targetBag, targetDimension) {
    return resultBag.quantityKind === targetBag.quantityKind
        || (targetDimension === DIMENSIONS.ANGLE
            && resultBag.quantityKind === "linear"
            && targetBag.quantityKind === "angular-displacement");
}
function buildUnitFrameConversion(rawVal, fromUnit, toUnit, dimension = null) {
    const fromOff = getUnitOffset(fromUnit, dimension);
    const toOff = getUnitOffset(toUnit, dimension);
    const absFrom = getAbsoluteCompanionUnit(fromUnit);
    const absTo = getAbsoluteCompanionUnit(toUnit);
    const formattedRaw = fmtSigFig(rawVal, 6, true, typeof rawVal === "number" && rawVal !== 0 && !displayFloorOk(rawVal) ? { scientific: true } : {});
    const fromBag = getUnitAtomBag(fromUnit, dimension);
    const toBag = getUnitAtomBag(toUnit, dimension);
    if (isAngleEquivalentFrame(fromUnit, toUnit, dimension)) {
        const ratio = fromBag.scale / toBag.scale;
        return { tex: `${formattedRaw} \\,\\cdot ${fmtScale(ratio, true)}`, scalars: [ratio] };
    }
    let scaleConv = { tex: "", scalars: [] };
    if (absFrom !== absTo) {
        const fromAtoms = parseUnitToSemanticAST(absFrom, dimension);
        const toAtoms = parseUnitToSemanticAST(absTo, dimension);
        if (fromAtoms.length > 1 || toAtoms.length > 1) {
            const compound = buildCompoundTokenConversions([{ tok: "__result__", uName: absFrom, dim: dimension, exp: 1 }], absTo, dimension);
            scaleConv = {
                tex: [
                    ...(compound.conversionsByToken?.__result__ || []),
                    compound.globalConvTex || ""
                ].join(""),
                scalars: compound.scalars || []
            };
        }
        else {
            scaleConv = formatPairConversion(absFrom, absTo, dimension, dimension, "whole");
        }
    }
    const hasScale = Boolean(scaleConv.tex);
    const absFromTex = hasScale
        ? unitToCancelledTex(absFrom, false, dimension, "whole")
        : unitToTex(absFrom, false, dimension);
    const lead = fromOff ? `(${formattedRaw} + ${fromOff}) \\, ${absFromTex}` : `${formattedRaw} \\, ${absFromTex}`;
    const tail = toOff ? ` - ${toOff}` : "";
    return { tex: `${lead}${scaleConv.tex}${tail}`, scalars: scaleConv.scalars || [] };
}
export function buildTempConversionExpr(rawVal, fromUnit, toUnit, dimension = null) {
    return buildUnitFrameConversion(rawVal, fromUnit, toUnit, dimension).tex;
}
export function buildAlignedDerivation(step, S = {}, allSteps = [], varsDb = {}, relations = [], answeredVars = new Set(), givens = [], overrides = {}) {
    return buildAlignedDerivationWithAnalysis(step, S, allSteps, varsDb, relations, answeredVars, givens, overrides).tex;
}
export function buildAlignedDerivationWithAnalysis(step, S = {}, allSteps = [], varsDb = {}, relations = [], answeredVars = new Set(), givens = [], overrides = {}) {
    const { targetVar, baseFormula, canonicalTex, rhsExpr, requiredUnits } = step;
    const canonicalTarget = resolveCanonicalKey(targetVar, varsDb);
    const targetMeta = varsDb[canonicalTarget] || varsDb[targetVar] || EMPTY_META;
    const targetSymbol = S._displaySymbols?.[canonicalTarget] || S._displaySymbols?.[targetVar] || targetMeta.symbol || targetVar;
    const targetUnit = S._u?.[canonicalTarget] || S._u?.[targetVar] || targetMeta.unit || "";
    const formulaRhs = rhsExpr || (baseFormula && baseFormula.includes("=") ? (baseFormula.split("=")[1] || "").trim() : baseFormula) || "";
    const evalState = { ...S, ...overrides, _u: { ...(S._u || {}) } };
    const activeUnitMap = { ...(S._u || {}) };
    const workingVarsDb = { ...varsDb };
    let rhsAst = parseMathAST(formulaRhs);
    const prepLines = [];
    const prepScalars = [];
    const alignedTokens = new Set();
    const useScaleFmtFor = new Set();
    const factoredInfo = {};
    const sciVars = S._sciVars instanceof Set ? S._sciVars : null;
    const sciOptsFor = (key, val, meta) => {
        const useSci = (sciVars && sciVars.has(key)) ||
            (typeof val === "number" && val !== 0 && (!displayFloorOk(val) || Math.abs(val) > 9.99e6));
        return useSci ? { scientific: true } : {};
    };
    const unitOfKey = (k) => {
        const c = resolveCanonicalKey(k, workingVarsDb);
        return activeUnitMap[k] || activeUnitMap[c] || workingVarsDb[k]?.unit || workingVarsDb[c]?.unit || "";
    };
    let unitAnalysis;
    let rowTargetUnit = targetUnit;
    if (requiredUnits && typeof requiredUnits === "object") {
        unitAnalysis = solveUnitAlgebra(formulaRhs, evalState, targetVar, targetUnit, workingVarsDb, requiredUnits);
        if (unitAnalysis.preConversions && unitAnalysis.preConversions.length > 0) {
            unitAnalysis.preConversions.forEach(pc => {
                const meta = workingVarsDb[pc.canonicalKey] || workingVarsDb[pc.token] || EMPTY_META;
                const convUnit = pc.toUnit || "__PRE_CONVERTED__";
                const sym = S._displaySymbols?.[pc.canonicalKey] ||
                    S._displaySymbols?.[pc.token] ||
                    toLatexSymbol(pc.token, workingVarsDb);
                const formattedRaw = formatGivenValue(pc.rawVal, getDisplayMetadata(meta), true, pc.fromUnit, sciOptsFor(pc.token, pc.rawVal, meta));
                const convertedFormatted = fmtSigFig(pc.convertedVal, 6, true, sciOptsFor(pc.token, pc.convertedVal, meta));
                const fromBag = getUnitAtomBag(pc.fromUnit, meta.dimension || null);
                const toBag = getUnitAtomBag(convUnit, meta.dimension || null);
                if (fromBag.kind === "point" || toBag.kind === "point") {
                    const conversionTex = buildTempConversionExpr(pc.rawVal, pc.fromUnit, convUnit, meta.dimension);
                    prepLines.push(`${sym} &= ${conversionTex} = ${convertedFormatted} \\, ${unitToTex(convUnit, false, meta.dimension || null)}`);
                }
                else {
                    const conversion = solveUnitAlgebra(pc.token, { ...evalState, _u: { ...activeUnitMap, [pc.token]: pc.fromUnit, [pc.canonicalKey]: pc.fromUnit } }, pc.token, convUnit, workingVarsDb);
                    prepScalars.push(...(conversion.conversionScalars || []));
                    const unitTex = conversion.tokenMarkup?.[pc.token] ||
                        unitToTex(pc.fromUnit, false, meta.dimension || null);
                    const factorTex = (conversion.tokenConversions?.[pc.token]?.join("") || "") +
                        (conversion.globalConversionTex || "");
                    prepLines.push(`${sym} &= ${formattedRaw} \\, ${unitTex}${factorTex} = ${convertedFormatted} \\, ${unitToTex(convUnit, false, meta.dimension)}`);
                }
                evalState[pc.token] = pc.convertedVal;
                evalState[pc.canonicalKey] = pc.convertedVal;
                activeUnitMap[pc.token] = convUnit;
                activeUnitMap[pc.canonicalKey] = convUnit;
            });
        }
        const reqTargetU = requiredUnits[canonicalTarget] || requiredUnits[targetVar];
        if (reqTargetU && targetUnit && reqTargetU !== targetUnit) {
            rowTargetUnit = reqTargetU;
        }
    }
    else {
        // 1. AST Temperature Typing & Unified Frame Alignment
        const alignLeafToUnit = (key, targetU) => {
            const currU = unitOfKey(key);
            const cKey = resolveCanonicalKey(key, workingVarsDb);
            const meta = workingVarsDb[cKey] || workingVarsDb[key] || EMPTY_META;
            if (!currU || !targetU || currU === targetU || alignedTokens.has(key))
                return;
            const currBag = getUnitAtomBag(currU, meta.dimension || null);
            const targetBag = getUnitAtomBag(targetU, meta.dimension || null);
            if (isDimEqual(currBag.dimMap, targetBag.dimMap) && Math.abs(currBag.scale - targetBag.scale) < 1e-9 && Math.abs(currBag.offset - targetBag.offset) < 1e-9) {
                return;
            }
            const rawVal = evalState[key];
            if (typeof rawVal !== "number")
                return;
            const alignedVal = convertUnitValue(rawVal, currU, targetU, meta.dimension || null);
            const sym = S._displaySymbols?.[cKey] || S._displaySymbols?.[key] || toLatexSymbol(key, workingVarsDb);
            const formattedRaw = formatGivenValue(rawVal, getDisplayMetadata(meta), true, currU, sciOptsFor(key, rawVal, meta));
            const alignedFormatted = fmtSigFig(alignedVal, 6, true, sciOptsFor(key, alignedVal, meta));
            if (currBag.kind === "point" || targetBag.kind === "point") {
                const exprTex = buildTempConversionExpr(rawVal, currU, targetU, meta.dimension || null);
                prepLines.push(`${sym} &= ${exprTex} = ${alignedFormatted} \\, ${unitToTex(targetU, false, meta.dimension || null)}`);
            }
            else {
                const singleConv = solveUnitAlgebra(key, { ...evalState, _u: { ...activeUnitMap, [key]: currU } }, key, targetU, workingVarsDb);
                prepScalars.push(...(singleConv.conversionScalars || []));
                const unitTex = singleConv.tokenMarkup?.[key] || unitToTex(currU, false, meta.dimension || null);
                const convTex = (singleConv.tokenConversions?.[key]?.join("") || "") + (singleConv.globalConversionTex || "");
                prepLines.push(`${sym} &= ${formattedRaw} \\, ${unitTex}${convTex} = ${alignedFormatted} \\, ${unitToTex(targetU, false, meta.dimension)}`);
            }
            alignedTokens.add(key);
            evalState[key] = alignedVal;
            evalState[cKey] = alignedVal;
            activeUnitMap[key] = targetU;
            activeUnitMap[cKey] = targetU;
        };
        const tempInfo = analyzeTempAST(rhsAst, unitOfKey, workingVarsDb);
        const targetKind = targetUnit ? getUnitKind(targetUnit, targetMeta.dimension || null) : "linear";
        // 1a. Lift affine points appearing in multiplicative/power/incompatible contexts to absolute frames
        let absLiftTarget = "K";
        if (targetKind === "point") {
            absLiftTarget = getAbsoluteCompanionUnit(targetUnit);
        }
        else if (tempInfo.liftTokens.size > 0) {
            const counts = new Map();
            for (const t of tempInfo.liftTokens) {
                const a = getAbsoluteCompanionUnit(unitOfKey(t));
                counts.set(a, (counts.get(a) || 0) + 1);
            }
            absLiftTarget = [...counts.entries()].sort((a, b) => (b[1] - a[1]) || (a[0] === "K" ? -1 : 1))[0]?.[0] || "K";
        }
        for (const tok of tempInfo.liftTokens) {
            if (typeof evalState[tok] === "number") {
                alignLeafToUnit(tok, absLiftTarget);
            }
        }
        // 1b. Align unlifted point-temperature groups that share tokens or have mixed units, plus non-point additive groups
        const unliftedPoints = [...tempInfo.pointTokens].filter(t => !tempInfo.liftTokens.has(t) && typeof evalState[t] === "number");
        let rowPointFrame = null;
        if (unliftedPoints.length > 0) {
            const pointUnits = unliftedPoints.map(t => unitOfKey(t));
            const firstU = pointUnits[0] || "";
            const allSamePoint = pointUnits.every(u => u === firstU);
            if (allSamePoint) {
                rowPointFrame = firstU;
            }
            else if (targetKind === "point") {
                rowPointFrame = targetUnit;
            }
            else {
                const counts = new Map();
                for (const u of pointUnits)
                    counts.set(u, (counts.get(u) || 0) + 1);
                const mostCommonPointFrame = [...counts.entries()].sort((a, b) => (b[1] - a[1]) || (getUnitOffset(a[0]) - getUnitOffset(b[0])))[0];
                rowPointFrame = mostCommonPointFrame?.[0] ?? null;
            }
            if (rowPointFrame) {
                for (const tok of unliftedPoints)
                    alignLeafToUnit(tok, rowPointFrame);
            }
        }
        // 1b-pre. Align variables appearing multiple times across expressions so every occurrence shares one unit
        const rhsVarIds = Array.from(new Set(getAstIdentifiers(rhsAst).filter(t => !isReservedMathToken(t))));
        const dimPeers = new Map();
        for (const k of rhsVarIds) {
            if (typeof evalState[k] !== "number")
                continue;
            const u = unitOfKey(k);
            if (!u || u === "dimless" || u === "ratio" || u === "%" || u === "\\%")
                continue;
            const cK = resolveCanonicalKey(k, workingVarsDb);
            const m = workingVarsDb[cK] || workingVarsDb[k] || EMPTY_META;
            const bag = getUnitAtomBag(u, m.dimension || null);
            const dKey = JSON.stringify(Object.entries(bag.dimMap).sort());
            const peers = dimPeers.get(dKey) || [];
            peers.push({ key: k, unit: u, bag, meta: m });
            dimPeers.set(dKey, peers);
        }
        const tBagPre = rowTargetUnit && rowTargetUnit !== "dimless" && rowTargetUnit !== "ratio"
            ? getUnitAtomBag(rowTargetUnit, targetMeta.dimension || null)
            : null;
        const tDimKeyPre = tBagPre ? JSON.stringify(Object.entries(tBagPre.dimMap).sort()) : null;
        for (const [dKey, peers] of dimPeers.entries()) {
            const hasRepeated = peers.some(p => countVariableOccurrences(rhsAst, p.key) > 1);
            if (!hasRepeated)
                continue;
            let frameU = null;
            if (tDimKeyPre && dKey === tDimKeyPre) {
                frameU = rowTargetUnit;
            }
            else {
                const counts = new Map();
                for (const p of peers)
                    counts.set(p.unit, (counts.get(p.unit) || 0) + 1);
                const mostCommonFrame = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
                frameU = mostCommonFrame?.[0] ?? null;
            }
            if (!frameU)
                continue;
            for (const p of peers) {
                if (countVariableOccurrences(rhsAst, p.key) > 1 || peers.length > 1) {
                    if (p.bag.kind === "linear" && getUnitKind(frameU) === "linear") {
                        alignLeafToUnit(p.key, frameU);
                    }
                }
            }
        }
        const alignAdditiveGroups = (node) => {
            if (!node)
                return;
            if (node.type === "group") {
                alignAdditiveGroups(node.expr);
                return;
            }
            if (node.type === "call") {
                alignAdditiveGroups(node.arg);
                return;
            }
            if (node.type !== "binary")
                return;
            if (node.op === "+" || node.op === "-") {
                const leaves = [];
                let pureIds = true;
                const walk = (current) => {
                    const unwrapped = current?.type === "group" ? current.expr : current;
                    if (unwrapped?.type === "binary" && (unwrapped.op === "+" || unwrapped.op === "-")) {
                        walk(unwrapped.left);
                        walk(unwrapped.right);
                        return;
                    }
                    if (unwrapped?.type === "id" && typeof evalState[unwrapped.name] === "number") {
                        leaves.push({ key: unwrapped.name });
                    }
                    else {
                        pureIds = false;
                    }
                };
                walk(node);
                if (pureIds && leaves.length > 1) {
                    const units = leaves.map(leaf => unitOfKey(leaf.key));
                    const firstBag = getUnitAtomBag(units[0] || "");
                    const allShareUnit = units.every(unit => {
                        if (unit && units[0] && getUnitAtomBag(unit).kind !== firstBag.kind)
                            return false;
                        if (!unit && !units[0])
                            return true;
                        if (!unit || !units[0])
                            return false;
                        const bag = getUnitAtomBag(unit);
                        return isDimEqual(firstBag.dimMap, bag.dimMap)
                            && Math.abs(firstBag.scale - bag.scale) < 1e-9
                            && Math.abs(firstBag.offset - bag.offset) < 1e-9;
                    });
                    if (!allShareUnit) {
                        const targetBag = targetUnit ? getUnitAtomBag(targetUnit, targetMeta.dimension || null) : null;
                        const leafBags = units.map(unit => getUnitAtomBag(unit || ""));
                        const sameDimAsTarget = !!targetBag && isDimEqual(firstBag.dimMap, targetBag.dimMap);
                        const firstPointUnit = units.find((unit, index) => leafBags[index]?.kind === "point");
                        const pointFrame = sameDimAsTarget ? toPointUnit(targetUnit) : (firstPointUnit || null);
                        const deltaFrame = toDeltaUnit(pointFrame || units[0] || "");
                        leaves.forEach((leaf, index) => {
                            const kind = leafBags[index]?.kind || "linear";
                            const frame = kind === "point" ? pointFrame
                                : kind === "delta" ? deltaFrame
                                    : (sameDimAsTarget ? targetUnit : (units[0] || null));
                            if (frame)
                                alignLeafToUnit(leaf.key, frame);
                        });
                        return;
                    }
                }
            }
            alignAdditiveGroups(node.left);
            alignAdditiveGroups(node.right);
        };
        alignAdditiveGroups(rhsAst);
        // 1c. Determine the frame in which the main numeric substitution row evaluates
        if (targetKind === "point") {
            if (tempInfo.tempState === "abs" || (tempInfo.liftTokens.size > 0 && unliftedPoints.length === 0)) {
                rowTargetUnit = absLiftTarget;
            }
            else if (unliftedPoints.length > 0) {
                rowTargetUnit = unitOfKey(unliftedPoints[0] || "");
            }
        }
        // 2. Pure AST Additive Factoring (runs BEFORE solveUnitAlgebra so factored groups carry one unit token)
        const factorAdditiveGroups = (node) => {
            if (!node)
                return null;
            if (node.type === "group")
                return { ...node, expr: factorAdditiveGroups(node.expr) };
            if (node.type === "call")
                return { ...node, arg: factorAdditiveGroups(node.arg) };
            if (node.type !== "binary")
                return node;
            if (node.op === "+" || node.op === "-") {
                const leaves = [];
                let pureIds = true;
                const walk = (current, sign) => {
                    const unwrapped = current?.type === "group" ? current.expr : current;
                    if (unwrapped?.type === "binary" && (unwrapped.op === "+" || unwrapped.op === "-")) {
                        walk(unwrapped.left, sign);
                        walk(unwrapped.right, unwrapped.op === "+" ? sign : -sign);
                        return;
                    }
                    if (unwrapped?.type === "id" && typeof evalState[unwrapped.name] === "number") {
                        leaves.push({ key: unwrapped.name, sign });
                    }
                    else {
                        pureIds = false;
                    }
                };
                walk(node, 1);
                if (pureIds && leaves.length > 1) {
                    const units = leaves.map(leaf => unitOfKey(leaf.key));
                    const sharedUnit = units[0] || "";
                    const firstBag = getUnitAtomBag(sharedUnit);
                    const allShareUnit = units.every(unit => {
                        if (unit && sharedUnit && getUnitAtomBag(unit).kind !== firstBag.kind)
                            return false;
                        if (!unit && !sharedUnit)
                            return true;
                        if (!unit || !sharedUnit)
                            return false;
                        const bag = getUnitAtomBag(unit);
                        return isDimEqual(firstBag.dimMap, bag.dimMap)
                            && Math.abs(firstBag.scale - bag.scale) < 1e-9
                            && Math.abs(firstBag.offset - bag.offset) < 1e-9;
                    });
                    if (allShareUnit) {
                        const firstLeaf = leaves[0];
                        if (firstLeaf) {
                            const meta0 = workingVarsDb[firstLeaf.key] || EMPTY_META;
                            const inner = leaves.map((leaf, index) => {
                                const leafMeta = workingVarsDb[leaf.key] || meta0;
                                const leafUnit = unitOfKey(leaf.key);
                                const rawValue = evalState[leaf.key];
                                if (typeof rawValue !== "number")
                                    return "";
                                let valueText = formatGivenValue(rawValue, getDisplayMetadata(leafMeta), true, leafUnit, sciOptsFor(leaf.key, rawValue, leafMeta));
                                let effectiveSign = leaf.sign;
                                if (valueText.startsWith("-")) {
                                    valueText = valueText.slice(1);
                                    effectiveSign = -effectiveSign;
                                }
                                const signText = index === 0 ? (effectiveSign < 0 ? "-" : "") : (effectiveSign < 0 ? " - " : " + ");
                                return `${signText}${valueText}`;
                            }).join("");
                            const factoredId = `__factored_${leaves.map(leaf => leaf.key).join("_")}`;
                            const groupTemp = analyzeTempAST(node, unitOfKey, workingVarsDb);
                            const factoredUnit = groupTemp.tempState === "delta" && getUnitKind(sharedUnit, meta0.dimension || null) === "point"
                                ? toDeltaUnit(sharedUnit)
                                : sharedUnit;
                            factoredInfo[factoredId] = { inner, unit: factoredUnit, dimension: meta0.dimension || null };
                            activeUnitMap[factoredId] = factoredUnit;
                            workingVarsDb[factoredId] = { unit: factoredUnit, ...(meta0.dimension ? { dimension: meta0.dimension } : {}) };
                            return { type: "id", name: factoredId };
                        }
                    }
                }
            }
            return {
                ...node,
                left: factorAdditiveGroups(node.left),
                right: factorAdditiveGroups(node.right)
            };
        };
        rhsAst = factorAdditiveGroups(rhsAst);
        // 3. Unit Algebra & Constant System Equivalence Insight (targeting rowTargetUnit)
        unitAnalysis = solveUnitAlgebra(rhsAst, { ...evalState, _u: activeUnitMap }, targetVar, rowTargetUnit, workingVarsDb);
        // Infer a stable composite RHS frame for linear quantities whose canonical
        // target differs by a recognized scale. Affine temperature frames are excluded:
        // their point/delta semantics are handled by the temperature-alignment path.
        const originalAnalysis = unitAnalysis;
        const originalRowTargetUnit = rowTargetUnit;
        const inferredResultUnit = unitAnalysis.resultUnit;
        const targetDimension = targetMeta.dimension || null;
        const frameSignature = (unit) => {
            if (!unit)
                return null;
            const bag = getUnitAtomBag(unit, targetDimension);
            if (bag.isUnknown || !Number.isFinite(bag.scale) || bag.scale <= 0)
                return null;
            return JSON.stringify([
                bag.kind,
                bag.quantityKind || null,
                Object.entries(bag.dimMap || {}).sort(([a], [b]) => a.localeCompare(b)),
                Number(bag.scale.toPrecision(12)),
                Number((bag.offset || 0).toPrecision(12))
            ]);
        };
        const isEligibleResultFrame = (unit) => {
            if (!unit || !targetUnit || unit === "dimless" || unit === "ratio")
                return false;
            const resultBag = getUnitAtomBag(unit, targetDimension);
            const targetBag = getUnitAtomBag(targetUnit, targetDimension);
            const resultAtoms = parseUnitToSemanticAST(unit, targetDimension);
            if (resultBag.isUnknown || targetBag.isUnknown
                || resultBag.kind !== "linear" || targetBag.kind !== "linear"
                || !resultFrameQuantityCompatible(resultBag, targetBag, targetDimension)
                || resultAtoms.length <= 1
                || (!isDimEqual(resultBag.dimMap, targetBag.dimMap)
                    && !isAngleEquivalentFrame(unit, targetUnit, targetDimension))
                || !(resultBag.scale > 0) || !(targetBag.scale > 0)) {
                return false;
            }
            const ratio = resultBag.scale / targetBag.scale;
            const magnitude = ratio >= 1 ? ratio : 1 / ratio;
            return isCanonicalScaleFactor(magnitude);
        };
        // Never infer a linear frame for temperature: Celsius/Fahrenheit/Kelvin
        // point conversions require affine offsets and must remain explicit.
        if (targetKind !== "point"
            && targetDimension !== DIMENSIONS.TEMPERATURE
            && isEligibleResultFrame(inferredResultUnit)) {
            const visitedFrames = new Set();
            let candidateUnit = inferredResultUnit;
            let stableAnalysis = null;
            while (candidateUnit) {
                const candidateSignature = frameSignature(candidateUnit);
                if (!candidateSignature || visitedFrames.has(candidateSignature))
                    break;
                visitedFrames.add(candidateSignature);
                const candidateAnalysis = solveUnitAlgebra(rhsAst, { ...evalState, _u: activeUnitMap }, targetVar, candidateUnit, workingVarsDb);
                const nextUnit = candidateAnalysis.resultUnit;
                if (frameSignature(nextUnit) === candidateSignature) {
                    stableAnalysis = candidateAnalysis;
                    rowTargetUnit = candidateUnit;
                    break;
                }
                if (!isEligibleResultFrame(nextUnit))
                    break;
                candidateUnit = nextUnit;
            }
            if (stableAnalysis) {
                unitAnalysis = stableAnalysis;
            }
            else {
                // On a cycle or unstable frame, retain the original analysis and target.
                unitAnalysis = originalAnalysis;
                rowTargetUnit = originalRowTargetUnit;
            }
        }
        const activeTokens = Array.from(new Set(getAstIdentifiers(rhsAst).filter(t => !isReservedMathToken(t) && !factoredInfo[t])));
        let baselineItems = countConversionItems(unitAnalysis);
        for (const tok of activeTokens) {
            const cKey = resolveCanonicalKey(tok, workingVarsDb);
            const constEntry = getConstantMetadata(cKey) || getConstantMetadata(tok);
            if (!constEntry || !constEntry.unitSI || !constEntry.unitUS || constEntry.unitSI === constEntry.unitUS)
                continue;
            const currU = unitOfKey(tok);
            const altU = currU === constEntry.unitSI ? constEntry.unitUS : (currU === constEntry.unitUS ? constEntry.unitSI : null);
            if (!altU || currU === altU)
                continue;
            const currBag = getUnitAtomBag(currU, constEntry.dimension);
            const altBag = getUnitAtomBag(altU, constEntry.dimension);
            if (!isDimEqual(currBag.dimMap, altBag.dimMap))
                continue;
            const tokConvs = unitAnalysis.tokenConversions?.[tok]?.length || 0;
            if (tokConvs < 2 && !(activeTokens.length === 1 && unitAnalysis.globalConversionTex))
                continue;
            const testAnalysis = solveUnitAlgebra(rhsAst, { ...evalState, _u: { ...activeUnitMap, [tok]: altU, [cKey]: altU } }, targetVar, rowTargetUnit, workingVarsDb);
            const testItems = countConversionItems(testAnalysis);
            if (testItems < baselineItems) {
                const rawVal = evalState[tok];
                if (typeof rawVal !== "number")
                    continue;
                const altVal = formatValueInUnit(valueToCoherentBase(rawVal, currU, constEntry.dimension), altU, constEntry.dimension);
                const sym = S._displaySymbols?.[cKey] || S._displaySymbols?.[tok] || toLatexSymbol(tok, workingVarsDb);
                const meta = workingVarsDb[cKey] || workingVarsDb[tok] || constEntry;
                const currFormatted = formatGivenValue(rawVal, getDisplayMetadata(meta), true, currU);
                const altFormatted = fmtScale(altVal, true);
                prepLines.push(`${sym} &= ${currFormatted} \\, ${unitToTex(currU, false, constEntry.dimension)} = ${altFormatted} \\, ${unitToTex(altU, false, constEntry.dimension)}`);
                evalState[tok] = altVal;
                evalState[cKey] = altVal;
                activeUnitMap[tok] = altU;
                activeUnitMap[cKey] = altU;
                useScaleFmtFor.add(tok);
                useScaleFmtFor.add(cKey);
                unitAnalysis = testAnalysis;
                baselineItems = testItems;
            }
        }
    }
    // 4. Build Localized Substitution Mapping with explicit `\,` spacing
    const subsMap = {};
    for (const [k, v] of Object.entries(evalState)) {
        if (typeof v === "number") {
            const meta = workingVarsDb[k] || EMPTY_META;
            const activeUnit = activeUnitMap[k] || meta.unit || "";
            const formattedNum = useScaleFmtFor.has(k)
                ? fmtScale(v, true)
                : formatGivenValue(v, getDisplayMetadata(meta), true, activeUnit, sciOptsFor(k, v, meta));
            const unitMarkup = unitAnalysis.tokenMarkup?.[k] || "";
            const inlineConv = unitAnalysis.tokenConversions?.[k] ? unitAnalysis.tokenConversions[k].join("") : "";
            if (unitMarkup !== "" || inlineConv !== "") {
                subsMap[k] = `${formattedNum} \\, ${unitMarkup}${inlineConv}`;
            }
            else {
                subsMap[k] = formattedNum;
            }
        }
    }
    for (const [factoredId, info] of Object.entries(factoredInfo)) {
        const uTex = unitAnalysis.tokenMarkup?.[factoredId] !== undefined
            ? unitAnalysis.tokenMarkup[factoredId]
            : unitToTex(info.unit, false, info.dimension);
        const groupConv = (unitAnalysis.tokenConversions?.[factoredId] || []).join("");
        subsMap[factoredId] = uTex ? `(${info.inner})\\,${uTex}${groupConv}` : `(${info.inner})${groupConv}`;
    }
    // 5. Vertical Equation Formatting & Implication Arrow Logic
    const symRhs = casToTex(formulaRhs, varsDb);
    const displayCanonical = canonicalTex || casToTex(baseFormula, varsDb);
    const formulaLhs = baseFormula && baseFormula.includes("=")
        ? (baseFormula.split("=")[0] || "").trim()
        : "";
    const isAlreadyIsolated = formulaLhs !== "" && (formulaLhs === targetVar ||
        resolveCanonicalKey(formulaLhs, varsDb) === canonicalTarget);
    // A trailing conversion factor is a multiplier: it must bind the whole RHS,
    // so an additive root (a ± b) is grouped before the factor is attached.
    const rootNode = unwrapGroup(rhsAst);
    const needsRootGroup = !!unitAnalysis.globalConversionTex
        && rootNode?.type === "binary"
        && (rootNode.op === "+" || rootNode.op === "-");
    const numTex = astToLatex(needsRootGroup ? { type: "group", expr: rhsAst } : rhsAst, subsMap, workingVarsDb)
        + (unitAnalysis.globalConversionTex || "");
    // 6. Final Boxed Answer & Post-Conversion Row
    const targetIsLearnerKnown = Number.isFinite(evalState[canonicalTarget]) ||
        Number.isFinite(evalState[targetVar]);
    const suppressTargetResult = step.suppressTargetResultUntilKnown === true && !targetIsLearnerKnown;
    const val = suppressTargetResult
        ? undefined
        : (overrides[canonicalTarget] ?? S[canonicalTarget] ?? step.expectedVal);
    const formattedVal = typeof val === "number"
        ? fmtSigFig(val, 6, true, sciOptsFor(canonicalTarget, val, targetMeta))
        : String(val);
    const tDim = targetMeta.dimension;
    const rowFrameBag = rowTargetUnit ? getUnitAtomBag(rowTargetUnit, tDim || null) : null;
    const targetFrameBag = targetUnit ? getUnitAtomBag(targetUnit, tDim || null) : null;
    const requiredTargetScaleApplied = !!(requiredUnits && typeof requiredUnits === "object"
        && Number.isFinite(unitAnalysis?.numericConversionFactor)
        && Math.abs(unitAnalysis.numericConversionFactor - 1) > 1e-12);
    const needsPostConv = Boolean(!suppressTargetResult && !requiredTargetScaleApplied && typeof val === "number" && Number.isFinite(val)
        && rowTargetUnit && targetUnit && rowTargetUnit !== targetUnit
        && rowFrameBag && targetFrameBag
        && !rowFrameBag.isUnknown && !targetFrameBag.isUnknown
        && resultFrameQuantityCompatible(rowFrameBag, targetFrameBag, tDim)
        && (isDimEqual(rowFrameBag.dimMap, targetFrameBag.dimMap)
            || isAngleEquivalentFrame(rowTargetUnit, targetUnit, tDim))
        && (!isAngleEquivalentFrame(rowTargetUnit, targetUnit, tDim)
            || Math.abs(rowFrameBag.scale / targetFrameBag.scale - 1) > 1e-9)
        && isUnitFrameChange(rowTargetUnit, targetUnit, tDim));
    const rows = [...prepLines];
    const shouldBreakVertical = prepLines.length > 0
        || needsPostConv
        || numTex.includes("\\cfrac")
        || numTex.includes("\\cdot")
        || numTex.length > 45;
    if (isAlreadyIsolated || !baseFormula) {
        if (shouldBreakVertical && displayCanonical.includes("=")) {
            const eqIdx = displayCanonical.indexOf("=");
            const alignedCanonical = `${displayCanonical.slice(0, eqIdx).trim()} &= ${displayCanonical.slice(eqIdx + 1).trim()}`;
            rows.push(alignedCanonical, `&= ${numTex}`);
        }
        else {
            rows.push(`${displayCanonical} &= ${numTex}`);
        }
    }
    else {
        rows.push(`${displayCanonical} \\;\\Rightarrow\\; ${targetSymbol} &= ${symRhs}`, `&= ${numTex}`);
    }
    // Append an explicit conversion row whenever the calculation frame differs
    // from the boxed unit, for both linear scales and affine temperature frames.
    const postConvScalars = [];
    if (needsPostConv && typeof val === "number" && rowFrameBag && targetFrameBag) {
        const rowVal = isAngleEquivalentFrame(rowTargetUnit, targetUnit, tDim)
            ? val * targetFrameBag.scale / rowFrameBag.scale
            : convertUnitValue(val, targetUnit, rowTargetUnit, tDim);
        const postConv = buildUnitFrameConversion(rowVal, rowTargetUnit, targetUnit, tDim);
        rows.push(`&= ${postConv.tex}`);
        postConvScalars.push(...postConv.scalars);
    }
    let unitTex = "";
    if (targetUnit && targetUnit !== "dimless" && targetUnit !== "ratio") {
        if (targetUnit === "deg" || targetUnit === "°") {
            unitTex = "°";
        }
        else if (targetUnit === "%") {
            unitTex = "\\text{\\%}";
        }
        else {
            unitTex = unitToTex(targetUnit, true);
        }
    }
    const finalLine = unitTex
        ? (unitTex === "°" ? `${targetSymbol} &= \\boxed{${formattedVal}°}` : `${targetSymbol} &= \\boxed{${formattedVal} \\, ${unitTex}}`)
        : `${targetSymbol} &= \\boxed{${formattedVal}}`;
    if (!suppressTargetResult)
        rows.push(finalLine);
    const outputConversionFactor = unitAnalysis?.numericConversionFactor;
    const outputConversionScalars = typeof outputConversionFactor === "number"
        && Number.isFinite(outputConversionFactor)
        && outputConversionFactor > 0
        && Math.abs(outputConversionFactor - 1) > 1e-12
        ? [outputConversionFactor < 1 ? 1 / outputConversionFactor : outputConversionFactor]
        : [];
    const allScalars = [
        ...prepScalars,
        ...(unitAnalysis?.conversionScalars || []),
        ...outputConversionScalars,
        ...postConvScalars
    ];
    return {
        tex: `$$\\begin{aligned}\n  ${rows.join(" \\\\[6pt]\n  ")}\n\\end{aligned}$$`,
        unitAnalysis,
        conversionScalars: allScalars,
        hasPrepOrFactor: prepLines.length > 0 || Object.keys(factoredInfo).length > 0 || needsPostConv,
        hasPostConversion: needsPostConv
    };
}
