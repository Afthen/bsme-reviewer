import type { MathAst } from "@cas/ast.js";
import type { VariableDatabase } from "@cas/algebra.js";
import type { EquationEntityLike } from "@core/knowledge/equation.js";
import type { DerivationDefinition, UnitMap } from "@core/knowledge/relation_builder.js";
import type {
    ComposedEquation, ComposedEquationParts, ProblemStep, ProblemSystem,
    SolutionDerivationInput, SolutionDerivationLayers
} from "@core/problem/problem_types.js";

/**
  * Compose the symbolic application layer from an authored canonical equation
  * derivation graph. Numeric substitution is delegated to the existing
  * learner-knowledge projection and aligned derivation renderer.
  */
import {
    parseMathAST, astToExprStr, astHasVariable, countVariableOccurrences,
    getAstIdentifiers, unwrapGroup
} from "@cas/ast.js";
import { astToLatex } from "@cas/latex.js";
import { isolateVariable, resolveCanonicalKey } from "@cas/algebra.js";
import { getDerivationGraph } from "@core/knowledge/equation.js";

function activeEquation(equation: EquationEntityLike | undefined, system: ProblemSystem): EquationEntityLike | null {
    if (!equation) return null;
    const systemMode = system?.sys;
    const variant = systemMode ? equation.variants?.[systemMode] : undefined;
    return variant ? { ...equation, ...variant } : equation;
}

function equationParts(equation: ProblemStep | EquationEntityLike | null | undefined): ComposedEquationParts | null {
    const formulaValue = equation?.baseFormula || equation?.formula;
    const formula = typeof formulaValue === "string" ? formulaValue : "";
    const separator = formula.indexOf("=");
    if (separator <= 0 || formula.indexOf("=", separator + 1) >= 0) return null;
    const lhs = parseMathAST(formula.slice(0, separator).trim());
    const rhs = parseMathAST(formula.slice(separator + 1).trim());
    if (!lhs || !rhs) return null;
    const output = unwrapGroup(lhs);
    if (output?.type !== "id" || astHasVariable(rhs, output.name)) return null;
    return { lhs, rhs, outputVar: output.name };
}

/** Simultaneous identifier substitution; replacement trees are not re-walked. */
function substituteIdentifier(node: MathAst | null, identifier: string, replacement: MathAst): MathAst | null {
    if (!node) return null;
    if (node.type === "id") {
        return node.name === identifier
            ? { type: "group", expr: structuredCloneAst(replacement) }
            : { ...node };
    }
    if (node.type === "group") {
        const expr = substituteIdentifier(node.expr, identifier, replacement);
        return expr ? { type: "group", expr } : null;
    }
    if (node.type === "call") {
        const arg = substituteIdentifier(node.arg, identifier, replacement);
        return arg ? { type: "call", fn: node.fn, arg } : null;
    }
    if (node.type === "binary") {
        const left = substituteIdentifier(node.left, identifier, replacement);
        const right = substituteIdentifier(node.right, identifier, replacement);
        if (!left || !right) return null;
        return { type: "binary", op: node.op, left, right };
    }
    return { ...node };
}

function structuredCloneAst(node: MathAst | null): MathAst | null {
    if (!node) return null;
    if (node.type === "group") {
        const expr = structuredCloneAst(node.expr);
        return expr ? { type: "group", expr } : null;
    }
    if (node.type === "call") {
        const arg = structuredCloneAst(node.arg);
        return arg ? { type: "call", fn: node.fn, arg } : null;
    }
    if (node.type === "binary") {
        const left = structuredCloneAst(node.left);
        const right = structuredCloneAst(node.right);
        if (!left || !right) return null;
        return { type: "binary", op: node.op, left, right };
    }
    return { ...node };
}

function unitRequirements(equation: ProblemStep | EquationEntityLike | null | undefined): UnitMap {
    const unitContract = (equation as (ProblemStep & { unitContract?: { units?: UnitMap } }) | null | undefined)?.unitContract;
    return equation?.requiredUnits || unitContract?.units || {};
}

function mergeUnitRequirements(target: Record<string, string>, source: UnitMap | undefined): boolean {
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
    derivation = step?.derivation ?? undefined,
    equations = [],
    relations = [],
    system = {},
    varsDb = {},
    knownVariables = []
} : SolutionDerivationInput = {}): SolutionDerivationLayers | null {
    if (!step?.targetVar || !derivation || !Array.isArray(equations)) return null;

    const graph = getDerivationGraph(derivation);
    if (!graph.nodes.length || !graph.edges.length) return null;

    const inventory = new Map<string, EquationEntityLike>();
    for (const equation of [...equations, ...relations]) {
        if (equation?.id && !inventory.has(equation.id)) inventory.set(equation.id, equation);
    }

    const targetIds = new Set([step.eqId, step.id, step.masteryId].filter((id): id is string => typeof id === "string" && id.length > 0));
    const targetNode = graph.nodes.find(node => targetIds.has(node.equationId));
    if (!targetNode) return null;

    const knownValues = [...knownVariables];
    const learnerKnown = new Set(knownValues
        .map(key => resolveCanonicalKey(key, varsDb))
        .filter(Boolean));

    const composed = new Map<string, ComposedEquation>();
    const requiredUnits: Record<string, string> = {};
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
        // derivation frontier. Its source equation is not expanded here.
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
            const substitutedLhs = substituteIdentifier(lhs, parent.outputVar, parent.rhs);
            const substitutedRhs = substituteIdentifier(rhs, parent.outputVar, parent.rhs);
            if (!substitutedLhs || !substitutedRhs) return null;
            lhs = substitutedLhs;
            rhs = substitutedRhs;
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
        equationTex: `${step.targetVar} = ${isolated.isolatedRhs}`,
        ...(Object.keys(requiredUnits).length ? { requiredUnits } : {}),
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
