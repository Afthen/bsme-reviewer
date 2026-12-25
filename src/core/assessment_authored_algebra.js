import { compileAuthoredAssessmentQuestion } from "./assessment_authoring.js";
const TOPIC_ID = "mesl-algebra-linear-function";
const COLLECTION_ID = "algebra";
const SECTION_ID = "functions-domains-composition-inverses";
export function buildAuthoredAlgebraQuestions(knowledge) {
    const model = knowledge.models.find(item => item.topicId === TOPIC_ID);
    if (!model)
        throw new Error(`Missing authored-question knowledge model ${TOPIC_ID}.`);
    const relation = knowledge.relations.find(item => item.modelId === model.id && item.sourceRelationId === "linear-function");
    if (!relation)
        throw new Error("Missing linear-function relation for authored Algebra Q81.");
    const quantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === model.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in ${TOPIC_ID}.`);
        return quantity.id;
    };
    const xId = quantityId("x");
    const mId = quantityId("m");
    const bId = quantityId("b");
    const yId = quantityId("y");
    const sourceProvenance = Object.freeze({
        modelId: model.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-81",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const provenance = Object.freeze([model.provenance, sourceProvenance]);
    const constraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === model.id));
    const question = Object.freeze({
        id: "authored:algebra:81",
        version: 1,
        kind: "numerical-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Given the linear function f(x)=2x−1, what is f(4)?",
            context: Object.freeze([]),
            instructions: Object.freeze(["Select the value of the function at x=4."]),
            targetQuantityIds: Object.freeze([yId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:81:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "function-definition", role: "context", text: "The function is defined by f(x)=2x−1.", provenance }),
                Object.freeze({ id: "slope", role: "given", text: "The slope is m=2.", quantityId: mId, value: 2, provenance }),
                Object.freeze({ id: "input", role: "given", text: "Evaluate at x=4.", quantityId: xId, value: 4, provenance }),
                Object.freeze({ id: "intercept", role: "given", text: "The intercept is b=−1.", quantityId: bId, value: -1, provenance })
            ]),
            assumptions: Object.freeze(model.assumptions.map(item => item.statement)),
            constraints,
            sourceModelIds: Object.freeze([model.id]),
            seed: "authored:algebra:81"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "7", role: "correct" }),
                Object.freeze({
                    id: "b", text: "8", role: "distractor",
                    distractor: Object.freeze({
                        id: "omit-intercept", text: "8",
                        misconceptionId: "linear-function-intercept-omission",
                        diagnostic: "Computes only slope × input and omits the constant term.",
                        derivation: "2 × 4 = 8."
                    })
                }),
                Object.freeze({
                    id: "c", text: "6", role: "distractor",
                    distractor: Object.freeze({
                        id: "misgroup-input-intercept", text: "6",
                        misconceptionId: "linear-function-input-intercept-misgrouping",
                        diagnostic: "Subtracts the intercept magnitude from the input before applying the slope.",
                        derivation: "2 × (4 − 1) = 6."
                    })
                }),
                Object.freeze({
                    id: "d", text: "9", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-intercept-sign", text: "9",
                        misconceptionId: "linear-function-intercept-sign-reversal",
                        diagnostic: "Changes the negative intercept into a positive addition.",
                        derivation: "2 × 4 + 1 = 9."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "evaluate-linear-function",
                    relationId: relation.id,
                    targetQuantityId: yId,
                    inputQuantityIds: Object.freeze([mId, xId, bId]),
                    explanation: "Substitute x=4: f(4)=2(4)−1=7.",
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([yId]),
            oracleId: "pr759-algebra-q81-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([relation.id]) }),
        knowledge: Object.freeze({
            modelId: model.id,
            quantityIds: Object.freeze([mId, xId, bId, yId]),
            relationIds: Object.freeze([relation.id]),
            constraintIds: Object.freeze(constraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance
        }),
        explanation: "Substitute x=4: f(4)=2(4)−1=7.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: model.subject ?? "Mathematics",
            sectionId: SECTION_ID,
            sectionTitle: "Functions, Domains, Composition, and Inverses",
            sourceQuestionId: "81",
            sourcePage: Object.freeze([]),
            provenance,
            validationStatus: "verified"
        })
    });
    return Object.freeze([compileAuthoredAssessmentQuestion(question)]);
}
