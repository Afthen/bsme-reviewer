import { compileAuthoredAssessmentQuestion } from "@core/assessment/assessment_authoring.js";
const TOPIC_ID = "mesl-algebra-linear-function";
const COLLECTION_ID = "algebra";
const SECTION_ID = "functions-domains-composition-inverses";
export function buildAuthoredAlgebraCandidateQuestions(knowledge) {
    const additionModel = knowledge.models.find(item => item.topicId === "mesl-algebra-addition");
    if (!additionModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-addition.");
    const distributiveRelation = knowledge.relations.find(item => item.modelId === additionModel.id && item.sourceRelationId === "distributive-property");
    if (!distributiveRelation)
        throw new Error("Missing distributive-property relation for authored Algebra Q3.");
    const additionQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === additionModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in additive model.`);
        return quantity.id;
    };
    const q3AId = additionQuantityId("a");
    const q3BId = additionQuantityId("b");
    const q3CId = additionQuantityId("c");
    const q3Provenance = Object.freeze({
        modelId: additionModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-3",
        evidenceKind: "authored",
        description: "Original supplemental-principles distributive-property item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const q3ProvenanceChain = Object.freeze([additionModel.provenance, q3Provenance]);
    const distributiveQuestion = Object.freeze({
        id: "authored:algebra:3",
        version: 1,
        kind: "conceptual-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Which property is illustrated by 5(3 + 8) = 5·3 + 5·8?",
            context: Object.freeze([]),
            instructions: Object.freeze(["Identify the algebraic property represented by the equality."]),
            targetQuantityIds: Object.freeze([])
        }),
        premise: Object.freeze({
            id: "authored:algebra:3:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "multiplier", role: "given", text: "The common multiplier is 5.", quantityId: q3AId, value: 5, provenance: q3ProvenanceChain }),
                Object.freeze({ id: "first-addend", role: "given", text: "The first addend is 3.", quantityId: q3BId, value: 3, provenance: q3ProvenanceChain }),
                Object.freeze({ id: "second-addend", role: "given", text: "The second addend is 8.", quantityId: q3CId, value: 8, provenance: q3ProvenanceChain })
            ]),
            assumptions: Object.freeze(additionModel.assumptions.map(item => item.statement)),
            constraints: Object.freeze(knowledge.constraints.filter(item => item.modelId === additionModel.id)),
            sourceModelIds: Object.freeze([additionModel.id]),
            seed: "authored:algebra:3"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "Commutative property", role: "distractor", distractor: Object.freeze({
                        id: "commutative-for-distribution", text: "Commutative property",
                        misconceptionId: "algebra-distributive-vs-commutative",
                        diagnostic: "Confuses distributing a multiplier across a sum with changing the order of operands.",
                        derivation: "The commutative property would rewrite 5(3 + 8) as (3 + 8)5."
                    }) }),
                Object.freeze({ id: "b", text: "Multiplicative identity", role: "distractor", distractor: Object.freeze({
                        id: "identity-for-distribution", text: "Multiplicative identity",
                        misconceptionId: "algebra-distributive-vs-identity",
                        diagnostic: "Confuses distribution with multiplication by one.",
                        derivation: "The multiplicative identity is 1·x = x."
                    }) }),
                Object.freeze({ id: "c", text: "Distributive property", role: "correct" }),
                Object.freeze({ id: "d", text: "Associative property", role: "distractor", distractor: Object.freeze({
                        id: "associative-for-distribution", text: "Associative property",
                        misconceptionId: "algebra-distributive-vs-associative",
                        diagnostic: "Confuses distributing multiplication over addition with regrouping operands under one operation.",
                        derivation: "The associative property changes grouping, not the operation across a sum."
                    }) })
            ]),
            correctChoiceId: "c"
        }),
        solution: Object.freeze({ steps: Object.freeze([]), finalQuantityIds: Object.freeze([]), oracleId: null, independentlyValidated: false }),
        reasoning: Object.freeze({
            kind: "conceptual",
            conceptIds: Object.freeze([]),
            evidenceRelationIds: Object.freeze([distributiveRelation.id]),
            misconceptionModelIds: Object.freeze([])
        }),
        knowledge: Object.freeze({
            modelId: additionModel.id,
            quantityIds: Object.freeze([q3AId, q3BId, q3CId]),
            relationIds: Object.freeze([distributiveRelation.id]),
            constraintIds: Object.freeze(knowledge.constraints.filter(item => item.modelId === additionModel.id).map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: q3ProvenanceChain
        }),
        explanation: "Multiplication is distributed over each term inside the sum.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: additionModel.subject ?? "Mathematics",
            sectionId: "real-numbers-and-operations",
            sectionTitle: "Real numbers and operations",
            sourceQuestionId: "3",
            sourcePage: Object.freeze([]),
            provenance: q3ProvenanceChain,
            validationStatus: "candidate"
        })
    });
    return Object.freeze([distributiveQuestion]);
}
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
    const quadraticModel = knowledge.models.find(item => item.topicId === "mesl-advanced-algebra-quadratic-formula");
    if (!quadraticModel)
        throw new Error("Missing authored-question knowledge model mesl-advanced-algebra-quadratic-formula.");
    const quadraticRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === quadraticModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra Q73.`);
        return found;
    };
    const discriminantRelation = quadraticRelation("quadratic-discriminant");
    const positiveRootRelation = quadraticRelation("quadratic-root-plus");
    const negativeRootRelation = quadraticRelation("quadratic-root-minus");
    const quadraticQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === quadraticModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in quadratic-formula model.`);
        return quantity.id;
    };
    const aId = quadraticQuantityId("a");
    const quadraticBId = quadraticQuantityId("b");
    const cId = quadraticQuantityId("c");
    const discriminantId = quadraticQuantityId("d");
    const positiveRootId = quadraticQuantityId("u");
    const negativeRootId = quadraticQuantityId("v");
    const quadraticSourceProvenance = Object.freeze({
        modelId: quadraticModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-73",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const quadraticProvenance = Object.freeze([quadraticModel.provenance, quadraticSourceProvenance]);
    const quadraticConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === quadraticModel.id));
    const quadraticRelationIds = Object.freeze([
        discriminantRelation.id,
        positiveRootRelation.id,
        negativeRootRelation.id
    ]);
    const quadraticQuantityIds = Object.freeze([
        aId, quadraticBId, cId, discriminantId, positiveRootId, negativeRootId
    ]);
    const quadraticQuestion = Object.freeze({
        id: "authored:algebra:73",
        version: 1,
        kind: "multi-step-mcq",
        difficulty: "intermediate",
        prompt: Object.freeze({
            stem: "Solve x² − 5x + 6 = 0.",
            context: Object.freeze([]),
            instructions: Object.freeze(["Use the discriminant and quadratic formula to determine both real roots."]),
            targetQuantityIds: Object.freeze([positiveRootId, negativeRootId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:73:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "quadratic-equation", role: "context", text: "The equation is x² − 5x + 6 = 0.", provenance: quadraticProvenance }),
                Object.freeze({ id: "leading-coefficient", role: "given", text: "The leading coefficient is a=1.", quantityId: aId, value: 1, provenance: quadraticProvenance }),
                Object.freeze({ id: "linear-coefficient", role: "given", text: "The linear coefficient is b=−5.", quantityId: quadraticBId, value: -5, provenance: quadraticProvenance }),
                Object.freeze({ id: "constant-coefficient", role: "given", text: "The constant coefficient is c=6.", quantityId: cId, value: 6, provenance: quadraticProvenance })
            ]),
            assumptions: Object.freeze(quadraticModel.assumptions.map(item => item.statement)),
            constraints: quadraticConstraints,
            sourceModelIds: Object.freeze([quadraticModel.id]),
            seed: "authored:algebra:73"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "x = 2 or x = 3", role: "correct" }),
                Object.freeze({
                    id: "b", text: "x = −2 or x = −3", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-both-root-signs", text: "x = −2 or x = −3",
                        misconceptionId: "quadratic-roots-both-signs-reversed",
                        diagnostic: "Reverses the signs of both roots when solving the factors or applying the quadratic formula.",
                        derivation: "Treats x² − 5x + 6 as if its linear coefficient were positive."
                    })
                }),
                Object.freeze({
                    id: "c", text: "x = 1 or x = 6", role: "distractor",
                    distractor: Object.freeze({
                        id: "confuse-root-sum-product", text: "x = 1 or x = 6",
                        misconceptionId: "quadratic-roots-confuse-sum-and-product",
                        diagnostic: "Selects a factor pair of 6 without checking that the roots sum to 5.",
                        derivation: "1 × 6 = 6, but 1 + 6 = 7 rather than 5."
                    })
                }),
                Object.freeze({
                    id: "d", text: "x = −2 or x = 3", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-one-root-sign", text: "x = −2 or x = 3",
                        misconceptionId: "quadratic-roots-one-sign-reversed",
                        diagnostic: "Reverses the sign of only the root obtained from x−2=0.",
                        derivation: "Reads x−2=0 as x=−2 while retaining x=3 from the other factor."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({
                    id: "calculate-discriminant",
                    relationId: discriminantRelation.id,
                    targetQuantityId: discriminantId,
                    inputQuantityIds: Object.freeze([quadraticBId, aId, cId]),
                    explanation: "D = b² − 4ac = 25 − 24 = 1.",
                    dependsOn: Object.freeze([])
                }),
                Object.freeze({
                    id: "calculate-positive-root",
                    relationId: positiveRootRelation.id,
                    targetQuantityId: positiveRootId,
                    inputQuantityIds: Object.freeze([aId, quadraticBId, discriminantId]),
                    explanation: "x₁ = (−b + √D)/(2a) = (5 + 1)/2 = 3.",
                    dependsOn: Object.freeze(["calculate-discriminant"])
                }),
                Object.freeze({
                    id: "calculate-negative-root",
                    relationId: negativeRootRelation.id,
                    targetQuantityId: negativeRootId,
                    inputQuantityIds: Object.freeze([aId, quadraticBId, discriminantId]),
                    explanation: "x₂ = (−b − √D)/(2a) = (5 − 1)/2 = 2.",
                    dependsOn: Object.freeze(["calculate-discriminant"])
                })
            ]),
            finalQuantityIds: Object.freeze([positiveRootId, negativeRootId]),
            oracleId: "pr759-algebra-q73-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: quadraticRelationIds }),
        knowledge: Object.freeze({
            modelId: quadraticModel.id,
            quantityIds: quadraticQuantityIds,
            relationIds: quadraticRelationIds,
            constraintIds: Object.freeze(quadraticConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: quadraticProvenance
        }),
        explanation: "The discriminant is 1. The quadratic formula gives roots 3 and 2, so x = 2 or x = 3.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: quadraticModel.subject ?? "Mathematics",
            sectionId: "quadratic-equations-and-functions",
            sectionTitle: "Quadratic equations and functions",
            sourceQuestionId: "73",
            sourcePage: Object.freeze([]),
            provenance: quadraticProvenance,
            validationStatus: "verified"
        })
    });
    const linearEquationModel = knowledge.models.find(item => item.topicId === "mesl-algebra-linear-equation");
    if (!linearEquationModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-linear-equation.");
    const linearEquationRelation = knowledge.relations.find(item => item.modelId === linearEquationModel.id && item.sourceRelationId === "linear-equation");
    if (!linearEquationRelation)
        throw new Error("Missing linear-equation relation for authored Algebra Q57.");
    const linearQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === linearEquationModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in linear-equation model.`);
        return quantity.id;
    };
    const coefficientId = linearQuantityId("a");
    const constantId = linearQuantityId("b");
    const rightHandSideId = linearQuantityId("c");
    const unknownId = linearQuantityId("x");
    const linearSourceProvenance = Object.freeze({
        modelId: linearEquationModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-57",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const linearProvenance = Object.freeze([linearEquationModel.provenance, linearSourceProvenance]);
    const linearConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === linearEquationModel.id));
    const linearQuestion = Object.freeze({
        id: "authored:algebra:57",
        version: 1,
        kind: "numerical-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Solve 5x − 7 = 18.",
            context: Object.freeze([]),
            instructions: Object.freeze(["Select the value of x."]),
            targetQuantityIds: Object.freeze([unknownId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:57:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "linear-equation", role: "context", text: "The equation is 5x − 7 = 18.", provenance: linearProvenance }),
                Object.freeze({ id: "unknown-coefficient", role: "given", text: "The coefficient of x is a=5.", quantityId: coefficientId, value: 5, provenance: linearProvenance }),
                Object.freeze({ id: "additive-constant", role: "given", text: "The additive constant is b=−7.", quantityId: constantId, value: -7, provenance: linearProvenance }),
                Object.freeze({ id: "right-hand-side", role: "given", text: "The right-hand side is c=18.", quantityId: rightHandSideId, value: 18, provenance: linearProvenance })
            ]),
            assumptions: Object.freeze(linearEquationModel.assumptions.map(item => item.statement)),
            constraints: linearConstraints,
            sourceModelIds: Object.freeze([linearEquationModel.id]),
            seed: "authored:algebra:57"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "5", role: "correct" }),
                Object.freeze({
                    id: "b", text: "3.6", role: "distractor",
                    distractor: Object.freeze({
                        id: "ignore-additive-constant", text: "3.6",
                        misconceptionId: "linear-equation-constant-omission",
                        diagnostic: "Divides the right-hand side by the coefficient without first transposing the additive constant.",
                        derivation: "18 ÷ 5 = 3.6."
                    })
                }),
                Object.freeze({
                    id: "c", text: "11/5", role: "distractor",
                    distractor: Object.freeze({
                        id: "constant-transposition-sign", text: "11/5",
                        misconceptionId: "linear-equation-constant-transposition-sign",
                        diagnostic: "Moves the negative constant to the right-hand side without changing its sign.",
                        derivation: "(18 − 7) ÷ 5 = 11/5."
                    })
                }),
                Object.freeze({
                    id: "d", text: "25", role: "distractor",
                    distractor: Object.freeze({
                        id: "omit-coefficient-division", text: "25",
                        misconceptionId: "linear-equation-coefficient-division-omission",
                        diagnostic: "Adds 7 to both sides but stops before dividing by the coefficient of x.",
                        derivation: "5x = 18 + 7 = 25."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "solve-linear-equation",
                    relationId: linearEquationRelation.id,
                    targetQuantityId: unknownId,
                    inputQuantityIds: Object.freeze([coefficientId, constantId, rightHandSideId]),
                    explanation: "Add 7 to both sides, then divide by 5: x = (18 + 7)/5 = 5.",
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([unknownId]),
            oracleId: "pr759-algebra-q57-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([linearEquationRelation.id]) }),
        knowledge: Object.freeze({
            modelId: linearEquationModel.id,
            quantityIds: Object.freeze([coefficientId, constantId, rightHandSideId, unknownId]),
            relationIds: Object.freeze([linearEquationRelation.id]),
            constraintIds: Object.freeze(linearConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: linearProvenance
        }),
        explanation: "Add 7 to both sides, then divide by 5: x = (18 + 7)/5 = 5.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: linearEquationModel.subject ?? "Mathematics",
            sectionId: "linear-equations-inequalities-and-absolute-value",
            sectionTitle: "Linear equations, inequalities, and absolute value",
            sourceQuestionId: "57",
            sourcePage: Object.freeze([]),
            provenance: linearProvenance,
            validationStatus: "verified"
        })
    });
    const percentageChangeModel = knowledge.models.find(item => item.topicId === "mesl-algebra-percentage-change");
    if (!percentageChangeModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-percentage-change.");
    const percentageRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === percentageChangeModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra Q12.`);
        return found;
    };
    const absoluteChangeRelation = percentageRelation("absolute-change");
    const relativeChangeRelation = percentageRelation("relative-change");
    const percentageChangeRelation = percentageRelation("percentage-change");
    const percentageQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === percentageChangeModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in percentage-change model.`);
        return quantity.id;
    };
    const baseValueId = percentageQuantityId("b");
    const finalValueId = percentageQuantityId("f");
    const absoluteChangeId = percentageQuantityId("c");
    const relativeChangeId = percentageQuantityId("r");
    const percentageChangeId = percentageQuantityId("p");
    const percentageSourceProvenance = Object.freeze({
        modelId: percentageChangeModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-12",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const percentageProvenance = Object.freeze([percentageChangeModel.provenance, percentageSourceProvenance]);
    const percentageConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === percentageChangeModel.id));
    const percentageRelationIds = Object.freeze([
        absoluteChangeRelation.id,
        relativeChangeRelation.id,
        percentageChangeRelation.id
    ]);
    const percentageQuestion = Object.freeze({
        id: "authored:algebra:12",
        version: 1,
        kind: "multi-step-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "A product's price increases from PHP 800 to PHP 1,000. What is the percentage increase?",
            context: Object.freeze([]),
            instructions: Object.freeze(["Calculate the absolute change, then express it as a percentage of the original value."]),
            targetQuantityIds: Object.freeze([percentageChangeId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:12:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "price-increase-context", role: "context", text: "The original price is ₱800 and the final price is ₱1,000.", provenance: percentageProvenance }),
                Object.freeze({ id: "base-price", role: "given", text: "The original price is ₱800.", quantityId: baseValueId, value: 800, provenance: percentageProvenance }),
                Object.freeze({ id: "final-price", role: "given", text: "The final price is ₱1,000.", quantityId: finalValueId, value: 1000, provenance: percentageProvenance })
            ]),
            assumptions: Object.freeze(percentageChangeModel.assumptions.map(item => item.statement)),
            constraints: percentageConstraints,
            sourceModelIds: Object.freeze([percentageChangeModel.id]),
            seed: "authored:algebra:12"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "25%", role: "correct" }),
                Object.freeze({
                    id: "b", text: "20%", role: "distractor",
                    distractor: Object.freeze({
                        id: "use-final-value-as-base", text: "20%",
                        misconceptionId: "percentage-change-final-value-denominator",
                        diagnostic: "Uses the final value rather than the original value as the percentage-change denominator.",
                        derivation: "(1,000 − 800) / 1,000 × 100 = 20%."
                    })
                }),
                Object.freeze({
                    id: "c", text: "125%", role: "distractor",
                    distractor: Object.freeze({
                        id: "report-final-as-percent-of-base", text: "125%",
                        misconceptionId: "percentage-change-final-to-base-ratio",
                        diagnostic: "Reports the final-to-original ratio as the percentage increase without subtracting the original value.",
                        derivation: "1,000 / 800 × 100 = 125%."
                    })
                }),
                Object.freeze({
                    id: "d", text: "200%", role: "distractor",
                    distractor: Object.freeze({
                        id: "absolute-change-as-percent", text: "200%",
                        misconceptionId: "percentage-change-absolute-difference",
                        diagnostic: "Treats the absolute currency difference as a percentage value.",
                        derivation: "1,000 − 800 = 200 PHP, but the percentage increase requires division by the original PHP value and multiplication by 100."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({
                    id: "calculate-absolute-change",
                    relationId: absoluteChangeRelation.id,
                    targetQuantityId: absoluteChangeId,
                    inputQuantityIds: Object.freeze([finalValueId, baseValueId]),
                    explanation: "The absolute increase is PHP 1,000 − PHP 800 = PHP 200.",
                    dependsOn: Object.freeze([])
                }),
                Object.freeze({
                    id: "calculate-relative-change",
                    relationId: relativeChangeRelation.id,
                    targetQuantityId: relativeChangeId,
                    inputQuantityIds: Object.freeze([absoluteChangeId, baseValueId]),
                    explanation: "The relative increase is PHP 200 / PHP 800 = 0.25.",
                    dependsOn: Object.freeze(["calculate-absolute-change"])
                }),
                Object.freeze({
                    id: "calculate-percentage-change",
                    relationId: percentageChangeRelation.id,
                    targetQuantityId: percentageChangeId,
                    inputQuantityIds: Object.freeze([relativeChangeId]),
                    explanation: "The percentage increase is 0.25 × 100 = 25%.",
                    dependsOn: Object.freeze(["calculate-relative-change"])
                })
            ]),
            finalQuantityIds: Object.freeze([percentageChangeId]),
            oracleId: "pr759-algebra-q12-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: percentageRelationIds }),
        knowledge: Object.freeze({
            modelId: percentageChangeModel.id,
            quantityIds: Object.freeze([baseValueId, finalValueId, absoluteChangeId, relativeChangeId, percentageChangeId]),
            relationIds: percentageRelationIds,
            constraintIds: Object.freeze(percentageConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: percentageProvenance
        }),
        explanation: "The price increases by PHP 200. Relative to the original PHP 800, that is 200/800 × 100 = 25%.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: percentageChangeModel.subject ?? "Mathematics",
            sectionId: "ratios-proportions-and-percentages",
            sectionTitle: "Ratios, proportions, and percentages",
            sourceQuestionId: "12",
            sourcePage: Object.freeze([]),
            provenance: percentageProvenance,
            validationStatus: "verified"
        })
    });
    const discountSourceProvenance = Object.freeze({
        modelId: percentageChangeModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-10",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const discountProvenance = Object.freeze([percentageChangeModel.provenance, discountSourceProvenance]);
    const discountQuestion = Object.freeze({
        id: "authored:algebra:10",
        version: 1,
        kind: "multi-step-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "A ₱800 component is discounted by 15%. What is its sale price?",
            context: Object.freeze([]),
            instructions: Object.freeze(["Treat the discount as a negative percentage change, then calculate the final price."]),
            targetQuantityIds: Object.freeze([finalValueId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:10:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "discount-context", role: "context", text: "The original price is ₱800 and receives a 15% discount.", provenance: discountProvenance }),
                Object.freeze({ id: "base-price", role: "given", text: "The original price is ₱800.", quantityId: baseValueId, value: 800, provenance: discountProvenance }),
                Object.freeze({ id: "percentage-discount", role: "given", text: "A 15% discount is a percentage change of −15%.", quantityId: percentageChangeId, value: -15, provenance: discountProvenance })
            ]),
            assumptions: Object.freeze(percentageChangeModel.assumptions.map(item => item.statement)),
            constraints: percentageConstraints,
            sourceModelIds: Object.freeze([percentageChangeModel.id]),
            seed: "authored:algebra:10"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({
                    id: "a", text: "₱720", role: "distractor",
                    distractor: Object.freeze({
                        id: "use-ten-percent-discount", text: "₱720",
                        misconceptionId: "percentage-discount-rate-under-applied",
                        diagnostic: "Applies a 10% reduction rather than the stated 15% discount.",
                        derivation: "800 − 0.10 × 800 = PHP 720."
                    })
                }),
                Object.freeze({
                    id: "b", text: "₱785", role: "distractor",
                    distractor: Object.freeze({
                        id: "subtract-percent-as-currency", text: "₱785",
                        misconceptionId: "percentage-discount-percent-as-amount",
                        diagnostic: "Subtracts the percentage numeral as a currency amount instead of calculating 15% of the base price.",
                        derivation: "800 − 15 = PHP 785."
                    })
                }),
                Object.freeze({
                    id: "c", text: "₱920", role: "distractor",
                    distractor: Object.freeze({
                        id: "apply-discount-as-increase", text: "₱920",
                        misconceptionId: "percentage-discount-direction-reversal",
                        diagnostic: "Applies the 15% rate as an increase rather than a discount.",
                        derivation: "800 + 0.15 × 800 = PHP 920."
                    })
                }),
                Object.freeze({ id: "d", text: "₱680", role: "correct" })
            ]),
            correctChoiceId: "d"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({
                    id: "convert-discount-rate",
                    relationId: percentageChangeRelation.id,
                    targetQuantityId: relativeChangeId,
                    inputQuantityIds: Object.freeze([percentageChangeId]),
                    explanation: "A 15% discount is −15/100 = −0.15 as a relative change.",
                    dependsOn: Object.freeze([])
                }),
                Object.freeze({
                    id: "calculate-discount-amount",
                    relationId: relativeChangeRelation.id,
                    targetQuantityId: absoluteChangeId,
                    inputQuantityIds: Object.freeze([relativeChangeId, baseValueId]),
                    explanation: "The price change is −0.15 × PHP 800 = −PHP 120.",
                    dependsOn: Object.freeze(["convert-discount-rate"])
                }),
                Object.freeze({
                    id: "calculate-sale-price",
                    relationId: absoluteChangeRelation.id,
                    targetQuantityId: finalValueId,
                    inputQuantityIds: Object.freeze([baseValueId, absoluteChangeId]),
                    explanation: "The sale price is PHP 800 + (−PHP 120) = PHP 680.",
                    dependsOn: Object.freeze(["calculate-discount-amount"])
                })
            ]),
            finalQuantityIds: Object.freeze([finalValueId]),
            oracleId: "pr759-algebra-q10-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({
            kind: "relation-chain",
            relationIds: Object.freeze([percentageChangeRelation.id, relativeChangeRelation.id, absoluteChangeRelation.id])
        }),
        knowledge: Object.freeze({
            modelId: percentageChangeModel.id,
            quantityIds: Object.freeze([baseValueId, finalValueId, absoluteChangeId, relativeChangeId, percentageChangeId]),
            relationIds: Object.freeze([percentageChangeRelation.id, relativeChangeRelation.id, absoluteChangeRelation.id]),
            constraintIds: Object.freeze(percentageConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: discountProvenance
        }),
        explanation: "The discount is 0.15 × PHP 800 = PHP 120. Subtracting it gives a sale price of PHP 680.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: percentageChangeModel.subject ?? "Mathematics",
            sectionId: "ratios-proportions-and-percentages",
            sectionTitle: "Ratios, proportions, and percentages",
            sourceQuestionId: "10",
            sourcePage: Object.freeze([]),
            provenance: discountProvenance,
            validationStatus: "verified"
        })
    });
    const ratioModel = knowledge.models.find(item => item.topicId === "mesl-algebra-ratio");
    if (!ratioModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-ratio.");
    const ratioRelation = knowledge.relations.find(item => item.modelId === ratioModel.id && item.sourceRelationId === "ratio-definition");
    if (!ratioRelation)
        throw new Error("Missing ratio-definition relation for authored Algebra Q8.");
    const ratioQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === ratioModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in ratio model.`);
        return quantity.id;
    };
    const ratioNumeratorId = ratioQuantityId("n");
    const ratioDenominatorId = ratioQuantityId("d");
    const ratioValueId = ratioQuantityId("r");
    const ratioSourceProvenance = Object.freeze({
        modelId: ratioModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-8",
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const ratioProvenance = Object.freeze([ratioModel.provenance, ratioSourceProvenance]);
    const ratioConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === ratioModel.id));
    const ratioQuestion = Object.freeze({
        id: "authored:algebra:8",
        version: 1,
        kind: "numerical-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Simplify (3/4) ÷ (9/8).",
            context: Object.freeze([]),
            instructions: Object.freeze(["Divide by multiplying by the reciprocal."]),
            targetQuantityIds: Object.freeze([ratioValueId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:8:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "fraction-division-context", role: "context", text: "The expression is (3/4) ÷ (9/8).", provenance: ratioProvenance }),
                Object.freeze({ id: "dividend", role: "given", text: "The dividend is 3/4.", quantityId: ratioNumeratorId, value: 0.75, provenance: ratioProvenance }),
                Object.freeze({ id: "divisor", role: "given", text: "The divisor is 9/8.", quantityId: ratioDenominatorId, value: 1.125, provenance: ratioProvenance })
            ]),
            assumptions: Object.freeze(ratioModel.assumptions.map(item => item.statement)),
            constraints: ratioConstraints,
            sourceModelIds: Object.freeze([ratioModel.id]),
            seed: "authored:algebra:8"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "2/3", role: "correct" }),
                Object.freeze({
                    id: "b", text: "3/2", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-fraction-quotient", text: "3/2",
                        misconceptionId: "fraction-division-reversed-quotient",
                        diagnostic: "Reverses the order of the quotient and divides the divisor by the dividend.",
                        derivation: "(9/8) ÷ (3/4) = 3/2."
                    })
                }),
                Object.freeze({
                    id: "c", text: "27/32", role: "distractor",
                    distractor: Object.freeze({
                        id: "multiply-instead-of-divide", text: "27/32",
                        misconceptionId: "fraction-division-multiply-operands",
                        diagnostic: "Multiplies the two fractions instead of dividing by the reciprocal.",
                        derivation: "(3/4) × (9/8) = 27/32."
                    })
                }),
                Object.freeze({
                    id: "d", text: "1/6", role: "distractor",
                    distractor: Object.freeze({
                        id: "divide-terms-independently", text: "1/6",
                        misconceptionId: "fraction-division-termwise-operation",
                        diagnostic: "Divides the numerators and multiplies the denominators as separate operations.",
                        derivation: "(3 ÷ 9) × (4 ÷ 8) = 1/6."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "divide-by-reciprocal",
                    relationId: ratioRelation.id,
                    targetQuantityId: ratioValueId,
                    inputQuantityIds: Object.freeze([ratioNumeratorId, ratioDenominatorId]),
                    explanation: "(3/4) ÷ (9/8) = (3/4) × (8/9) = 24/36 = 2/3.",
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([ratioValueId]),
            oracleId: "pr759-algebra-q8-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([ratioRelation.id]) }),
        knowledge: Object.freeze({
            modelId: ratioModel.id,
            quantityIds: Object.freeze([ratioNumeratorId, ratioDenominatorId, ratioValueId]),
            relationIds: Object.freeze([ratioRelation.id]),
            constraintIds: Object.freeze(ratioConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: ratioProvenance
        }),
        explanation: "Divide by the reciprocal: (3/4) × (8/9) = 24/36 = 2/3.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: ratioModel.subject ?? "Mathematics",
            sectionId: "real-numbers-and-operations",
            sectionTitle: "Real numbers and operations",
            sourceQuestionId: "8",
            sourcePage: Object.freeze([]),
            provenance: ratioProvenance,
            validationStatus: "verified"
        })
    });
    const mixtureRelation = knowledge.relations.find(item => item.modelId === ratioModel.id && item.sourceRelationId === "mixture-proportion");
    if (!mixtureRelation)
        throw new Error("Missing mixture-proportion relation for authored Algebra Q9.");
    const concentrateVolumeId = ratioQuantityId("C");
    const waterVolumeId = ratioQuantityId("W");
    const mixtureSourceProvenance = Object.freeze({
        modelId: ratioModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: "src/mcq/mathematics/algebra/set.json#question-9",
        evidenceKind: "authored",
        description: "Original supplemental-principles mixture-ratio item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const mixtureProvenance = Object.freeze([ratioModel.provenance, mixtureSourceProvenance]);
    const mixtureQuestion = Object.freeze({
        id: "authored:algebra:9",
        version: 1,
        kind: "numerical-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "A mixture uses 3 parts concentrate for every 5 parts water. How much water is needed for 12 L of concentrate?",
            context: Object.freeze([]),
            instructions: Object.freeze(["Keep the component ratio consistent when scaling the mixture."]),
            targetQuantityIds: Object.freeze([waterVolumeId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:9:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "mixture-context", role: "context", text: "The concentrate-to-water ratio is 3:5.", provenance: mixtureProvenance }),
                Object.freeze({ id: "concentrate-parts", role: "given", text: "The mixture has 3 parts concentrate.", quantityId: ratioNumeratorId, value: 3, provenance: mixtureProvenance }),
                Object.freeze({ id: "water-parts", role: "given", text: "The mixture has 5 parts water.", quantityId: ratioDenominatorId, value: 5, provenance: mixtureProvenance }),
                Object.freeze({ id: "concentrate-volume", role: "given", text: "The concentrate volume is 12 L.", quantityId: concentrateVolumeId, value: 12, provenance: mixtureProvenance })
            ]),
            assumptions: Object.freeze(ratioModel.assumptions.map(item => item.statement)),
            constraints: ratioConstraints,
            sourceModelIds: Object.freeze([ratioModel.id]),
            seed: "authored:algebra:9"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "20 L", role: "correct" }),
                Object.freeze({
                    id: "b", text: "7.2 L", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-mixture-ratio", text: "7.2 L",
                        misconceptionId: "mixture-ratio-inversion",
                        diagnostic: "Uses the concentrate-to-water ratio directly instead of the required water-to-concentrate scale.",
                        derivation: "12 × (3/5) = 7.2 L."
                    })
                }),
                Object.freeze({
                    id: "c", text: "15 L", role: "distractor",
                    distractor: Object.freeze({
                        id: "parts-count-as-scale", text: "15 L",
                        misconceptionId: "mixture-parts-count-as-volume",
                        diagnostic: "Multiplies the 5 water parts by the 3 concentrate parts instead of first finding the 4 L per part scale.",
                        derivation: "5 × 3 = 15 L."
                    })
                }),
                Object.freeze({
                    id: "d", text: "24 L", role: "distractor",
                    distractor: Object.freeze({
                        id: "parts-difference-as-scale", text: "24 L",
                        misconceptionId: "mixture-parts-difference-as-scale",
                        diagnostic: "Uses the difference between the part counts as a multiplier rather than their ratio.",
                        derivation: "12 × (5 − 3) = 24 L."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "scale-mixture-components",
                    relationId: mixtureRelation.id,
                    targetQuantityId: waterVolumeId,
                    inputQuantityIds: Object.freeze([concentrateVolumeId, ratioNumeratorId, ratioDenominatorId]),
                    explanation: "12 L / W = 3/5, so W = 12 × 5/3 = 20 L.",
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([waterVolumeId]),
            oracleId: "pr759-algebra-q9-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([mixtureRelation.id]) }),
        knowledge: Object.freeze({
            modelId: ratioModel.id,
            quantityIds: Object.freeze([ratioNumeratorId, ratioDenominatorId, concentrateVolumeId, waterVolumeId]),
            relationIds: Object.freeze([mixtureRelation.id]),
            constraintIds: Object.freeze(ratioConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: mixtureProvenance
        }),
        explanation: "The scale factor is 12/3 = 4 L per part. Water requires 5 parts, so 5 × 4 = 20 L.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: ratioModel.subject ?? "Mathematics",
            sectionId: "ratios-proportions-and-percentages",
            sectionTitle: "Ratios, proportions, and percentages",
            sourceQuestionId: "9",
            sourcePage: Object.freeze([]),
            provenance: mixtureProvenance,
            validationStatus: "verified"
        })
    });
    const orderOfOperationsModel = knowledge.models.find(item => item.topicId === "mesl-algebra-order-of-operations");
    if (!orderOfOperationsModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-order-of-operations.");
    const orderRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === orderOfOperationsModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra order-of-operations items.`);
        return found;
    };
    const evaluateParenthesesRelation = orderRelation("evaluate-parentheses");
    const multiplyGroupedSumRelation = orderRelation("multiply-grouped-sum");
    const subtractGroupedProductRelation = orderRelation("subtract-grouped-product");
    const evaluateExponentRelation = orderRelation("evaluate-exponent");
    const multiplyPowerRelation = orderRelation("multiply-power");
    const addPowerProductRelation = orderRelation("add-power-product");
    const orderQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === orderOfOperationsModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in order-of-operations model.`);
        return quantity.id;
    };
    const orderConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === orderOfOperationsModel.id));
    const orderSourceProvenance = (questionId) => Object.freeze({
        modelId: orderOfOperationsModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: `src/mcq/mathematics/algebra/set.json#question-${questionId}`,
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const q1Provenance = Object.freeze([orderOfOperationsModel.provenance, orderSourceProvenance("1")]);
    const q1MinuendId = orderQuantityId("a");
    const q1MultiplierId = orderQuantityId("b");
    const q1FirstAddendId = orderQuantityId("c");
    const q1SecondAddendId = orderQuantityId("d");
    const q1GroupedSumId = orderQuantityId("g");
    const q1ProductId = orderQuantityId("p");
    const q1ResultId = orderQuantityId("y");
    const orderQuestion1 = Object.freeze({
        id: "authored:algebra:1",
        version: 1,
        kind: "multi-step-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Evaluate 18 − 3(4 + 2).",
            context: Object.freeze([]),
            instructions: Object.freeze(["Evaluate the grouped addition before multiplication and subtraction."]),
            targetQuantityIds: Object.freeze([q1ResultId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:1:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "expression-context", role: "context", text: "The expression is 18 − 3(4 + 2).", provenance: q1Provenance }),
                Object.freeze({ id: "minuend", role: "given", text: "The minuend is 18.", quantityId: q1MinuendId, value: 18, provenance: q1Provenance }),
                Object.freeze({ id: "multiplier", role: "given", text: "The grouped sum is multiplied by 3.", quantityId: q1MultiplierId, value: 3, provenance: q1Provenance }),
                Object.freeze({ id: "first-addend", role: "given", text: "The first grouped addend is 4.", quantityId: q1FirstAddendId, value: 4, provenance: q1Provenance }),
                Object.freeze({ id: "second-addend", role: "given", text: "The second grouped addend is 2.", quantityId: q1SecondAddendId, value: 2, provenance: q1Provenance })
            ]),
            assumptions: Object.freeze(orderOfOperationsModel.assumptions.map(item => item.statement)),
            constraints: orderConstraints,
            sourceModelIds: Object.freeze([orderOfOperationsModel.id]),
            seed: "authored:algebra:1"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "0", role: "correct" }),
                Object.freeze({
                    id: "b", text: "6", role: "distractor",
                    distractor: Object.freeze({
                        id: "omit-second-grouped-addend", text: "6",
                        misconceptionId: "order-operations-incomplete-parentheses",
                        diagnostic: "Omits the second addend inside the parentheses before multiplying.",
                        derivation: "18 − 3 × 4 = 6."
                    })
                }),
                Object.freeze({
                    id: "c", text: "18", role: "distractor",
                    distractor: Object.freeze({
                        id: "omit-outer-subtraction", text: "18",
                        misconceptionId: "order-operations-outer-operation-omission",
                        diagnostic: "Calculates the grouped product but omits the final subtraction from 18.",
                        derivation: "3 × (4 + 2) = 18."
                    })
                }),
                Object.freeze({
                    id: "d", text: "36", role: "distractor",
                    distractor: Object.freeze({
                        id: "reverse-final-operation", text: "36",
                        misconceptionId: "order-operations-subtraction-addition-reversal",
                        diagnostic: "Adds the grouped product to 18 instead of subtracting it.",
                        derivation: "18 + 3 × (4 + 2) = 36."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({
                    id: "evaluate-grouped-addition",
                    relationId: evaluateParenthesesRelation.id,
                    targetQuantityId: q1GroupedSumId,
                    inputQuantityIds: Object.freeze([q1FirstAddendId, q1SecondAddendId]),
                    explanation: "Evaluate the parentheses: 4 + 2 = 6.",
                    dependsOn: Object.freeze([])
                }),
                Object.freeze({
                    id: "multiply-grouped-result",
                    relationId: multiplyGroupedSumRelation.id,
                    targetQuantityId: q1ProductId,
                    inputQuantityIds: Object.freeze([q1MultiplierId, q1GroupedSumId]),
                    explanation: "Multiply the grouped result: 3 × 6 = 18.",
                    dependsOn: Object.freeze(["evaluate-grouped-addition"])
                }),
                Object.freeze({
                    id: "subtract-grouped-product",
                    relationId: subtractGroupedProductRelation.id,
                    targetQuantityId: q1ResultId,
                    inputQuantityIds: Object.freeze([q1MinuendId, q1ProductId]),
                    explanation: "Subtract the product: 18 − 18 = 0.",
                    dependsOn: Object.freeze(["multiply-grouped-result"])
                })
            ]),
            finalQuantityIds: Object.freeze([q1ResultId]),
            oracleId: "pr759-algebra-q1-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({
            kind: "relation-chain",
            relationIds: Object.freeze([evaluateParenthesesRelation.id, multiplyGroupedSumRelation.id, subtractGroupedProductRelation.id])
        }),
        knowledge: Object.freeze({
            modelId: orderOfOperationsModel.id,
            quantityIds: Object.freeze([q1MinuendId, q1MultiplierId, q1FirstAddendId, q1SecondAddendId, q1GroupedSumId, q1ProductId, q1ResultId]),
            relationIds: Object.freeze([evaluateParenthesesRelation.id, multiplyGroupedSumRelation.id, subtractGroupedProductRelation.id]),
            constraintIds: Object.freeze(orderConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: q1Provenance
        }),
        explanation: "Parentheses first: 4 + 2 = 6. Then 3 × 6 = 18, and 18 − 18 = 0.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: orderOfOperationsModel.subject ?? "Mathematics",
            sectionId: "real-numbers-and-operations",
            sectionTitle: "Real numbers and operations",
            sourceQuestionId: "1",
            sourcePage: Object.freeze([]),
            provenance: q1Provenance,
            validationStatus: "verified"
        })
    });
    const q2Provenance = Object.freeze([orderOfOperationsModel.provenance, orderSourceProvenance("2")]);
    const q2BaseId = orderQuantityId("x");
    const q2ExponentId = orderQuantityId("n");
    const q2PowerId = orderQuantityId("e");
    const q2MultiplierId = orderQuantityId("m");
    const q2ProductId = orderQuantityId("t");
    const q2AddendId = orderQuantityId("k");
    const q2ResultId = orderQuantityId("z");
    const orderQuestion2 = Object.freeze({
        id: "authored:algebra:2",
        version: 1,
        kind: "multi-step-mcq",
        difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Evaluate 7 + 2³ × 3.",
            context: Object.freeze([]),
            instructions: Object.freeze(["Evaluate the exponent before multiplication, then add 7."]),
            targetQuantityIds: Object.freeze([q2ResultId])
        }),
        premise: Object.freeze({
            id: "authored:algebra:2:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "expression-context", role: "context", text: "The expression is 7 + 2³ × 3.", provenance: q2Provenance }),
                Object.freeze({ id: "power-base", role: "given", text: "The power base is 2.", quantityId: q2BaseId, value: 2, provenance: q2Provenance }),
                Object.freeze({ id: "power-exponent", role: "given", text: "The exponent is 3.", quantityId: q2ExponentId, value: 3, provenance: q2Provenance }),
                Object.freeze({ id: "power-multiplier", role: "given", text: "The power is multiplied by 3.", quantityId: q2MultiplierId, value: 3, provenance: q2Provenance }),
                Object.freeze({ id: "leading-addend", role: "given", text: "The leading addend is 7.", quantityId: q2AddendId, value: 7, provenance: q2Provenance })
            ]),
            assumptions: Object.freeze(orderOfOperationsModel.assumptions.map(item => item.statement)),
            constraints: orderConstraints,
            sourceModelIds: Object.freeze([orderOfOperationsModel.id]),
            seed: "authored:algebra:2"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "31", role: "correct" }),
                Object.freeze({
                    id: "b", text: "24", role: "distractor",
                    distractor: Object.freeze({
                        id: "omit-leading-addend", text: "24",
                        misconceptionId: "order-operations-leading-addend-omission",
                        diagnostic: "Evaluates the power and multiplication correctly but omits the leading addend.",
                        derivation: "2³ × 3 = 24."
                    })
                }),
                Object.freeze({
                    id: "c", text: "45", role: "distractor",
                    distractor: Object.freeze({
                        id: "addition-before-multiplication", text: "45",
                        misconceptionId: "order-operations-addition-before-multiplication",
                        diagnostic: "Adds 7 and 8 before multiplying by 3.",
                        derivation: "(7 + 2³) × 3 = 45."
                    })
                }),
                Object.freeze({
                    id: "d", text: "15", role: "distractor",
                    distractor: Object.freeze({
                        id: "stop-before-multiplication", text: "15",
                        misconceptionId: "order-operations-multiplication-omission",
                        diagnostic: "Adds 7 and 8 but stops before multiplying the power by 3.",
                        derivation: "7 + 2³ = 15."
                    })
                })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({
                    id: "evaluate-power",
                    relationId: evaluateExponentRelation.id,
                    targetQuantityId: q2PowerId,
                    inputQuantityIds: Object.freeze([q2BaseId, q2ExponentId]),
                    explanation: "Evaluate the exponent: 2³ = 8.",
                    dependsOn: Object.freeze([])
                }),
                Object.freeze({
                    id: "multiply-power-by-three",
                    relationId: multiplyPowerRelation.id,
                    targetQuantityId: q2ProductId,
                    inputQuantityIds: Object.freeze([q2MultiplierId, q2PowerId]),
                    explanation: "Multiply: 8 × 3 = 24.",
                    dependsOn: Object.freeze(["evaluate-power"])
                }),
                Object.freeze({
                    id: "add-leading-term",
                    relationId: addPowerProductRelation.id,
                    targetQuantityId: q2ResultId,
                    inputQuantityIds: Object.freeze([q2AddendId, q2ProductId]),
                    explanation: "Add the leading term: 7 + 24 = 31.",
                    dependsOn: Object.freeze(["multiply-power-by-three"])
                })
            ]),
            finalQuantityIds: Object.freeze([q2ResultId]),
            oracleId: "pr759-algebra-q2-independent-oracle",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({
            kind: "relation-chain",
            relationIds: Object.freeze([evaluateExponentRelation.id, multiplyPowerRelation.id, addPowerProductRelation.id])
        }),
        knowledge: Object.freeze({
            modelId: orderOfOperationsModel.id,
            quantityIds: Object.freeze([q2BaseId, q2ExponentId, q2PowerId, q2MultiplierId, q2ProductId, q2AddendId, q2ResultId]),
            relationIds: Object.freeze([evaluateExponentRelation.id, multiplyPowerRelation.id, addPowerProductRelation.id]),
            constraintIds: Object.freeze(orderConstraints.map(item => item.id)),
            conceptIds: Object.freeze([]),
            provenance: q2Provenance
        }),
        explanation: "Evaluate the exponent first (2³ = 8), multiply (8 × 3 = 24), then add 7 to get 31.",
        origin: Object.freeze({
            kind: "authored",
            sourceId: "pr759-algebra-bank",
            collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra",
            subject: orderOfOperationsModel.subject ?? "Mathematics",
            sectionId: "real-numbers-and-operations",
            sectionTitle: "Real numbers and operations",
            sourceQuestionId: "2",
            sourcePage: Object.freeze([]),
            provenance: q2Provenance,
            validationStatus: "verified"
        })
    });
    const scientificNotationModel = knowledge.models.find(item => item.topicId === "mesl-algebra-scientific-notation");
    if (!scientificNotationModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-scientific-notation.");
    const scientificRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === scientificNotationModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra scientific-notation items.`);
        return found;
    };
    const scientificQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === scientificNotationModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in scientific-notation model.`);
        return quantity.id;
    };
    const scientificConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === scientificNotationModel.id));
    const scientificSourceProvenance = (questionId) => Object.freeze({
        modelId: scientificNotationModel.id,
        sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
        sourceField: `src/mcq/mathematics/algebra/set.json#question-${questionId}`,
        evidenceKind: "authored",
        description: "Original supplemental-principles item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
        citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
    });
    const q17Provenance = Object.freeze([scientificNotationModel.provenance, scientificSourceProvenance("17")]);
    const q17X = scientificQuantityId("x"), q17D = scientificQuantityId("d");
    const q17N = scientificQuantityId("n"), q17P = scientificQuantityId("p"), q17C = scientificQuantityId("c");
    const negativeExponent = scientificRelation("set-negative-exponent");
    const evaluateTenPower = scientificRelation("evaluate-power-of-ten");
    const normalizeCoefficient = scientificRelation("normalize-scientific-coefficient");
    const scientificQuestion17 = Object.freeze({
        id: "authored:algebra:17", version: 1, kind: "multi-step-mcq", difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Write 0.00056 in scientific notation.",
            context: Object.freeze([]),
            instructions: Object.freeze(["Use a coefficient whose magnitude is at least 1 and less than 10."]),
            targetQuantityIds: Object.freeze([q17C, q17N])
        }),
        premise: Object.freeze({
            id: "authored:algebra:17:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "decimal-value", role: "given", text: "The decimal value is 0.00056.", quantityId: q17X, value: 0.00056, provenance: q17Provenance }),
                Object.freeze({ id: "decimal-shift", role: "given", text: "Move the decimal point four places right to normalize the coefficient.", quantityId: q17D, value: 4, provenance: q17Provenance })
            ]),
            assumptions: Object.freeze(scientificNotationModel.assumptions.map(item => item.statement)),
            constraints: scientificConstraints, sourceModelIds: Object.freeze([scientificNotationModel.id]), seed: "authored:algebra:17"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "5.6 × 10⁻⁴", role: "correct" }),
                Object.freeze({ id: "b", text: "5.6 × 10⁴", role: "distractor", distractor: Object.freeze({ id: "scientific-exponent-sign-reversal", text: "5.6 × 10⁴", misconceptionId: "scientific-notation-exponent-sign", diagnostic: "Uses a positive exponent for a positive value smaller than one.", derivation: "A rightward decimal shift requires a negative exponent." }) }),
                Object.freeze({ id: "c", text: "56 × 10⁻⁴", role: "distractor", distractor: Object.freeze({ id: "scientific-coefficient-not-normalized-high", text: "56 × 10⁻⁴", misconceptionId: "scientific-notation-coefficient-range", diagnostic: "Leaves the coefficient above 10 instead of normalizing it.", derivation: "56 is not in the required interval [1, 10)." }) }),
                Object.freeze({ id: "d", text: "0.56 × 10⁻⁴", role: "distractor", distractor: Object.freeze({ id: "scientific-coefficient-not-normalized-low", text: "0.56 × 10⁻⁴", misconceptionId: "scientific-notation-coefficient-range", diagnostic: "Leaves the coefficient below 1 instead of normalizing it.", derivation: "0.56 is not in the required interval [1, 10)." }) })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({ id: "set-negative-decimal-exponent", relationId: negativeExponent.id, targetQuantityId: q17N, inputQuantityIds: Object.freeze([q17D]), explanation: "Moving the decimal point four places right gives an exponent of −4.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "evaluate-negative-power", relationId: evaluateTenPower.id, targetQuantityId: q17P, inputQuantityIds: Object.freeze([q17N]), explanation: "10⁻⁴ = 0.0001.", dependsOn: Object.freeze(["set-negative-decimal-exponent"]) }),
                Object.freeze({ id: "normalize-decimal-coefficient", relationId: normalizeCoefficient.id, targetQuantityId: q17C, inputQuantityIds: Object.freeze([q17X, q17P]), explanation: "0.00056 ÷ 0.0001 = 5.6.", dependsOn: Object.freeze(["evaluate-negative-power"]) })
            ]),
            finalQuantityIds: Object.freeze([q17C, q17N]), oracleId: "pr759-algebra-q17-independent-oracle", independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([negativeExponent.id, evaluateTenPower.id, normalizeCoefficient.id]) }),
        knowledge: Object.freeze({
            modelId: scientificNotationModel.id, quantityIds: Object.freeze([q17X, q17D, q17N, q17P, q17C]),
            relationIds: Object.freeze([negativeExponent.id, evaluateTenPower.id, normalizeCoefficient.id]),
            constraintIds: Object.freeze(scientificConstraints.map(item => item.id)), conceptIds: Object.freeze([]), provenance: q17Provenance
        }),
        explanation: "Shift the decimal point four places right to obtain 5.6; the exponent is −4, so the number is 5.6 × 10⁻⁴.",
        origin: Object.freeze({
            kind: "authored", sourceId: "pr759-algebra-bank", collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra", subject: scientificNotationModel.subject ?? "Mathematics",
            sectionId: "scientific-notation", sectionTitle: "Scientific notation", sourceQuestionId: "17",
            sourcePage: Object.freeze([]), provenance: q17Provenance, validationStatus: "verified"
        })
    });
    const q19Provenance = Object.freeze([scientificNotationModel.provenance, scientificSourceProvenance("19")]);
    const q19A = scientificQuantityId("a"), q19B = scientificQuantityId("b");
    const q19M = scientificQuantityId("m"), q19K = scientificQuantityId("k");
    const q19R = scientificQuantityId("r"), q19S = scientificQuantityId("s");
    const q19V = scientificQuantityId("v"), q19Y = scientificQuantityId("y");
    const multiplyCoefficients = scientificRelation("multiply-scientific-coefficients");
    const addExponents = scientificRelation("add-scientific-exponents");
    const evaluateProductPower = scientificRelation("evaluate-product-power-of-ten");
    const combineProduct = scientificRelation("combine-scientific-product");
    const scientificQuestion19 = Object.freeze({
        id: "authored:algebra:19", version: 1, kind: "multi-step-mcq", difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Evaluate (3 × 10⁴)(2 × 10³).", context: Object.freeze([]),
            instructions: Object.freeze(["Multiply the coefficients and combine the powers of ten."]),
            targetQuantityIds: Object.freeze([q19Y])
        }),
        premise: Object.freeze({
            id: "authored:algebra:19:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "first-coefficient", role: "given", text: "The first coefficient is 3.", quantityId: q19A, value: 3, provenance: q19Provenance }),
                Object.freeze({ id: "second-coefficient", role: "given", text: "The second coefficient is 2.", quantityId: q19B, value: 2, provenance: q19Provenance }),
                Object.freeze({ id: "first-exponent", role: "given", text: "The first exponent is 4.", quantityId: q19M, value: 4, provenance: q19Provenance }),
                Object.freeze({ id: "second-exponent", role: "given", text: "The second exponent is 3.", quantityId: q19K, value: 3, provenance: q19Provenance })
            ]),
            assumptions: Object.freeze(scientificNotationModel.assumptions.map(item => item.statement)),
            constraints: scientificConstraints, sourceModelIds: Object.freeze([scientificNotationModel.id]), seed: "authored:algebra:19"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "6 × 10¹²", role: "distractor", distractor: Object.freeze({ id: "multiply-exponents", text: "6 × 10¹²", misconceptionId: "scientific-notation-exponent-multiplication", diagnostic: "Multiplies the exponents instead of adding them.", derivation: "4 × 3 = 12." }) }),
                Object.freeze({ id: "b", text: "6 × 10¹", role: "distractor", distractor: Object.freeze({ id: "subtract-exponents", text: "6 × 10¹", misconceptionId: "scientific-notation-exponent-subtraction", diagnostic: "Subtracts the exponents instead of adding them for multiplication.", derivation: "4 − 3 = 1." }) }),
                Object.freeze({ id: "c", text: "5 × 10⁷", role: "distractor", distractor: Object.freeze({ id: "add-coefficients", text: "5 × 10⁷", misconceptionId: "scientific-notation-coefficient-addition", diagnostic: "Adds the coefficients instead of multiplying them.", derivation: "3 + 2 = 5." }) }),
                Object.freeze({ id: "d", text: "6 × 10⁷", role: "correct" })
            ]),
            correctChoiceId: "d"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({ id: "multiply-coefficients", relationId: multiplyCoefficients.id, targetQuantityId: q19R, inputQuantityIds: Object.freeze([q19A, q19B]), explanation: "Multiply the coefficients: 3 × 2 = 6.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "add-exponents", relationId: addExponents.id, targetQuantityId: q19S, inputQuantityIds: Object.freeze([q19M, q19K]), explanation: "Add the exponents: 4 + 3 = 7.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "evaluate-combined-power", relationId: evaluateProductPower.id, targetQuantityId: q19V, inputQuantityIds: Object.freeze([q19S]), explanation: "The combined power is 10⁷.", dependsOn: Object.freeze(["add-exponents"]) }),
                Object.freeze({ id: "combine-coefficient-and-power", relationId: combineProduct.id, targetQuantityId: q19Y, inputQuantityIds: Object.freeze([q19R, q19V]), explanation: "Combine the results: 6 × 10⁷.", dependsOn: Object.freeze(["multiply-coefficients", "evaluate-combined-power"]) })
            ]),
            finalQuantityIds: Object.freeze([q19Y]), oracleId: "pr759-algebra-q19-independent-oracle", independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([multiplyCoefficients.id, addExponents.id, evaluateProductPower.id, combineProduct.id]) }),
        knowledge: Object.freeze({
            modelId: scientificNotationModel.id, quantityIds: Object.freeze([q19A, q19B, q19M, q19K, q19R, q19S, q19V, q19Y]),
            relationIds: Object.freeze([multiplyCoefficients.id, addExponents.id, evaluateProductPower.id, combineProduct.id]),
            constraintIds: Object.freeze(scientificConstraints.map(item => item.id)), conceptIds: Object.freeze([]), provenance: q19Provenance
        }),
        explanation: "Multiply 3 by 2 to get 6, add exponents 4 + 3 = 7, and combine the result as 6 × 10⁷.",
        origin: Object.freeze({
            kind: "authored", sourceId: "pr759-algebra-bank", collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra", subject: scientificNotationModel.subject ?? "Mathematics",
            sectionId: "scientific-notation", sectionTitle: "Scientific notation", sourceQuestionId: "19",
            sourcePage: Object.freeze([]), provenance: q19Provenance, validationStatus: "verified"
        })
    });
    const radicalModel = knowledge.models.find(item => item.topicId === "mesl-algebra-radicals");
    if (!radicalModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-radicals.");
    const radicalRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === radicalModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra Q27.`);
        return found;
    };
    const radicalQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === radicalModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in radical model.`);
        return quantity.id;
    };
    const radicalConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === radicalModel.id));
    const q27Provenance = Object.freeze([radicalModel.provenance, Object.freeze({
            modelId: radicalModel.id,
            sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
            sourceField: "src/mcq/mathematics/algebra/set.json#question-27",
            evidenceKind: "authored",
            description: "Original supplemental-principles radical simplification item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
            citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
        })]);
    const q27A = radicalQuantityId("a"), q27X = radicalQuantityId("x");
    const q27C = radicalQuantityId("c"), q27R = radicalQuantityId("r");
    const principalRootRelation = radicalRelation("principal-square-root-coefficient");
    const simplifyRadicalRelation = radicalRelation("simplify-square-variable-radical");
    const radicalQuestion27 = Object.freeze({
        id: "authored:algebra:27", version: 1, kind: "multi-step-mcq", difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Simplify √(144x²) for x ≥ 0.",
            context: Object.freeze([]),
            instructions: Object.freeze(["Use the principal square root and the stated domain restriction."]),
            targetQuantityIds: Object.freeze([q27R])
        }),
        premise: Object.freeze({
            id: "authored:algebra:27:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "radicand-coefficient", role: "given", text: "The coefficient inside the radical is 144.", quantityId: q27A, value: 144, provenance: q27Provenance }),
                Object.freeze({ id: "variable-domain", role: "given", text: "The variable satisfies x ≥ 0.", quantityId: q27X, provenance: q27Provenance })
            ]),
            assumptions: Object.freeze(radicalModel.assumptions.map(item => item.statement)),
            constraints: radicalConstraints, sourceModelIds: Object.freeze([radicalModel.id]), seed: "authored:algebra:27"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "12x²", role: "distractor", distractor: Object.freeze({ id: "retain-variable-square", text: "12x²", misconceptionId: "radical-variable-square-not-extracted", diagnostic: "Extracts the numerical square root but leaves x squared under the radical rule.", derivation: "√144 · x² = 12x²." }) }),
                Object.freeze({ id: "b", text: "6x", role: "distractor", distractor: Object.freeze({ id: "halve-square-root-coefficient", text: "6x", misconceptionId: "radical-coefficient-arithmetic", diagnostic: "Uses half of 12 instead of the principal square root of 144.", derivation: "√144 = 12, not 6." }) }),
                Object.freeze({ id: "c", text: "12x", role: "correct" }),
                Object.freeze({ id: "d", text: "144x", role: "distractor", distractor: Object.freeze({ id: "retain-radicand-coefficient", text: "144x", misconceptionId: "radical-coefficient-not-rooted", diagnostic: "Carries the radicand coefficient through without taking its square root.", derivation: "The principal square root of 144 is 12." }) })
            ]),
            correctChoiceId: "c"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({ id: "evaluate-principal-coefficient-root", relationId: principalRootRelation.id, targetQuantityId: q27C, inputQuantityIds: Object.freeze([q27A]), explanation: "√144 = 12.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "extract-nonnegative-variable", relationId: simplifyRadicalRelation.id, targetQuantityId: q27R, inputQuantityIds: Object.freeze([q27C, q27X]), explanation: "√(x²) = |x| = x because x ≥ 0; therefore the result is 12x.", dependsOn: Object.freeze(["evaluate-principal-coefficient-root"]) })
            ]),
            finalQuantityIds: Object.freeze([q27R]), oracleId: "pr759-algebra-q27-independent-oracle", independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([principalRootRelation.id, simplifyRadicalRelation.id]) }),
        knowledge: Object.freeze({
            modelId: radicalModel.id, quantityIds: Object.freeze([q27A, q27X, q27C, q27R]),
            relationIds: Object.freeze([principalRootRelation.id, simplifyRadicalRelation.id]),
            constraintIds: Object.freeze(radicalConstraints.map(item => item.id)), conceptIds: Object.freeze([]), provenance: q27Provenance
        }),
        explanation: "The principal square root gives √144 = 12, and √(x²) = |x| = x because x is nonnegative.",
        origin: Object.freeze({
            kind: "authored", sourceId: "pr759-algebra-bank", collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra", subject: radicalModel.subject ?? "Mathematics",
            sectionId: "exponents-radicals-and-logarithms", sectionTitle: "Exponents, radicals, and logarithms",
            sourceQuestionId: "27", sourcePage: Object.freeze([]), provenance: q27Provenance, validationStatus: "verified"
        })
    });
    const polynomialModel = knowledge.models.find(item => item.topicId === "mesl-algebra-polynomial-addition");
    if (!polynomialModel)
        throw new Error("Missing authored-question knowledge model mesl-algebra-polynomial-addition.");
    const polynomialRelation = (sourceRelationId) => {
        const found = knowledge.relations.find(item => item.modelId === polynomialModel.id && item.sourceRelationId === sourceRelationId);
        if (!found)
            throw new Error(`Missing ${sourceRelationId} relation for authored Algebra Q33.`);
        return found;
    };
    const polynomialQuantityId = (localKey) => {
        const quantity = knowledge.quantities.find(item => item.modelId === polynomialModel.id && item.localKey === localKey);
        if (!quantity)
            throw new Error(`Missing ${localKey} quantity in polynomial-addition model.`);
        return quantity.id;
    };
    const polynomialConstraints = Object.freeze(knowledge.constraints.filter(item => item.modelId === polynomialModel.id));
    const q33Provenance = Object.freeze([polynomialModel.provenance, Object.freeze({
            modelId: polynomialModel.id,
            sourceEntityId: "PR #759 Algebra and Advanced Algebra question bank",
            sourceField: "src/mcq/mathematics/algebra/set.json#question-33",
            evidenceKind: "authored",
            description: "Original supplemental-principles polynomial-addition item. The bank lists OpenStax College Algebra 2e and Algebra and Trigonometry 2e as bank-level references; it supplies no question-level page locator.",
            citation: "OpenStax College Algebra 2e; OpenStax Algebra and Trigonometry 2e (bank-level references)"
        })]);
    const q33A = polynomialQuantityId("a"), q33B = polynomialQuantityId("b"), q33C = polynomialQuantityId("c");
    const q33D = polynomialQuantityId("d"), q33E = polynomialQuantityId("e"), q33F = polynomialQuantityId("f");
    const q33G = polynomialQuantityId("g"), q33H = polynomialQuantityId("h"), q33I = polynomialQuantityId("i");
    const addQuadraticCoefficients = polynomialRelation("add-quadratic-coefficients");
    const addLinearCoefficients = polynomialRelation("add-linear-coefficients");
    const addConstantTerms = polynomialRelation("add-constant-terms");
    const polynomialQuestion33 = Object.freeze({
        id: "authored:algebra:33", version: 1, kind: "multi-step-mcq", difficulty: "foundational",
        prompt: Object.freeze({
            stem: "Simplify (3x² + 2x − 5) + (x² − 7x + 4).",
            context: Object.freeze([]),
            instructions: Object.freeze(["Combine coefficients of like powers of x."]),
            targetQuantityIds: Object.freeze([q33G, q33H, q33I])
        }),
        premise: Object.freeze({
            id: "authored:algebra:33:premise",
            version: 1,
            facts: Object.freeze([
                Object.freeze({ id: "first-quadratic-coefficient", role: "given", text: "The first x² coefficient is 3.", quantityId: q33A, value: 3, provenance: q33Provenance }),
                Object.freeze({ id: "first-linear-coefficient", role: "given", text: "The first x coefficient is 2.", quantityId: q33B, value: 2, provenance: q33Provenance }),
                Object.freeze({ id: "first-constant", role: "given", text: "The first constant term is −5.", quantityId: q33C, value: -5, provenance: q33Provenance }),
                Object.freeze({ id: "second-quadratic-coefficient", role: "given", text: "The second x² coefficient is 1.", quantityId: q33D, value: 1, provenance: q33Provenance }),
                Object.freeze({ id: "second-linear-coefficient", role: "given", text: "The second x coefficient is −7.", quantityId: q33E, value: -7, provenance: q33Provenance }),
                Object.freeze({ id: "second-constant", role: "given", text: "The second constant term is 4.", quantityId: q33F, value: 4, provenance: q33Provenance })
            ]),
            assumptions: Object.freeze(polynomialModel.assumptions.map(item => item.statement)),
            constraints: polynomialConstraints, sourceModelIds: Object.freeze([polynomialModel.id]), seed: "authored:algebra:33"
        }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze([
                Object.freeze({ id: "a", text: "4x² − 5x − 1", role: "correct" }),
                Object.freeze({ id: "b", text: "4x² + 9x − 1", role: "distractor", distractor: Object.freeze({ id: "linear-sign-reversal", text: "4x² + 9x − 1", misconceptionId: "polynomial-like-term-sign", diagnostic: "Adds the absolute values of the linear coefficients instead of preserving the negative sign.", derivation: "2 + 7 = 9." }) }),
                Object.freeze({ id: "c", text: "2x² − 5x − 9", role: "distractor", distractor: Object.freeze({ id: "quadratic-coefficient-subtraction", text: "2x² − 5x − 9", misconceptionId: "polynomial-coefficient-subtraction", diagnostic: "Subtracts the quadratic coefficients rather than adding like terms.", derivation: "3 − 1 = 2." }) }),
                Object.freeze({ id: "d", text: "4x² − 5x + 1", role: "distractor", distractor: Object.freeze({ id: "constant-sign-error", text: "4x² − 5x + 1", misconceptionId: "polynomial-constant-sign", diagnostic: "Combines the constant terms with an incorrect sign.", derivation: "−5 + 4 is −1, not +1." }) })
            ]),
            correctChoiceId: "a"
        }),
        solution: Object.freeze({
            steps: Object.freeze([
                Object.freeze({ id: "combine-quadratic-terms", relationId: addQuadraticCoefficients.id, targetQuantityId: q33G, inputQuantityIds: Object.freeze([q33A, q33D]), explanation: "Add x² coefficients: 3 + 1 = 4.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "combine-linear-terms", relationId: addLinearCoefficients.id, targetQuantityId: q33H, inputQuantityIds: Object.freeze([q33B, q33E]), explanation: "Add x coefficients: 2 + (−7) = −5.", dependsOn: Object.freeze([]) }),
                Object.freeze({ id: "combine-constant-terms", relationId: addConstantTerms.id, targetQuantityId: q33I, inputQuantityIds: Object.freeze([q33C, q33F]), explanation: "Add constants: −5 + 4 = −1.", dependsOn: Object.freeze([]) })
            ]),
            finalQuantityIds: Object.freeze([q33G, q33H, q33I]), oracleId: "pr759-algebra-q33-independent-oracle", independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([addQuadraticCoefficients.id, addLinearCoefficients.id, addConstantTerms.id]) }),
        knowledge: Object.freeze({
            modelId: polynomialModel.id, quantityIds: Object.freeze([q33A, q33B, q33C, q33D, q33E, q33F, q33G, q33H, q33I]),
            relationIds: Object.freeze([addQuadraticCoefficients.id, addLinearCoefficients.id, addConstantTerms.id]),
            constraintIds: Object.freeze(polynomialConstraints.map(item => item.id)), conceptIds: Object.freeze([]), provenance: q33Provenance
        }),
        explanation: "Combine like terms: (3 + 1)x² + (2 − 7)x + (−5 + 4) = 4x² − 5x − 1.",
        origin: Object.freeze({
            kind: "authored", sourceId: "pr759-algebra-bank", collectionId: COLLECTION_ID,
            collectionTitle: "Algebra and Advanced Algebra", subject: polynomialModel.subject ?? "Mathematics",
            sectionId: "polynomial-operations", sectionTitle: "Polynomial operations", sourceQuestionId: "33",
            sourcePage: Object.freeze([]), provenance: q33Provenance, validationStatus: "verified"
        })
    });
    return Object.freeze([
        compileAuthoredAssessmentQuestion(question),
        compileAuthoredAssessmentQuestion(linearQuestion),
        compileAuthoredAssessmentQuestion(quadraticQuestion),
        compileAuthoredAssessmentQuestion(percentageQuestion),
        compileAuthoredAssessmentQuestion(discountQuestion),
        compileAuthoredAssessmentQuestion(ratioQuestion),
        compileAuthoredAssessmentQuestion(mixtureQuestion),
        compileAuthoredAssessmentQuestion(orderQuestion1),
        compileAuthoredAssessmentQuestion(orderQuestion2),
        compileAuthoredAssessmentQuestion(scientificQuestion17),
        compileAuthoredAssessmentQuestion(scientificQuestion19),
        compileAuthoredAssessmentQuestion(radicalQuestion27),
        compileAuthoredAssessmentQuestion(polynomialQuestion33)
    ]);
}
