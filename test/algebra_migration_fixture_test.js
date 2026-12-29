import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildAuthoredAlgebraCandidateQuestions, buildAuthoredAlgebraQuestions } from "../src/core/assessment/assessment_authored_algebra.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { MESL_ALGEBRA_TOPICS } from "../src/curriculum/mesl/algebra.js";
import { MCQ_MANIFEST } from "../src/mcq/index.js";
const source = JSON.parse(readFileSync(new URL("./fixtures/migration_inputs/algebra_pr759_source.json", import.meta.url), "utf8"));
const catalog = JSON.parse(readFileSync(new URL("../src/curriculum/catalog.json", import.meta.url), "utf8"));
const powerPlantSource = JSON.parse(readFileSync(new URL("./fixtures/migration_inputs/powerplant_pr835_source.json", import.meta.url), "utf8"));
const independentAnswerOracles = new Map([
    [1, "0"], [2, "31"], [8, "2/3"], [9, "20 L"],
    [10, "₱680"], [12, "25%"], [17, "5.6 × 10⁻⁴"],
    [19, "6 × 10⁷"], [27, "12x"], [33, "4x² − 5x − 1"],
    [41, "(x + 3)(x + 4)"], [49, "x + 3"],
    [57, "5"], [59, "x < −3"], [65, "x = 6, y = 3"],
    [73, "x = 2 or x = 3"], [81, "7"],
    [89, "−1"], [90, "7 − 3i"], [91, "5"], [96, "80"]
]);
test("PR #759 Algebra source corpus and independent answer oracles remain preserved", () => {
    assert.equal(source.id, "mcq_mathematics_algebra_01");
    assert.equal(source.questions.length, 96);
    assert.equal(new Set(source.questions.map(question => question.id)).size, 96);
    assert.equal(independentAnswerOracles.size, 21);
    const sectionCounts = new Map();
    const normalizedPrompts = new Set();
    for (const question of source.questions) {
        assert.ok(Number.isSafeInteger(question.id) && question.id > 0);
        assert.ok(typeof question.section === "string" && question.section.trim());
        sectionCounts.set(question.section, (sectionCounts.get(question.section) ?? 0) + 1);
        assert.ok(typeof question.q === "string" && question.q.trim());
        assert.equal(question.options.length, 4, `Question ${question.id} must have four options`);
        assert.equal(new Set(question.options).size, 4, `Question ${question.id} has duplicate options`);
        assert.equal(question.options.filter(option => option === question.answer).length, 1, `Question ${question.id} must have exactly one keyed answer`);
        assert.ok(typeof question.explanation === "string" && question.explanation.trim());
        assert.equal(question.provenance, "supplemental_principles");
        assert.deepEqual(question.sourcePage, [], `Question ${question.id} must not claim a textbook page locator`);
        const normalized = question.q.replace(/\\s+/g, " ").trim().toLowerCase();
        assert.ok(!normalizedPrompts.has(normalized), `Duplicate question wording: ${question.q}`);
        normalizedPrompts.add(normalized);
    }
    assert.equal(sectionCounts.size, 12);
    assert.ok([...sectionCounts.values()].every(count => count === 8));
    assert.ok(source.source.references.some(reference => reference.url === "https://openstax.org/details/books/college-algebra-2e"));
    assert.ok(source.source.references.some(reference => reference.url === "https://openstax.org/details/books/algebra-and-trigonometry-2e"));
    assert.match(source.source.coverage, /independently authored/i);
    assert.match(source.source.coverage, /not copied/i);
    const questionsById = new Map(source.questions.map(question => [question.id, question]));
    for (const [questionId, expectedAnswer] of independentAnswerOracles) {
        assert.equal(questionsById.get(questionId)?.answer, expectedAnswer, `Independent answer oracle failed for Algebra question ${questionId}`);
    }
});
test("the canonical Algebra Q81 retains its source oracle and supplemental curriculum scope", () => {
    const knowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const authoredQuestions = buildAuthoredAlgebraQuestions(knowledge);
    assert.equal(authoredQuestions.length, 13);
    const question = authoredQuestions.find(item => item.origin.sourceQuestionId === "81");
    const linear = authoredQuestions.find(item => item.origin.sourceQuestionId === "57");
    const quadratic = authoredQuestions.find(item => item.origin.sourceQuestionId === "73");
    const percentage = authoredQuestions.find(item => item.origin.sourceQuestionId === "12");
    const discount = authoredQuestions.find(item => item.origin.sourceQuestionId === "10");
    const ratio = authoredQuestions.find(item => item.origin.sourceQuestionId === "8");
    const orderOperationsOne = authoredQuestions.find(item => item.origin.sourceQuestionId === "1");
    const orderOperationsTwo = authoredQuestions.find(item => item.origin.sourceQuestionId === "2");
    const radical = authoredQuestions.find(item => item.origin.sourceQuestionId === "27");
    const polynomial = authoredQuestions.find(item => item.origin.sourceQuestionId === "33");
    const scientificNotation17 = authoredQuestions.find(item => item.origin.sourceQuestionId === "17");
    const scientificNotation19 = authoredQuestions.find(item => item.origin.sourceQuestionId === "19");
    const [distributiveCandidate] = buildAuthoredAlgebraCandidateQuestions(knowledge);
    const mixture = authoredQuestions.find(item => item.origin.sourceQuestionId === "9");
    assert.ok(question);
    assert.ok(linear);
    assert.ok(quadratic);
    assert.ok(percentage);
    assert.ok(discount);
    assert.ok(ratio);
    assert.ok(mixture);
    assert.ok(orderOperationsOne);
    assert.ok(orderOperationsTwo);
    assert.ok(radical);
    assert.ok(polynomial);
    assert.equal(radical.solution.oracleId, "pr759-algebra-q27-independent-oracle");
    assert.equal(polynomial.solution.oracleId, "pr759-algebra-q33-independent-oracle");
    assert.equal(radical.solution.independentlyValidated, true);
    assert.equal(polynomial.solution.independentlyValidated, true);
    assert.equal(radical.origin.sectionId, "exponents-radicals-and-logarithms");
    assert.equal(polynomial.origin.sectionId, "polynomial-operations");
    assert.equal(radical.response.choices.find(choice => choice.role === "correct")?.text, questionsAnswer(27));
    assert.equal(polynomial.response.choices.find(choice => choice.role === "correct")?.text, questionsAnswer(33));
    assert.ok(scientificNotation17);
    assert.ok(scientificNotation19);
    assert.equal(scientificNotation17.solution.oracleId, "pr759-algebra-q17-independent-oracle");
    assert.equal(scientificNotation19.solution.oracleId, "pr759-algebra-q19-independent-oracle");
    assert.equal(scientificNotation17.solution.independentlyValidated, true);
    assert.equal(scientificNotation19.solution.independentlyValidated, true);
    assert.ok(distributiveCandidate);
    assert.equal(distributiveCandidate.kind, "conceptual-mcq");
    assert.equal(distributiveCandidate.origin.validationStatus, "candidate");
    assert.equal(distributiveCandidate.solution.oracleId, null);
    assert.equal(distributiveCandidate.solution.independentlyValidated, false);
    assert.equal(distributiveCandidate.reasoning.evidenceRelationIds.length, 1);
    assert.equal(orderOperationsOne.solution.oracleId, "pr759-algebra-q1-independent-oracle");
    assert.equal(orderOperationsTwo.solution.oracleId, "pr759-algebra-q2-independent-oracle");
    assert.equal(orderOperationsOne.solution.steps.length, 3);
    assert.equal(orderOperationsTwo.solution.steps.length, 3);
    assert.equal(question.origin.sourceQuestionId, "81");
    assert.equal(question.origin.sourceId, "pr759-algebra-bank");
    assert.equal(question.solution.oracleId, "pr759-algebra-q81-independent-oracle");
    assert.equal(question.solution.independentlyValidated, true);
    const correctChoice = question.response.choices.find(choice => choice.role === "correct");
    assert.equal(correctChoice?.text, questionsAnswer(81));
    assert.ok(question.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-81"));
    const crosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_functions_domains_composition_inverses");
    assert.ok(crosswalk);
    assert.equal(crosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(crosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(crosswalk.prcGroupIds, [], "supplemental Algebra foundations must not be represented as direct PRC examination coverage");
    const linearCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_linear_equations_inequalities_and_absolute_value");
    assert.ok(linearCrosswalk);
    assert.equal(linearCrosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(linearCrosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(linearCrosswalk.prcGroupIds, []);
    assert.equal(MCQ_MANIFEST.find(entry => entry.id === linearCrosswalk.contentId)?.count, 1);
    const ratioCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_real_numbers_and_operations");
    assert.ok(ratioCrosswalk);
    assert.equal(ratioCrosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(ratioCrosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(ratioCrosswalk.prcGroupIds, []);
    assert.equal(MCQ_MANIFEST.find(entry => entry.id === ratioCrosswalk.contentId)?.count, 3);
    const radicalCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_exponents_radicals_and_logarithms");
    const polynomialCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_polynomial_operations");
    for (const entry of [radicalCrosswalk, polynomialCrosswalk]) {
        assert.ok(entry);
        assert.equal(entry.primaryCourseId, "advanced-mathematics-me");
        assert.equal(entry.classification, "supplemental-foundation-bank");
        assert.deepEqual(entry.prcGroupIds, []);
        assert.equal(MCQ_MANIFEST.find(item => item.id === entry.contentId)?.count, 1);
    }
    const scientificCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_scientific_notation");
    assert.ok(scientificCrosswalk);
    assert.equal(scientificCrosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(scientificCrosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(scientificCrosswalk.prcGroupIds, []);
    assert.equal(MCQ_MANIFEST.find(entry => entry.id === scientificCrosswalk.contentId)?.count, 2);
    const percentageCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_ratios_proportions_and_percentages");
    assert.ok(percentageCrosswalk);
    assert.equal(percentageCrosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(percentageCrosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(percentageCrosswalk.prcGroupIds, []);
    assert.equal(MCQ_MANIFEST.find(entry => entry.id === percentageCrosswalk.contentId)?.count, 3);
    const quadraticCrosswalk = catalog.contentCrosswalk.multipleChoiceBanks.find(entry => entry.contentId === "authored_algebra_quadratic_equations_and_functions");
    assert.ok(quadraticCrosswalk);
    assert.equal(quadraticCrosswalk.primaryCourseId, "advanced-mathematics-me");
    assert.equal(quadraticCrosswalk.classification, "supplemental-foundation-bank");
    assert.deepEqual(quadraticCrosswalk.prcGroupIds, []);
    assert.equal(MCQ_MANIFEST.find(entry => entry.id === quadraticCrosswalk.contentId)?.count, 1);
    assert.equal(mixture.solution.oracleId, "pr759-algebra-q9-independent-oracle");
    assert.equal(mixture.solution.independentlyValidated, true);
    assert.equal(mixture.solution.steps.length, 1);
    assert.equal(mixture.origin.sectionId, "ratios-proportions-and-percentages");
    const mixtureCorrect = mixture.response.choices.find(choice => choice.role === "correct");
    assert.equal(mixtureCorrect?.text, independentAnswerOracles.get(9));
    assert.ok(mixture.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-9"));
    assert.equal(ratio.solution.oracleId, "pr759-algebra-q8-independent-oracle");
    assert.equal(ratio.solution.independentlyValidated, true);
    assert.equal(ratio.solution.steps.length, 1);
    assert.equal(ratio.origin.sectionId, "real-numbers-and-operations");
    const ratioCorrect = ratio.response.choices.find(choice => choice.role === "correct");
    assert.equal(ratioCorrect?.text, independentAnswerOracles.get(8));
    assert.ok(ratio.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-8"));
    assert.equal(discount.solution.oracleId, "pr759-algebra-q10-independent-oracle");
    assert.equal(discount.solution.independentlyValidated, true);
    assert.equal(discount.solution.steps.length, 3);
    assert.equal(discount.origin.sectionId, "ratios-proportions-and-percentages");
    const discountCorrect = discount.response.choices.find(choice => choice.role === "correct");
    assert.equal(discountCorrect?.text, independentAnswerOracles.get(10));
    assert.ok(discount.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-10"));
    assert.deepEqual(discount.solution.steps.map(step => step.dependsOn), [
        [], ["convert-discount-rate"], ["calculate-discount-amount"]
    ]);
    assert.equal(percentage.solution.oracleId, "pr759-algebra-q12-independent-oracle");
    assert.equal(percentage.solution.independentlyValidated, true);
    assert.equal(percentage.solution.steps.length, 3);
    assert.equal(percentage.origin.sectionId, "ratios-proportions-and-percentages");
    const percentageCorrect = percentage.response.choices.find(choice => choice.role === "correct");
    assert.equal(percentageCorrect?.text, independentAnswerOracles.get(12));
    assert.ok(percentage.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-12"));
    assert.deepEqual(percentage.solution.steps.map(step => step.dependsOn), [
        [], ["calculate-absolute-change"], ["calculate-relative-change"]
    ]);
    assert.equal(linear.solution.oracleId, "pr759-algebra-q57-independent-oracle");
    assert.equal(linear.solution.independentlyValidated, true);
    assert.equal(linear.solution.steps.length, 1);
    assert.equal(linear.origin.sectionId, "linear-equations-inequalities-and-absolute-value");
    const linearCorrect = linear.response.choices.find(choice => choice.role === "correct");
    assert.equal(linearCorrect?.text, independentAnswerOracles.get(57));
    assert.ok(linear.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-57"));
    assert.equal(quadratic.kind, "multi-step-mcq");
    assert.equal(quadratic.solution.oracleId, "pr759-algebra-q73-independent-oracle");
    assert.equal(quadratic.solution.independentlyValidated, true);
    assert.equal(quadratic.solution.steps.length, 3);
    assert.deepEqual(quadratic.solution.finalQuantityIds, quadratic.prompt.targetQuantityIds);
    assert.equal(quadratic.origin.sectionId, "quadratic-equations-and-functions");
    const quadraticCorrect = quadratic.response.choices.find(choice => choice.role === "correct");
    assert.equal(quadraticCorrect?.text, questionsAnswer(73));
    assert.deepEqual(quadratic.solution.steps.map(step => step.dependsOn), [
        [], ["calculate-discriminant"], ["calculate-discriminant"]
    ]);
    assert.ok(quadratic.origin.provenance.some(item => item.sourceField === "src/mcq/mathematics/algebra/set.json#question-73"));
});
function questionsAnswer(questionId) {
    const question = source.questions.find(item => item.id === questionId);
    if (!question)
        throw new Error(`Missing source Algebra question ${questionId}`);
    return question.answer;
}
test("PR #835 Power Plant banks remain preserved migration inputs without restoring legacy runtime banks", () => {
    assert.equal(powerPlantSource.sourcePullRequest, 835);
    assert.equal(powerPlantSource.migrationStatus, "preserved-test-fixture-not-runtime-bank");
    assert.equal(powerPlantSource.banks.length, 4);
    assert.equal(powerPlantSource.banks.reduce((sum, bank) => sum + bank.questions.length, 0), 32);
    const runtimeIds = new Set(MCQ_MANIFEST.map(entry => entry.id));
    const curriculumIds = new Set(catalog.contentCrosswalk.multipleChoiceBanks.map(entry => entry.contentId));
    const expected = new Set([
        "mcq_mele_industrial_plant_01",
        "mcq_mele_piping_insulation_01",
        "mcq_mele_project_feasibility_01",
        "mcq_mele_variable_loads_01"
    ]);
    assert.deepEqual(new Set(powerPlantSource.banks.map(bank => bank.id)), expected);
    for (const bank of powerPlantSource.banks) {
        assert.equal(bank.subject, "MELE — Power Plant Engineering");
        assert.equal(bank.questions.length, 8);
        assert.equal(bank.source.kind, "original_authoring");
        assert.ok(bank.source.references.length > 0);
        assert.match(bank.source.notes, /newly authored assessment items/i);
        assert.ok(!runtimeIds.has(bank.id), `${bank.id} must not return as a parallel legacy MCQ bank`);
        assert.ok(!curriculumIds.has(bank.id), `${bank.id} must not be counted as migrated runtime coverage`);
        for (const question of bank.questions) {
            assert.ok(Number.isSafeInteger(question.id) && question.id > 0);
            assert.ok(typeof question.q === "string" && question.q.trim());
            assert.equal(question.options.length, 4);
            assert.equal(new Set(question.options).size, 4);
            assert.equal(question.options.filter(option => option === question.answer).length, 1);
            assert.ok(typeof question.explanation === "string" && question.explanation.trim());
            assert.equal(question.provenance, "original_authoring");
        }
    }
});
