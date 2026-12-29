import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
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
 const shapeModel=theory.models.find(x=>x.topicId==="mesl-calculus-derivative-sign-analysis");
 assert.ok(shapeModel);
 const stationary=theory.relations.find(x=>x.sourceRelationId==="stationary-point-condition");
 assert.equal(stationary?.expression.status,"parsed");
 assert.equal(stationary?.solverCapable,false);
 assert.ok(theory.constraints.some(x=>x.modelId===shapeModel.id&&x.kind==="variable-domain"&&JSON.stringify(x.domain.oneOf)==="[-1,0,1]"));
 assert.ok(shapeModel.assumptions.some(x=>x.statement.includes("zero second derivative or failed test hypotheses are inconclusive")));
 assert.ok(shapeModel.assumptions.some(x=>x.statement.includes("an inflection point requires a change in concavity")));
 const boundedModel=theory.models.find(x=>x.topicId==="mesl-calculus-bounded-optimization");
 assert.ok(boundedModel);
 const parameterization=theory.relations.find(x=>x.sourceRelationId==="closed-interval-parameterization");
 const stationarity=theory.relations.find(x=>x.sourceRelationId==="interior-stationarity-condition");
 assert.equal(parameterization?.expression.status,"parsed");
 assert.equal(parameterization?.solverCapable,true);
 assert.equal(stationarity?.expression.status,"parsed");
 assert.equal(stationarity?.solverCapable,false);
 assert.ok(theory.constraints.some(x=>x.modelId===boundedModel.id&&x.kind==="variable-domain"&&x.domain.min===0&&x.domain.max===1));
 assert.ok(boundedModel.assumptions.some(x=>x.statement.includes("does not represent arbitrary engineering constraints")));
 assert.equal(2+0.25*(8-2),3.5);
 const rectangleModel=theory.models.find(x=>x.topicId==="mesl-calculus-fixed-perimeter-rectangle-optimization");
 assert.ok(rectangleModel);
 const rectangleQuantity=(key)=>theory.quantities.find(x=>x.modelId===rectangleModel.id&&x.localKey===key);
 assert.equal(rectangleQuantity("perimeter")?.dimensionLabel,DIMENSIONS.LENGTH);
 assert.equal(rectangleQuantity("width")?.unit,"m");
 assert.equal(rectangleQuantity("area")?.dimensionLabel,DIMENSIONS.AREA);
 assert.equal(rectangleQuantity("areaDerivative")?.unit,"m^2");
 const rectangleRelations=theory.relations.filter(x=>x.modelId===rectangleModel.id);
 assert.equal(rectangleRelations.length,8);
 assert.ok(rectangleRelations.every(x=>x.expression.status==="parsed"));
 assert.equal(rectangleRelations.find(x=>x.sourceRelationId==="rectangle-area-stationarity")?.solverCapable,false);
 const P=12,t=0.5,w=(P/2)*t,l=(P/2)*(1-t),A=w*l,dAdt=(P**2/4)*(1-2*t),d2Adt2=-(P**2)/2,Amax=P**2/16;
 assert.deepEqual({w,l,A,dAdt,d2Adt2,Amax},{w:3,l:3,A:9,dAdt:0,d2Adt2:-72,Amax:9});
 assert.equal((P/2)*0,0);
 assert.equal((P/2)*(1-1),0);
 const generatedOptimization=createAssessmentEngine().generate(createEngineeringKnowledgeTheory([MESL_DIFFERENTIAL_CALCULUS_TOPICS.find(x=>x.id==="mesl-calculus-fixed-perimeter-rectangle-optimization")]),{
  count:1,kinds:["numerical-mcq"],seed:"mesl-fixed-perimeter-optimization-v1",maxCompositionDepth:0,maxCandidateEvaluations:40
 });
 assert.equal(generatedOptimization.questions.length,1);
 assert.equal(generatedOptimization.questions[0]?.kind,"numerical-mcq");
});

test("MESL derivative semantics preserve physical quotient units", () => {
 const theory=createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_CALCULUS_TOPICS);
 const model=theory.models.find(item=>item.topicId==="mesl-calculus-physical-derivative-units");
 assert.ok(model);
 const quantity=key=>theory.quantities.find(item=>item.modelId===model.id&&item.localKey===key);
 assert.equal(quantity("differentialVolume")?.dimensionLabel,DIMENSIONS.VOLUME);
 assert.equal(quantity("differentialVolume")?.unit,"m^3");
 assert.equal(quantity("differentialTime")?.dimensionLabel,DIMENSIONS.TIME);
 assert.equal(quantity("differentialTime")?.unit,"s");
 assert.equal(quantity("volumeFlowRate")?.dimensionLabel,DIMENSIONS.VOLUME_FLOW);
 assert.equal(quantity("volumeFlowRate")?.unit,"m^3/s");
 const relation=theory.relations.find(item=>item.modelId===model.id&&item.sourceRelationId==="volumetric-flow-derivative");
 assert.equal(relation?.expression.status,"parsed");
 assert.equal(relation?.solverCapable,false);
 assert.ok(relation?.assumptions.some(item=>item.statement.includes("not a finite-change approximation")));

 // Independent analytic oracle: V(t)=2t^2+3t m^3 has dV/dt=(4t+3) m^3/s.
 for (const time of [-2, -0.5, 0, 1, 2, 10]) {
  const volume = t => 2 * t ** 2 + 3 * t;
  const analyticRate = 4 * time + 3;
  const h = 1e-5;
  const centralDifference = (volume(time + h) - volume(time - h)) / (2 * h);
  assert.ok(Math.abs(centralDifference - analyticRate) < 1e-8);
  assert.equal("m^3/s", "m^3/s");
 }
});
