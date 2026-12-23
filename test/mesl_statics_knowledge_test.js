import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
import { evaluateAssessmentResponse } from "../src/core/assessment_validation.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { MESL_STATICS_TOPICS } from "../src/curriculum/mesl/courses/statics.js";
test("MESL Statics enters canonical knowledge with force, moment, equilibrium, friction, and section-property units",()=>{
 const t=createEngineeringKnowledgeTheory(MESL_STATICS_TOPICS);
 assert.equal(t.models.length,12);assert.equal(t.quantities.length,51);assert.equal(t.relations.length,21);assert.equal(t.constraints.length,14);
 assert.ok(t.relations.every(x=>x.expression.status==="parsed"));assert.ok(t.relations.every(x=>x.unresolvedLocalKeys.length===0));assert.ok(t.relations.every(x=>x.provenance.evidenceKind==="authored"));
 assert.ok(t.quantities.every(x=>x.unitSemantics.status==="known"));assert.ok(t.constraints.every(x=>x.kind!=="opaque"));
 const q=(id,key)=>{const m=t.models.find(x=>x.topicId===id);return m?t.quantities.find(x=>x.modelId===m.id&&x.localKey===key):undefined;};
 assert.equal(q("mesl-statics-planar-equilibrium","sumM")?.dimensionLabel,DIMENSIONS.TORQUE);
 assert.equal(q("mesl-statics-uniform-distributed-load","w")?.dimensionLabel,DIMENSIONS.FORCE_PER_LENGTH);
 assert.equal(q("mesl-statics-uniform-distributed-load","w")?.unit,"N/m");
 assert.equal(q("mesl-statics-composite-area-centroid","A1")?.dimensionLabel,DIMENSIONS.AREA);
 assert.equal(q("mesl-statics-center-of-mass","m1")?.dimensionLabel,DIMENSIONS.MASS);
 assert.equal(q("mesl-statics-rectangular-area-moments","Ix")?.dimensionLabel,DIMENSIONS.SECOND_MOMENT_OF_AREA);
 assert.equal(q("mesl-statics-rectangular-area-moments","Ix")?.unit,"m^4");
 const beam={P:1000,L:4,a:1};const RB=beam.P*beam.a/beam.L;const RA=beam.P-RB;
 assert.equal(RA,750);assert.equal(RB,250);
 const d=discoverEngineeringKnowledgeStructures(t);assert.equal(d.version,1);assert.equal(d.diagnostics.unsupportedRelationCount,0);assert.equal(d.diagnostics.opaqueConstraintCount,0);assert.equal(d.diagnostics.unknownUnitQuantityCount,0);
});

test("MESL moment of force is assessment-backed by the shared engine with misconception provenance",()=>{
 const theory=createEngineeringKnowledgeTheory(MESL_STATICS_TOPICS);
 const scope=theory.models.find(model=>model.topicId==="mesl-statics-moment-of-force");
 assert.ok(scope);
 const generated=createAssessmentEngine().generate(theory,{
  count:1,kinds:["conceptual-mcq"],seed:"mesl-statics-moment-of-force-v1",
  maxCompositionDepth:0,maxCandidateEvaluations:50,modelIds:[scope.id]
 });
 assert.equal(generated.status,"complete",JSON.stringify(generated.diagnostics));
 const question=generated.questions[0];
 assert.ok(question);
 assert.equal(question.knowledge.modelId,scope.id);
 assert.equal(question.solution.independentlyValidated,true);
 assert.ok(question.knowledge.provenance.some(item=>item.url?.includes("openstax.org")));
 assert.equal(question.response.kind,"single-choice");
 assert.equal(question.response.choices.filter(choice=>choice.id===question.response.correctChoiceId&&choice.role==="correct").length,1);
 assert.equal(new Set(question.response.choices.map(choice=>choice.text)).size,question.response.choices.length);
 const distractors=question.response.choices.filter(choice=>choice.role==="distractor");
 assert.equal(distractors.length,3);
 assert.ok(distractors.every(choice=>choice.distractor?.misconceptionId&&choice.distractor.derivation));
 assert.equal(evaluateAssessmentResponse(question,{kind:"single-choice",choiceId:question.response.correctChoiceId}).status,"correct");
 assert.equal(evaluateAssessmentResponse(question,{kind:"single-choice",choiceId:distractors[0].id}).status,"incorrect");
});
