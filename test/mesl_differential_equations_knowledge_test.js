import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "../src/curriculum/mesl/differential_equations.js";
test("MESL differential equations enter canonical knowledge with first/second-order forms and vibration models",()=>{
 const t=createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_EQUATIONS_TOPICS);
 assert.equal(t.models.length,15);assert.equal(t.quantities.length,66);assert.equal(t.relations.length,15);assert.equal(t.constraints.length,10);
 assert.ok(t.relations.every(x=>x.expression.status==="parsed"));assert.ok(t.relations.every(x=>x.unresolvedLocalKeys.length===0));assert.ok(t.relations.every(x=>x.provenance.evidenceKind==="authored"));
 assert.ok(t.quantities.every(x=>x.unitSemantics.status==="known"));assert.ok(t.constraints.every(x=>x.kind!=="opaque"));
 const d=discoverEngineeringKnowledgeStructures(t);assert.equal(d.version,1);assert.equal(d.diagnostics.unsupportedRelationCount,0);assert.equal(d.diagnostics.opaqueConstraintCount,0);assert.equal(d.diagnostics.unknownUnitQuantityCount,0);
});
