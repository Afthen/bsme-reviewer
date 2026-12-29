import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "../src/curriculum/mesl/differential_calculus.js";

test("MESL differential calculus enters canonical knowledge with scoped rules and derivative units", () => {
 const theory=createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_CALCULUS_TOPICS);
 const d = assertCanonicalKnowledge(theory, {});
 const q=(topicId,key)=>{const m=theory.models.find(x=>x.topicId===topicId);return m?theory.quantities.find(x=>x.modelId===m.id&&x.localKey===key):undefined;};
 assert.equal(q("mesl-calculus-position-rate","dx")?.dimensionLabel,DIMENSIONS.LENGTH);
 assert.equal(q("mesl-calculus-position-rate","dt")?.dimensionLabel,DIMENSIONS.TIME);
 assert.equal(q("mesl-calculus-position-rate","v")?.dimensionLabel,DIMENSIONS.VELOCITY);
 assert.equal(q("mesl-calculus-position-rate","v")?.unit,"m/s");
 assert.equal(q("mesl-calculus-velocity-rate","a")?.dimensionLabel,DIMENSIONS.ACCELERATION);
 assert.equal(q("mesl-calculus-velocity-rate","a")?.unit,"m/s^2");
 const limitModel=theory.models.find(x=>x.topicId==="mesl-calculus-derivative-difference-quotient");
 assert.ok(limitModel);
 assert.ok(limitModel.assumptions.some(x=>x.statement.includes("limit of this quotient as h approaches zero")));
 const quotient=theory.relations.find(x=>x.sourceRelationId==="finite-difference-quotient");
 assert.equal(quotient?.expression.status,"parsed");
 assert.equal(quotient?.solverCapable,false);
 assert.ok(theory.constraints.some(x=>x.modelId===limitModel.id&&x.kind==="variable-domain"&&x.domain.nonzero===true));
 const quotientOccurrence=theory.quantities.find(x=>x.modelId===limitModel.id&&x.localKey==="differenceQuotient");
 assert.equal(quotientOccurrence?.unit,"dimless");
});
