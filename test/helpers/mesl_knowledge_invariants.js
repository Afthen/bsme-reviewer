import assert from "node:assert/strict";
import { discoverEngineeringKnowledgeStructures } from "../../src/core/knowledge/engineering_theory.js";
/** Shared acceptance invariant; course suites retain their own facts and independent oracles. */
export function assertCanonicalKnowledge(theory, expectedCounts = {}) {
    for (const key of ["models", "quantities", "relations", "constraints"]) {
        if (expectedCounts[key] !== undefined)
            assert.equal(theory[key].length, expectedCounts[key], `unexpected canonical ${key} count`);
    }
    assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"), JSON.stringify(theory.relations.filter(relation => relation.expression.status !== "parsed").map(relation => ({ id: relation.sourceRelationId, expression: relation.expression }))));
    assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0), "all relation-local quantity references must resolve within their canonical model");
    assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"), "every relation must retain explicit provenance");
    assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"), JSON.stringify(theory.quantities.filter(quantity => quantity.unitSemantics.status !== "known").map(quantity => ({ symbol: quantity.symbol, unit: quantity.unit }))));
    assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"), "MESL constraints must have typed, inspectable semantics");
    const discovered = discoverEngineeringKnowledgeStructures(theory);
    assert.equal(discovered.version, 1);
    assert.equal(discovered.diagnostics.unsupportedRelationCount, 0);
    assert.equal(discovered.diagnostics.opaqueConstraintCount, 0);
    assert.equal(discovered.diagnostics.unknownUnitQuantityCount, 0);
    return discovered;
}
