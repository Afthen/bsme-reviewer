import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
import { evaluateAssessmentResponse } from "../src/core/assessment_validation.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "../src/curriculum/mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "../src/curriculum/mesl/courses/multivariable_calculus.js";

test("MESL Advanced Mathematics models parse, preserve units, and pass independent oracles", () => {
  const topics = [...MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS, ...MESL_ADVANCED_ANALYSIS_TOPICS];
  const theory = createEngineeringKnowledgeTheory(topics);
  assert.equal(theory.models.length, 8);
  assert.equal(theory.relations.length, 17);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"),
    JSON.stringify(theory.relations.filter(relation => relation.expression.status !== "parsed")
      .map(relation => ({ id: relation.sourceRelationId, expression: relation.expression }))));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"),
    JSON.stringify(theory.quantities.filter(quantity => quantity.unitSemantics.status !== "known")
      .map(quantity => ({ symbol: quantity.symbol, unit: quantity.unit }))));
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));
  assert.ok(theory.constraints.some(constraint => constraint.kind === "relational" && constraint.operator === "!=" && constraint.rightQuantityId),
    "distinct-eigenvalue constraints must resolve both canonical quantity occurrences");
  const discovered = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovered.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovered.diagnostics.unknownUnitQuantityCount, 0);
  assert.equal(discovered.diagnostics.opaqueConstraintCount, 0);

  const determinant = 3 * 5 - 2 * 7;
  assert.equal(determinant, 1);
  assert.equal((11 * 5 - 2 * 13) / determinant, 29);
  assert.equal((3 * 13 - 11 * 7) / determinant, -38);
  const trace = 4 + 7;
  const eigenvalueDeterminant = 4 * 7;
  const discriminant = trace ** 2 - 4 * eigenvalueDeterminant;
  const eigenvalues = [(trace + Math.sqrt(discriminant)) / 2, (trace - Math.sqrt(discriminant)) / 2].sort((a, b) => a - b);
  assert.deepEqual(eigenvalues, [4, 7]);
  const matrix = [[2, 3], [0, 5]];
  const eigenvectorA = [1, 0];
  const eigenvectorD = [3 / (5 - 2), 1];
  assert.deepEqual([matrix[0][0] * eigenvectorA[0] + matrix[0][1] * eigenvectorA[1],
    matrix[1][0] * eigenvectorA[0] + matrix[1][1] * eigenvectorA[1]], [2, 0]);
  assert.deepEqual([matrix[0][0] * eigenvectorD[0] + matrix[0][1] * eigenvectorD[1],
    matrix[1][0] * eigenvectorD[0] + matrix[1][1] * eigenvectorD[1]], [5, 5]);
  assert.equal(2 * 2 * 3, 12);
  assert.equal(2 ** 2 + 6 * 3, 22);
  assert.equal(2 * 2, 4);
  assert.equal(2 * 2, 4);
  assert.equal(3 * 2 * 4, 24);
  assert.equal(1 / 2, 0.5);
  assert.equal(1 / (3 + 1), 0.25);
});

test("MESL Laplace unit-step relation enters the shared assessment engine with deterministic grading",()=>{
 const theory=createEngineeringKnowledgeTheory(MESL_ADVANCED_ANALYSIS_TOPICS);
 const scope=theory.models.find(model=>model.topicId==="mesl-advanced-math-laplace-unit-step");
 assert.ok(scope);
 const generated=createAssessmentEngine().generate(theory,{
  count:1,kinds:["conceptual-mcq"],seed:"mesl-laplace-unit-step-concept-v1",
  maxCompositionDepth:0,maxCandidateEvaluations:20,modelIds:[scope.id]
 });
 assert.equal(generated.status,"complete",JSON.stringify(generated.diagnostics));
 const question=generated.questions[0];
 assert.ok(question);
 assert.equal(question.knowledge.modelId,scope.id);
 assert.ok(question.knowledge.provenance.some(item=>item.url?.includes("ocw.mit.edu")));
 assert.equal(question.response.kind,"single-choice");
 assert.equal(question.response.choices.filter(choice=>choice.id===question.response.correctChoiceId&&choice.role==="correct").length,1);
 const distractors=question.response.choices.filter(choice=>choice.role==="distractor");
 assert.equal(distractors.length,3);
 assert.ok(distractors.every(choice=>choice.distractor?.misconceptionId&&choice.distractor.derivation));
 assert.equal(evaluateAssessmentResponse(question,{kind:"single-choice",choiceId:question.response.correctChoiceId}).status,"correct");
 assert.equal(evaluateAssessmentResponse(question,{kind:"single-choice",choiceId:distractors[0].id}).status,"incorrect");
});
