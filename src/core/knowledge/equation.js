/**
 * Canonical equation entities and their graph projections.
 *
 * An equation exists independently of whether the numerical solver can consume it.
 * Solver-capable equations are projected into the relation graph; all equations
 * remain available to taxonomy, derivations, and reference resolution.
 */
import { defineRelation } from "./relation_builder.js";
import { auditEquationEntity } from "../../cas/units/dimensional_analysis.js";
import { parseMathAST, getAstIdentifiers } from "../../cas/ast.js";
import { resolveCanonicalKey, isReservedMathToken } from "../../cas/algebra.js";
const EMPTY_VARS_DB = Object.freeze({});
const DIMENSIONAL_ADMISSION_CACHE = new WeakMap();
/**
 * Cache admission by both equation identity and variable-schema identity.
 * Reusing an equation with a different schema must never reuse stale audit results.
 */
function cacheDimensionalAdmission(equation, varsDb, result) {
    let bySchema = DIMENSIONAL_ADMISSION_CACHE.get(equation);
    if (!bySchema) {
        bySchema = new WeakMap();
        DIMENSIONAL_ADMISSION_CACHE.set(equation, bySchema);
    }
    bySchema.set(varsDb, result);
}
export function defineEquation(spec = {}, options = {}) {
    const { id, name, canonicalTex } = spec;
    if (typeof id !== "string" || !id.trim())
        throw new Error("Equation requires a non-empty globally unique id.");
    if (typeof name !== "string" || !name.trim())
        throw new Error(`Equation [${id}] requires a non-empty name.`);
    if (typeof canonicalTex !== "string" || !canonicalTex.trim())
        throw new Error(`Equation [${id}] requires canonicalTex.`);
    const solverSpec = spec.solver || ((spec.formula || spec.baseFormula) ? spec : null);
    const derivation = spec.derivation;
    const kind = typeof spec.kind === "string" && spec.kind.trim() ? spec.kind : "principle";
    if (solverSpec) {
        const { solver: _solver, ...baseSpec } = spec;
        void _solver;
        const formula = solverSpec.formula || solverSpec.baseFormula;
        if (typeof formula !== "string") {
            throw new Error(`Equation [${id}] requires a solver formula.`);
        }
        const relationSpec = {
            ...baseSpec, ...solverSpec, id, name, canonicalTex,
            formula,
            ...(derivation ? { derivation } : {})
        };
        const compiled = defineRelation(relationSpec, options);
        const relations = Array.isArray(compiled) ? compiled : [compiled];
        const entities = relations.map(relation => Object.freeze({
            ...relation, kind, mastery: spec.mastery ?? true, solverCapable: true,
            ...(derivation ? { derivation } : {})
        }));
        return Array.isArray(compiled) ? Object.freeze(entities) : entities[0];
    }
    const classification = spec.classification || "universal";
    return Object.freeze({
        id, name, canonicalTex, kind, mastery: spec.mastery === true,
        solverCapable: false,
        classification,
        ...(spec.requiredUnits ? { unitContract: Object.freeze({ strict: true, units: spec.requiredUnits }) } : {}),
        ...(derivation ? { derivation } : {}),
        ...(spec.provenance ? { provenance: spec.provenance } : {})
    });
}
function isStrictDimensionalEquation(equation) {
    return Boolean(equation?.requiredUnits != null ||
        equation?.unitContract?.strict === true ||
        Object.values(equation?.variants || {}).some(variant => variant?.requiredUnits != null || variant?.unitContract?.strict === true));
}
function strictUnitsFor(equation, variant = null) {
    if (variant?.requiredUnits != null)
        return variant.requiredUnits;
    if (variant?.unitContract?.strict)
        return variant.unitContract.units ?? null;
    if (equation.requiredUnits != null)
        return equation.requiredUnits;
    if (equation.unitContract?.strict)
        return equation.unitContract.units ?? null;
    return null;
}
function auditStrictSurface(formula, units, varsDb, surface, audit) {
    if (!units || typeof units !== "object" || Array.isArray(units) || Object.keys(units).length === 0) {
        return Object.freeze({ status: "unknown", surface, reason: "Strict unit contract is missing or empty." });
    }
    if (typeof formula !== "string" || !formula.includes("=")) {
        return Object.freeze({ status: "unknown", surface, reason: "Strict equation surface has no auditable equality formula." });
    }
    const separator = formula.indexOf("=");
    const lhs = parseMathAST(formula.slice(0, separator).trim());
    const rhs = parseMathAST(formula.slice(separator + 1).trim());
    if (!lhs || lhs.type !== "id" || !rhs) {
        return Object.freeze({ status: "unknown", surface, reason: "Strict equation surface requires one declared output and a parseable RHS." });
    }
    const requiredTokens = new Set([
        lhs.name,
        ...getAstIdentifiers(rhs).filter(token => !isReservedMathToken(token))
    ]);
    const missing = [];
    for (const token of requiredTokens) {
        const canonical = resolveCanonicalKey(token, varsDb);
        if (!Object.hasOwn(units, token) && !Object.hasOwn(units, canonical))
            missing.push(token);
    }
    if (missing.length) {
        return Object.freeze({
            status: "unknown",
            surface,
            missingUnits: Object.freeze(missing.sort()),
            reason: `Strict unit contract omits required token(s): ${missing.sort().join(", ")}.`
        });
    }
    const auditReason = audit.reason || audit.errors?.join("; ") ||
        (audit.unresolved?.length ? `Unknown or unregistered unit/token(s): ${audit.unresolved.join(", ")}.` : "") ||
        (audit.status !== "consistent" ? `Dimensional audit status: ${audit.status}.` : null);
    return Object.freeze({ ...audit, surface, ...(auditReason ? { reason: auditReason } : {}) });
}
/**
 * Attach the authoritative dimensional audit and solver-admission decision.
 * A strict equation is admitted only when every strict base/system surface has
 * a complete registered unit map and a consistent dimensional audit.
 */
export function applyDimensionalSolverAdmission(equation, varsDb = EMPTY_VARS_DB) {
    if (!equation || typeof equation !== "object" || !Array.isArray(equation.nodes))
        return equation;
    const schema = varsDb && typeof varsDb === "object" ? varsDb : EMPTY_VARS_DB;
    const cached = DIMENSIONAL_ADMISSION_CACHE.get(equation)?.get(schema);
    if (cached)
        return cached;
    const dimensionalAudit = auditEquationEntity(equation, schema);
    const strict = isStrictDimensionalEquation(equation);
    const baseIsStrict = equation.requiredUnits != null || equation.unitContract?.strict === true;
    const audits = [];
    if (baseIsStrict) {
        audits.push(auditStrictSurface(equation.baseFormula, strictUnitsFor(equation), schema, "base", dimensionalAudit.base));
    }
    else {
        audits.push(Object.freeze({ ...dimensionalAudit.base, surface: "base" }));
    }
    for (const [system, variant] of Object.entries(equation.variants || {})) {
        const variantIsStrict = variant?.requiredUnits != null ||
            variant?.unitContract?.strict === true || baseIsStrict;
        const variantAudit = dimensionalAudit.variants[system] ||
            { status: "unknown", reason: "Variant audit is missing." };
        audits.push(variantIsStrict
            ? auditStrictSurface(variant.baseFormula || variant.formula, strictUnitsFor(equation, variant), schema, system, variantAudit)
            : Object.freeze({ ...variantAudit, surface: system }));
    }
    // A known mismatch is never solver-admissible, even without an explicit
    // requiredUnits map. Unknown audits remain compatible only for legacy,
    // non-strict equations; strict contracts fail closed on every unknown.
    const failures = audits.filter(audit => audit.status === "mismatch" || (strict && audit.status !== "consistent"));
    const explicitlyNonSolver = equation.solverCapable === false;
    const admitted = !explicitlyNonSolver && failures.length === 0;
    const reason = failures.length
        ? failures.map(failure => `${failure.surface}: ${failure.reason || failure.status}`).join("; ")
        : explicitlyNonSolver
            ? "equation-explicitly-non-solver-capable"
            : audits.some(audit => audit.status === "unknown")
                ? "non-strict-dimensional-audit-unknown"
                : null;
    const result = Object.freeze({
        equationId: equation.id,
        dimensionalAudit,
        solverCapable: admitted,
        solverAdmission: Object.freeze({
            admitted,
            strict,
            reason,
            audits: Object.freeze(audits)
        }),
        ...(failures.length ? {
            solverExclusion: Object.freeze({
                code: strict ? "STRICT_DIMENSIONAL_AUDIT_FAILED" : "DIMENSIONAL_MISMATCH",
                message: reason ?? "Dimensional solver admission failed.",
                failures: Object.freeze(failures)
            })
        } : {})
    });
    cacheDimensionalAdmission(equation, schema, result);
    return result;
}
export function isSolverEquation(equation) {
    return Boolean(equation && equation.solverCapable !== false &&
        typeof equation.baseFormula === "string" && Array.isArray(equation.nodes));
}
export function getSolverRelations(equations = [], varsDb = EMPTY_VARS_DB) {
    const relations = [];
    const visit = (items) => {
        for (const equation of items) {
            if (Array.isArray(equation)) {
                visit(equation);
                continue;
            }
            if (!equation || typeof equation !== "object")
                continue;
            const candidate = equation;
            if (!isSolverEquation(candidate))
                continue;
            const admission = applyDimensionalSolverAdmission(candidate, varsDb || EMPTY_VARS_DB);
            if (admission && "solverAdmission" in admission &&
                admission.solverAdmission.admitted) {
                // The solver graph is a projection of the canonical inventory. Keep
                // the original entity identity; dimensional metadata lives in the
                // schema-keyed admission cache, not on a topic-specific equation clone.
                relations.push(candidate);
            }
        }
    };
    visit(equations);
    return Object.freeze(relations);
}
function derivationNodes(derivation) {
    if (!derivation || typeof derivation !== "object")
        return [];
    if (Array.isArray(derivation.nodes))
        return [...derivation.nodes];
    if (Array.isArray(derivation.steps))
        return derivation.steps.map((step, index) => ({
            ...step, id: step.id || `step_${index + 1}`
        }));
    return [];
}
function derivationEdges(derivation, nodes) {
    if (Array.isArray(derivation?.edges))
        return [...derivation.edges];
    if (!Array.isArray(derivation?.steps))
        return [];
    return nodes.slice(1).map((node, index) => ({
        from: nodes[index].id,
        to: node.id,
        operation: "continues"
    }));
}
/** Validate equation identities and all derivation graph references in one topic. */
export function validateEquationDerivations(equations = []) {
    if (!Array.isArray(equations))
        throw new TypeError("equations must be an array.");
    const byId = new Map();
    for (const equation of equations) {
        if (!equation || typeof equation.id !== "string" || !equation.id.trim()) {
            throw new Error("Equation inventory contains an entry without a valid id.");
        }
        if (byId.has(equation.id))
            throw new Error(`Duplicate equation id [${equation.id}] in one topic.`);
        if (typeof equation.name !== "string" || !equation.name.trim() ||
            typeof equation.canonicalTex !== "string" || !equation.canonicalTex.trim()) {
            throw new Error(`Equation [${equation.id}] requires name and canonicalTex.`);
        }
        byId.set(equation.id, equation);
    }
    function validateDerivation(ownerId, derivation) {
        if (!derivation)
            return;
        const nodes = derivationNodes(derivation);
        if (!nodes.length)
            throw new Error(`Derivation on equation [${ownerId}] requires nodes.`);
        const nodeIds = new Set();
        for (const node of nodes) {
            if (!node || typeof node.id !== "string" || !node.id.trim()) {
                throw new Error(`Derivation on equation [${ownerId}] has a node without an id.`);
            }
            if (nodeIds.has(node.id))
                throw new Error(`Derivation on equation [${ownerId}] has duplicate node [${node.id}].`);
            nodeIds.add(node.id);
            if (typeof node.equationId !== "string" || !byId.has(node.equationId)) {
                throw new Error(`Derivation on equation [${ownerId}] references missing equation [${node.equationId}].`);
            }
        }
        const edges = derivationEdges(derivation, nodes);
        const indegree = new Map(nodes.map(node => [node.id, 0]));
        const outgoing = new Map(nodes.map(node => [node.id, []]));
        for (const edge of edges) {
            if (!edge || !nodeIds.has(edge.from) || !nodeIds.has(edge.to) || edge.from === edge.to) {
                throw new Error(`Derivation on equation [${ownerId}] has an invalid edge.`);
            }
            outgoing.get(edge.from)?.push(edge.to);
            indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
        }
        const queue = nodes.filter(node => indegree.get(node.id) === 0).map(node => node.id);
        let visited = 0;
        while (queue.length) {
            const id = queue.shift();
            if (!id)
                continue;
            visited++;
            for (const next of outgoing.get(id) ?? []) {
                indegree.set(next, (indegree.get(next) ?? 0) - 1);
                if (indegree.get(next) === 0)
                    queue.push(next);
            }
        }
        if (visited !== nodes.length)
            throw new Error(`Derivation on equation [${ownerId}] contains a cycle.`);
    }
    for (const equation of equations) {
        validateDerivation(equation.id, equation.derivation);
        const variants = equation.variants ?? {};
        for (const system of Object.keys(variants)) {
            const variant = variants[system];
            if (variant?.derivation)
                validateDerivation(`${equation.id}[${system}]`, variant.derivation);
        }
    }
    return true;
}
export function getDerivationGraph(derivation = {}) {
    const nodes = derivationNodes(derivation);
    const edges = derivationEdges(derivation, nodes);
    const byId = new Map(nodes.map(node => [node.id, node]));
    const indegree = new Map(nodes.map(node => [node.id, 0]));
    const outgoing = new Map(nodes.map(node => [node.id, []]));
    for (const edge of edges) {
        if (!byId.has(edge.from) || !byId.has(edge.to))
            continue;
        outgoing.get(edge.from)?.push(edge.to);
        indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
    }
    const queue = nodes.filter(node => indegree.get(node.id) === 0).map(node => node.id);
    const ordered = [];
    while (queue.length) {
        const id = queue.shift();
        if (!id)
            continue;
        const node = byId.get(id);
        if (node)
            ordered.push(node);
        for (const next of outgoing.get(id) ?? []) {
            indegree.set(next, (indegree.get(next) ?? 0) - 1);
            if (indegree.get(next) === 0)
                queue.push(next);
        }
    }
    if (ordered.length !== nodes.length)
        throw new Error("Cannot render a cyclic equation derivation graph.");
    return { nodes: ordered, edges, byId };
}
