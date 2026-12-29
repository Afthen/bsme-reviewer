import { createGeneratedProblemAssessment, buildProportionalityAssessmentDraft, createProportionalityAssessment, createProportionalityConceptualAssessment, createProportionalityScenarioAssessment, createStructuredMultiStepAssessment, createMultiStepNumericalMcq } from "@core/assessment/assessment_generation.js";
import { discoverProportionalityModels } from "@core/assessment/proportionality_discovery.js";
import { crossProduct3, dotProduct3 } from "@core/physics/vector3.js";
const SUPPORTED_KINDS = new Set([
    "conceptual-mcq",
    "scenario-mcq",
    "numerical-mcq",
    "proportionality",
    "word-problem",
    "multi-step-mcq",
    "structured-multi-step"
]);
function nonEmpty(value) {
    return typeof value === "string" && value.trim().length > 0;
}
function stableHash(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
        hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
    }
    return hash >>> 0;
}
function unique(values) {
    return [...new Set(values)];
}
function relationProvenance(relation) {
    return Object.freeze({
        modelId: relation.modelId,
        sourceEntityId: relation.sourceRelationId,
        sourceField: `equations.${relation.sourceRelationId}`,
        evidenceKind: "authored",
        description: "Authored source relation \"" + relation.name + "\" parsed into a typed equation expression."
    });
}
function deduplicateProvenance(values) {
    const seen = new Set();
    const result = [];
    for (const value of values) {
        const key = [
            value.modelId,
            value.sourceEntityId,
            value.sourceField,
            value.evidenceKind
        ].join("|");
        if (seen.has(key))
            continue;
        seen.add(key);
        result.push(value);
    }
    return Object.freeze(result);
}
function createRelationAnchor(relation, model, quantities) {
    const occurrences = relation.quantityIds
        .map(quantityId => quantities.get(quantityId))
        .filter((quantity) => quantity !== undefined);
    if (occurrences.length !== relation.quantityIds.length || occurrences.length < 2)
        return null;
    const provenance = deduplicateProvenance([
        relationProvenance(relation),
        relation.provenance,
        model.provenance,
        ...occurrences.map(quantity => quantity.provenance)
    ]);
    const conceptIds = unique(occurrences
        .map(quantity => quantity.engineeringConceptId)
        .filter((id) => nonEmpty(id)));
    return Object.freeze({
        modelId: relation.modelId,
        quantityIds: Object.freeze([...relation.quantityIds]),
        relationIds: Object.freeze([relation.id]),
        constraintIds: Object.freeze(relation.constraints.map(constraint => constraint.id)),
        conceptIds: Object.freeze(conceptIds),
        provenance
    });
}
function createQuantityLabels(quantityIds, quantities) {
    const labels = {};
    for (const quantityId of quantityIds) {
        const quantity = quantities.get(quantityId);
        if (!quantity)
            continue;
        labels[quantityId] = nonEmpty(quantity.name)
            ? quantity.name
            : nonEmpty(quantity.symbol)
                ? quantity.symbol
                : quantity.localKey;
    }
    return Object.freeze(labels);
}
function createTrace(knowledge, relation, request) {
    return Object.freeze({
        generatorVersion: "assessment-engine-v1",
        seed: request.seed,
        candidateModelIds: Object.freeze(knowledge.models.map(model => model.id).sort()),
        selectedModelIds: Object.freeze([relation.modelId]),
        selectedRelationIds: Object.freeze([relation.id]),
        discoveryVersion: knowledge.version,
        compositionId: null,
        rejectedCandidates: Object.freeze([])
    });
}
function formatAssessmentValue(value) {
    return Number(value.toPrecision(6)).toString();
}
function createVectorOperationSelectionQuestion(knowledge, relation, model, quantities, request) {
    const dot = relation.kind === "vector-dot-product";
    const cross = relation.kind === "vector-cross-product";
    if (!dot && !cross)
        return null;
    const byKey = new Map(relation.quantityIds.map(id => quantities.get(id))
        .filter((quantity) => quantity !== undefined)
        .map(quantity => [quantity.localKey, quantity]));
    const outputKey = dot ? "W" : relation.sourceRelationId.endsWith("-x") ? "Mx"
        : relation.sourceRelationId.endsWith("-y") ? "My" : relation.sourceRelationId.endsWith("-z") ? "Mz" : "";
    const output = byKey.get(outputKey);
    if (!output)
        return null;
    const inputKeys = dot ? ["Fx", "Fy", "Fz", "dx", "dy", "dz"]
        : outputKey === "Mx" ? ["ry", "Fz", "rz", "Fy"]
            : outputKey === "My" ? ["rz", "Fx", "rx", "Fz"] : ["rx", "Fy", "ry", "Fx"];
    const inputs = inputKeys.map(key => byKey.get(key));
    if (inputs.some(quantity => !quantity))
        return null;
    const sourceInputs = inputs;
    const expectedUnits = dot ? ["N", "N", "N", "m", "m", "m"] : ["m", "N", "m", "N"];
    if (sourceInputs.some((quantity, index) => quantity.unitSemantics.status !== "known" || quantity.unit !== expectedUnits[index]) ||
        output.unitSemantics.status !== "known" || output.unit !== (dot ? "J" : "N*m"))
        return null;
    // Independent physical-concept oracle: work is scalar (dot); moment is vector (cross).
    const oracleOperation = outputKey === "W" ? "dot-product"
        : outputKey === "Mx" || outputKey === "My" || outputKey === "Mz" ? "cross-product" : null;
    if (oracleOperation !== (dot ? "dot-product" : "cross-product"))
        return null;
    const anchor = createRelationAnchor(relation, model, quantities);
    if (!anchor || anchor.provenance.length === 0)
        return null;
    const trace = createTrace(knowledge, relation, request);
    const correctId = oracleOperation;
    const wrongId = dot ? "cross-product" : "dot-product";
    const choices = [
        Object.freeze({ id: correctId, text: dot ? "Dot product (scalar product): F · d" : "Cross product (vector product): r × F", role: "correct" }),
        Object.freeze({ id: wrongId, text: dot ? "Cross product (vector product): F × d" : "Dot product (scalar product): r · F", role: "distractor",
            distractor: Object.freeze({ id: "candidate-error:wrong-vector-operation", text: "Candidate wrong vector operation",
                misconceptionId: "candidate-error:wrong-vector-operation",
                diagnostic: "Candidate error model: selecting the other vector operation. This is not a learner diagnosis.",
                derivation: dot ? "Select the vector product instead of the scalar product required for work." : "Select the scalar product instead of the vector product required for moment." }) }),
        Object.freeze({ id: "component-wise-addition", text: "Component-wise addition of the vectors", role: "distractor",
            distractor: Object.freeze({ id: "candidate-error:component-wise-addition", text: "Candidate component-wise addition",
                misconceptionId: "candidate-error:component-wise-addition",
                diagnostic: "Candidate error model: adding corresponding vector components. This is not a learner diagnosis.",
                derivation: "Add corresponding components rather than applying the required vector product." }) }),
        Object.freeze({ id: "component-wise-multiplication", text: "Component-wise multiplication without a vector product", role: "distractor",
            distractor: Object.freeze({ id: "candidate-error:component-wise-multiplication", text: "Candidate component-wise multiplication",
                misconceptionId: "candidate-error:component-wise-multiplication",
                diagnostic: "Candidate error model: multiplying corresponding components independently. This is not a learner diagnosis.",
                derivation: "Multiply matching components without computing the required scalar or vector product." }) })
    ];
    const facts = sourceInputs.map(quantity => Object.freeze({
        id: "context:" + quantity.id, role: "context", text: quantity.name + " (" + quantity.symbol + ")",
        quantityId: quantity.id, unit: quantity.unit ?? "",
        provenance: Object.freeze([quantity.provenance, relation.provenance, model.provenance])
    }));
    facts.push(Object.freeze({ id: "target:" + output.id, role: "target",
        text: output.name + " (" + output.symbol + ")", quantityId: output.id,
        provenance: Object.freeze([output.provenance, relation.provenance, model.provenance]) }));
    const explanation = dot
        ? "Work is a scalar formed from force and displacement, so the governing operation is the dot product F·d."
        : "Moment is a vector formed from position and force, so the governing operation is the cross product r×F using the right-hand rule.";
    return Object.freeze({
        id: "assessment:" + relation.id + ":" + request.seed + ":method-selection",
        version: 1, kind: "conceptual-mcq", difficulty: request.difficulty?.[0] ?? "intermediate",
        origin: Object.freeze({ kind: "generated" }),
        response: Object.freeze({ kind: "single-choice", choices: Object.freeze(choices), correctChoiceId: correctId }),
        prompt: Object.freeze({
            stem: dot ? "Work is a scalar quantity formed from force and displacement. Which vector operation determines the work done by a constant force?"
                : "Moment is a vector quantity formed from position and force. Which vector operation determines the moment about the reference point?",
            context: Object.freeze([model.title]),
            instructions: Object.freeze(["Select the governing vector operation. No numerical calculation is required."]),
            targetQuantityIds: Object.freeze([output.id])
        }),
        premise: Object.freeze({
            id: "premise:" + relation.id + ":" + request.seed + ":method-selection", version: 1, facts: Object.freeze(facts),
            assumptions: Object.freeze(relation.assumptions.map(assumption => assumption.statement)),
            constraints: Object.freeze([...relation.constraints]), sourceModelIds: Object.freeze([model.id]), seed: request.seed
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({ id: "step:" + output.id + ":method-selection", relationId: relation.id,
                    targetQuantityId: output.id, inputQuantityIds: Object.freeze(sourceInputs.map(quantity => quantity.id)),
                    explanation, dependsOn: Object.freeze([]) })]),
            finalQuantityIds: Object.freeze([output.id]), oracleId: "vector3-operation-selection-oracle-v1", independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([relation.id]) }),
        knowledge: anchor, generation: trace, explanation
    });
}
function createVectorProductQuestion(knowledge, relation, model, quantities, request) {
    const byKey = new Map(relation.quantityIds
        .map(id => quantities.get(id))
        .filter((quantity) => quantity !== undefined)
        .map(quantity => [quantity.localKey, quantity]));
    const dot = relation.kind === "vector-dot-product";
    const cross = relation.kind === "vector-cross-product";
    if (!dot && !cross)
        return null;
    const outputKey = dot
        ? "W"
        : relation.sourceRelationId.endsWith("-x")
            ? "Mx"
            : relation.sourceRelationId.endsWith("-y")
                ? "My"
                : relation.sourceRelationId.endsWith("-z")
                    ? "Mz"
                    : "";
    const output = byKey.get(outputKey);
    if (!output)
        return null;
    const inputKeys = dot
        ? ["Fx", "Fy", "Fz", "dx", "dy", "dz"]
        : outputKey === "Mx"
            ? ["ry", "Fz", "rz", "Fy"]
            : outputKey === "My"
                ? ["rz", "Fx", "rx", "Fz"]
                : ["rx", "Fy", "ry", "Fx"];
    const inputs = inputKeys.map(key => byKey.get(key));
    if (inputs.some(quantity => !quantity))
        return null;
    const sourceInputs = inputs;
    const expectedUnits = dot
        ? ["N", "N", "N", "m", "m", "m"]
        : outputKey === "Mx"
            ? ["m", "N", "m", "N"]
            : outputKey === "My"
                ? ["m", "N", "m", "N"]
                : ["m", "N", "m", "N"];
    const outputUnit = dot ? "J" : "N*m";
    if (sourceInputs.some((quantity, index) => quantity.unitSemantics.status !== "known" || quantity.unit !== expectedUnits[index]) ||
        output.unitSemantics.status !== "known" || output.unit !== outputUnit) {
        return null;
    }
    const scale = 1 + stableHash(request.seed + "|" + relation.id + "|scale") % 3;
    const vectorValues = dot
        ? { Fx: 2 * scale, Fy: -3 * scale, Fz: 4 * scale, dx: 4, dy: 3, dz: 2 }
        : { rx: 2, ry: 3, rz: 4, Fx: 5 * scale, Fy: 7 * scale, Fz: 11 * scale };
    const valueOf = (key) => vectorValues[key] ?? Number.NaN;
    let expectedValue;
    let distractorValues;
    let explanation;
    if (dot) {
        expectedValue = dotProduct3({ x: valueOf("Fx"), y: valueOf("Fy"), z: valueOf("Fz") }, { x: valueOf("dx"), y: valueOf("dy"), z: valueOf("dz") });
        const xTerm = valueOf("Fx") * valueOf("dx");
        const yTerm = valueOf("Fy") * valueOf("dy");
        const zTerm = valueOf("Fz") * valueOf("dz");
        distractorValues = [-expectedValue, xTerm + yTerm, xTerm + yTerm - zTerm];
        explanation = "Work is the scalar dot product F·d = Fx dx + Fy dy + Fz dz. The independent vector oracle evaluates all three signed component products.";
    }
    else {
        const moment = crossProduct3({ x: valueOf("rx"), y: valueOf("ry"), z: valueOf("rz") }, { x: valueOf("Fx"), y: valueOf("Fy"), z: valueOf("Fz") });
        expectedValue = outputKey === "Mx" ? moment.x : outputKey === "My" ? moment.y : moment.z;
        const first = valueOf(inputKeys[0] ?? "") * valueOf(inputKeys[1] ?? "");
        const second = valueOf(inputKeys[2] ?? "") * valueOf(inputKeys[3] ?? "");
        distractorValues = [-expectedValue, first, first + second];
        explanation = "The moment component is the corresponding component of r×F, evaluated independently with the right-handed cross-product oracle.";
    }
    if (!Number.isFinite(expectedValue) || expectedValue === 0 ||
        distractorValues.some(value => !Number.isFinite(value)) ||
        new Set([expectedValue, ...distractorValues]).size !== 4)
        return null;
    const anchor = createRelationAnchor(relation, model, quantities);
    if (!anchor || anchor.provenance.length === 0)
        return null;
    const trace = createTrace(knowledge, relation, request);
    const unit = output.unit ?? outputUnit;
    const format = (value) => formatAssessmentValue(value) + " " + unit;
    const choices = [
        Object.freeze({ id: "correct", text: format(expectedValue), role: "correct" }),
        Object.freeze({
            id: "sign-reversal",
            text: format(distractorValues[0] ?? Number.NaN),
            role: "distractor",
            distractor: Object.freeze({
                id: "candidate-error:sign-reversal",
                text: "Candidate sign reversal",
                misconceptionId: "candidate-error:sign-reversal",
                diagnostic: "Candidate error model: reversing the vector-product orientation or overall sign. This is not a learner diagnosis.",
                derivation: "Negate the independently calculated vector-product component."
            })
        }),
        Object.freeze({
            id: "omitted-component",
            text: format(distractorValues[1] ?? Number.NaN),
            role: "distractor",
            distractor: Object.freeze({
                id: "candidate-error:omitted-component",
                text: "Candidate omitted component",
                misconceptionId: "candidate-error:omitted-component",
                diagnostic: "Candidate error model: omitting one component contribution. This is not a learner diagnosis.",
                derivation: dot
                    ? "Omit the z-component product and retain only the x- and y-component products."
                    : "Retain the first determinant product and omit the second."
            })
        }),
        Object.freeze({
            id: "wrong-operation",
            text: format(distractorValues[2] ?? Number.NaN),
            role: "distractor",
            distractor: Object.freeze({
                id: "candidate-error:wrong-operation",
                text: "Candidate incorrect component operation",
                misconceptionId: "candidate-error:wrong-operation",
                diagnostic: "Candidate error model: using addition where the signed component formula requires subtraction. This is not a learner diagnosis.",
                derivation: dot
                    ? "Subtract the z-component contribution instead of adding its signed product."
                    : "Add the two determinant products instead of subtracting the second."
            })
        })
    ];
    const facts = sourceInputs.map(quantity => {
        const value = valueOf(quantity.localKey);
        return Object.freeze({
            id: "given:" + quantity.id,
            role: "given",
            text: quantity.name + " (" + quantity.symbol + ") = " + formatAssessmentValue(value) + " " + (quantity.unit ?? ""),
            quantityId: quantity.id,
            value,
            unit: quantity.unit ?? "",
            provenance: Object.freeze([quantity.provenance, relation.provenance, model.provenance])
        });
    });
    facts.push(Object.freeze({
        id: "target:" + output.id,
        role: "target",
        text: output.name + " (" + output.symbol + ")",
        quantityId: output.id,
        provenance: Object.freeze([output.provenance, relation.provenance, model.provenance])
    }));
    const inputIds = sourceInputs.map(quantity => quantity.id);
    return Object.freeze({
        id: "assessment:" + relation.id + ":" + request.seed,
        version: 1,
        kind: "numerical-mcq",
        difficulty: request.difficulty?.[0] ?? "intermediate",
        origin: Object.freeze({ kind: "generated" }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze(choices),
            correctChoiceId: "correct"
        }),
        prompt: Object.freeze({
            stem: dot
                ? "A constant force has the stated Cartesian components and acts through the stated displacement. Calculate the work done, W."
                : "A force acts at the stated position relative to the moment reference point. Using the right-hand rule, calculate " + output.symbol + ".",
            context: Object.freeze([model.title]),
            instructions: Object.freeze(["Use the stated SI components in the common right-handed Cartesian frame.", "Select the numerical result with the displayed unit."]),
            targetQuantityIds: Object.freeze([output.id])
        }),
        premise: Object.freeze({
            id: "premise:" + relation.id + ":" + request.seed,
            version: 1,
            facts: Object.freeze(facts),
            assumptions: Object.freeze(relation.assumptions.map(assumption => assumption.statement)),
            constraints: Object.freeze([...relation.constraints]),
            sourceModelIds: Object.freeze([model.id]),
            seed: request.seed
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "step:" + output.id,
                    relationId: relation.id,
                    targetQuantityId: output.id,
                    inputQuantityIds: Object.freeze(inputIds),
                    explanation,
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([output.id]),
            oracleId: dot ? "vector3-dot-product-oracle-v1" : "vector3-cross-product-oracle-v1",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([relation.id]) }),
        knowledge: anchor,
        generation: trace,
        explanation
    });
}
function createTrigonometricProjectionQuestion(knowledge, relation, model, quantities, request) {
    const vertical = relation.sourceRelationId === "inclined-member-vertical-projection";
    const horizontal = relation.sourceRelationId === "inclined-member-horizontal-projection";
    if (!vertical && !horizontal)
        return null;
    const byKey = new Map(relation.quantityIds
        .map(id => quantities.get(id))
        .filter((quantity) => quantity !== undefined)
        .map(quantity => [quantity.localKey, quantity]));
    const memberLength = byKey.get("memberLength");
    const inclination = byKey.get("inclination");
    const output = byKey.get(vertical ? "verticalProjection" : "horizontalProjection");
    if (!memberLength || !inclination || !output ||
        memberLength.unitSemantics.status !== "known" || memberLength.unit !== "m" ||
        inclination.unitSemantics.status !== "known" || inclination.unit !== "rad" ||
        output.unitSemantics.status !== "known" || output.unit !== "m")
        return null;
    const lengthValue = 10;
    const angleValue = Math.PI / 6;
    const expectedValue = lengthValue * (vertical ? Math.sin(angleValue) : Math.cos(angleValue));
    const distractorValues = vertical
        ? [lengthValue * Math.cos(angleValue), lengthValue * Math.tan(angleValue), lengthValue / Math.sin(angleValue)]
        : [lengthValue * Math.sin(angleValue), lengthValue * Math.tan(angleValue), lengthValue / Math.cos(angleValue)];
    if (!Number.isFinite(expectedValue) || expectedValue <= 0 ||
        distractorValues.some(value => !Number.isFinite(value)) ||
        new Set([expectedValue, ...distractorValues]).size !== 4)
        return null;
    const anchor = createRelationAnchor(relation, model, quantities);
    if (!anchor || anchor.provenance.length === 0)
        return null;
    const trace = createTrace(knowledge, relation, request);
    const format = (value) => formatAssessmentValue(value) + " m";
    const distractorNames = ["Complementary projection", "Tangent used as a projection ratio", "Reciprocal trigonometric ratio"];
    const distractorIds = ["complementary-projection", "tangent-as-projection", "reciprocal-ratio"];
    const distractorDerivations = vertical
        ? ["Use cosine instead of sine.", "Use tangent of the inclination as the ratio to member length.", "Divide member length by the sine ratio."]
        : ["Use sine instead of cosine.", "Use tangent of the inclination as the ratio to member length.", "Divide member length by the cosine ratio."];
    const choices = [
        Object.freeze({ id: "correct", text: format(expectedValue), role: "correct" }),
        ...distractorValues.map((value, index) => Object.freeze({
            id: distractorIds[index] ?? "unsupported-distractor",
            text: format(value),
            role: "distractor",
            distractor: Object.freeze({
                id: "candidate-error:" + (distractorIds[index] ?? "unsupported"),
                text: distractorNames[index] ?? "Candidate incorrect projection",
                misconceptionId: "candidate-error:trigonometric-projection",
                diagnostic: "Candidate error model for a trigonometric projection. This is not a learner diagnosis.",
                derivation: distractorDerivations[index] ?? ""
            })
        }))
    ];
    const facts = [
        Object.freeze({
            id: "given:" + memberLength.id, role: "given",
            text: memberLength.name + " (" + memberLength.symbol + ") = " + formatAssessmentValue(lengthValue) + " m",
            quantityId: memberLength.id, value: lengthValue, unit: "m",
            provenance: Object.freeze([memberLength.provenance, relation.provenance, model.provenance])
        }),
        Object.freeze({
            id: "given:" + inclination.id, role: "given",
            text: inclination.name + " (" + inclination.symbol + ") = 30° (π/6 rad)",
            quantityId: inclination.id, value: angleValue, unit: "rad",
            provenance: Object.freeze([inclination.provenance, relation.provenance, model.provenance])
        }),
        Object.freeze({
            id: "target:" + output.id, role: "target",
            text: output.name + " (" + output.symbol + ")",
            quantityId: output.id,
            provenance: Object.freeze([output.provenance, relation.provenance, model.provenance])
        })
    ];
    const assumptions = [
        ...model.assumptions.map(assumption => assumption.statement),
        ...relation.assumptions.map(assumption => assumption.statement)
    ];
    const constraints = [
        ...knowledge.constraints.filter(constraint => constraint.modelId === model.id),
        ...relation.constraints
    ];
    const explanation = vertical
        ? "The vertical projection is L sin(θ). The independent trigonometric oracle evaluates 10 sin(π/6) = 5 m."
        : "The horizontal projection is L cos(θ). The independent trigonometric oracle evaluates 10 cos(π/6) = 5√3 m.";
    return Object.freeze({
        id: "assessment:" + relation.id + ":" + request.seed,
        version: 1,
        kind: "numerical-mcq",
        difficulty: request.difficulty?.[0] ?? "intermediate",
        origin: Object.freeze({ kind: "generated" }),
        response: Object.freeze({
            kind: "single-choice",
            choices: Object.freeze(choices),
            correctChoiceId: "correct"
        }),
        prompt: Object.freeze({
            stem: "A straight member has a length of 10 m and an inclination of 30° above the horizontal. Calculate its " + (vertical ? "vertical" : "horizontal") + " projection.",
            context: Object.freeze([model.title]),
            instructions: Object.freeze(["Use radians internally for trigonometric evaluation.", "Select the projection length in metres."]),
            targetQuantityIds: Object.freeze([output.id])
        }),
        premise: Object.freeze({
            id: "premise:" + relation.id + ":" + request.seed,
            version: 1,
            facts: Object.freeze(facts),
            assumptions: Object.freeze(assumptions),
            constraints: Object.freeze(constraints),
            sourceModelIds: Object.freeze([model.id]),
            seed: request.seed
        }),
        solution: Object.freeze({
            steps: Object.freeze([Object.freeze({
                    id: "step:" + output.id,
                    relationId: relation.id,
                    targetQuantityId: output.id,
                    inputQuantityIds: Object.freeze([memberLength.id, inclination.id]),
                    explanation,
                    dependsOn: Object.freeze([])
                })]),
            finalQuantityIds: Object.freeze([output.id]),
            oracleId: "inclined-member-trigonometric-projection-oracle-v1",
            independentlyValidated: true
        }),
        reasoning: Object.freeze({ kind: "relation-chain", relationIds: Object.freeze([relation.id]) }),
        knowledge: anchor,
        generation: trace,
        explanation
    });
}
function isUnsafeRatioDomain(domain) {
    if (!domain)
        return false;
    return typeof domain.min === "number" ||
        typeof domain.max === "number" ||
        typeof domain.minimum === "number" ||
        typeof domain.maximum === "number" ||
        Array.isArray(domain.oneOf);
}
function isIntegerDomain(domain) {
    return domain?.integer === true;
}
function createDeterministicChanges(model, knowledge, quantities, seed) {
    const eligible = model.factors.filter(factor => {
        const quantity = quantities.get(factor.quantityId);
        if (!quantity)
            return false;
        if (isUnsafeRatioDomain(quantity.domain))
            return false;
        const constraints = knowledge.constraints.filter((constraint) => constraint.kind === "variable-domain" && constraint.quantityId === factor.quantityId);
        return !constraints.some(constraint => isUnsafeRatioDomain(constraint.domain));
    }).sort((left, right) => left.quantityId.localeCompare(right.quantityId));
    if (eligible.length === 0)
        return Object.freeze([]);
    const count = Math.min(eligible.length, 1 + stableHash(`${seed}|${model.relationId}|count`) % Math.min(2, eligible.length));
    const start = stableHash(`${seed}|${model.relationId}|start`) % eligible.length;
    const ratios = [2, 0.5, 1.5, 0.75];
    const changes = [];
    for (let offset = 0; offset < count; offset += 1) {
        const factor = eligible[(start + offset) % eligible.length];
        if (!factor)
            continue;
        const quantity = quantities.get(factor.quantityId);
        if (!quantity)
            continue;
        const integerDomain = isIntegerDomain(quantity.domain) ||
            knowledge.constraints.some(constraint => constraint.kind === "variable-domain" &&
                constraint.quantityId === factor.quantityId &&
                isIntegerDomain(constraint.domain));
        const ratio = integerDomain
            ? 2
            : ratios[stableHash(`${seed}|${model.relationId}|${factor.quantityId}`) % ratios.length] ?? 2;
        changes.push(Object.freeze({ quantityId: factor.quantityId, factor: ratio }));
    }
    return Object.freeze(changes);
}
/** Independent ratio oracle over the AST-discovered rational exponents. */
function evaluateMonomialOracle(model, changes) {
    let result = 1;
    for (const change of changes) {
        const factor = model.factors.find(item => item.quantityId === change.quantityId);
        if (!factor)
            return null;
        result *= Math.pow(change.factor, factor.exponentNumerator / factor.exponentDenominator);
        if (!Number.isFinite(result) || result <= 0)
            return null;
    }
    return result;
}
function isValidSelectionResponse(question, response) {
    if (!Array.isArray(response.options) || response.options.length < 2 || response.options.length > 8)
        return false;
    const ids = response.options.map(option => option.id);
    if (new Set(ids).size !== ids.length || new Set(response.options.map(option => option.label)).size !== ids.length)
        return false;
    if (!nonEmpty(response.correctOptionId) || !ids.includes(response.correctOptionId))
        return false;
    return response.options.every(option => {
        if (!nonEmpty(option.id) || !nonEmpty(option.label) || !nonEmpty(option.evidenceId) ||
            option.provenance.length === 0)
            return false;
        if (response.purpose === "governing-equation")
            return question.knowledge.relationIds.includes(option.evidenceId);
        if (response.purpose === "constraint")
            return question.knowledge.constraintIds.includes(option.evidenceId);
        return question.premise.assumptions.includes(option.evidenceId) ||
            (question.reasoning.kind === "scenario" && question.reasoning.assumptionIds.includes(option.evidenceId));
    });
}
function isValidQuestion(question, request) {
    const validOracle = question.solution.independentlyValidated === true;
    const validSolution = question.solution.steps.length > 0 &&
        question.solution.steps.every(step => question.knowledge.relationIds.includes(step.relationId) &&
            question.knowledge.quantityIds.includes(step.targetQuantityId) &&
            step.inputQuantityIds.every(id => question.knowledge.quantityIds.includes(id))) &&
        question.solution.finalQuantityIds.length > 0 &&
        question.solution.finalQuantityIds.every(id => question.knowledge.quantityIds.includes(id));
    if (!nonEmpty(question.id) || !nonEmpty(question.prompt.stem) ||
        !nonEmpty(question.solution.oracleId) || !validOracle ||
        question.generation.seed !== request.seed || question.premise.seed !== request.seed ||
        question.premise.facts.length === 0 || question.premise.facts.some(fact => fact.provenance.length === 0 ||
        (fact.quantityId !== undefined && !question.knowledge.quantityIds.includes(fact.quantityId))) ||
        question.premise.sourceModelIds.length === 0 ||
        question.premise.sourceModelIds.some(id => !question.generation.selectedModelIds.includes(id)) ||
        !validSolution ||
        !nonEmpty(question.knowledge.modelId) ||
        question.knowledge.quantityIds.length === 0 || question.knowledge.relationIds.length === 0 ||
        question.knowledge.provenance.length === 0 ||
        question.generation.selectedRelationIds.some(id => !question.knowledge.relationIds.includes(id)) ||
        question.generation.selectedModelIds.length === 0 ||
        question.generation.selectedRelationIds.length === 0 ||
        question.generation.selectedModelIds.some(id => !question.generation.candidateModelIds.includes(id)) ||
        !request.kinds.includes(question.kind)) {
        return false;
    }
    if (question.response.kind === "single-choice") {
        const response = question.response;
        const correct = response.choices.filter(choice => choice.role === "correct");
        const distractors = response.choices.filter(choice => choice.role === "distractor");
        return response.choices.length === 4 &&
            new Set(response.choices.map(choice => choice.text)).size === 4 &&
            correct.length === 1 &&
            correct[0]?.id === response.correctChoiceId &&
            distractors.length === 3 &&
            distractors.every(choice => nonEmpty(choice.distractor?.misconceptionId) &&
                nonEmpty(choice.distractor?.diagnostic) &&
                nonEmpty(choice.distractor?.derivation));
    }
    if (question.response.kind === "numeric") {
        const response = question.response;
        return Number.isFinite(response.expectedValue) &&
            nonEmpty(response.unit) &&
            Number.isFinite(response.absoluteTolerance) && response.absoluteTolerance >= 0 &&
            Number.isFinite(response.relativeTolerance) && response.relativeTolerance >= 0;
    }
    if (question.response.kind === "structured") {
        const response = question.response;
        const fieldIds = response.fields.map(field => field.id);
        return question.kind === "structured-multi-step" &&
            response.fields.length >= 2 &&
            new Set(fieldIds).size === fieldIds.length &&
            response.fields.every(field => {
                if (!nonEmpty(field.id) || !nonEmpty(field.label))
                    return false;
                if (field.response.kind === "selection") {
                    return isValidSelectionResponse(question, field.response);
                }
                if (!question.knowledge.quantityIds.includes(field.response.targetQuantityId))
                    return false;
                return field.response.kind === "numeric"
                    ? Number.isFinite(field.response.expectedValue) && nonEmpty(field.response.unit) &&
                        Number.isFinite(field.response.absoluteTolerance) && field.response.absoluteTolerance >= 0 &&
                        Number.isFinite(field.response.relativeTolerance) && field.response.relativeTolerance >= 0
                    : nonEmpty(field.response.canonicalExpression) &&
                        field.response.equivalentForms.every(nonEmpty);
            });
    }
    return false;
}
function createGeneratedProblemAnchor(problem, candidate, theory, quantities, request) {
    if (!problem || !nonEmpty(problem.topicId) || candidate.sourceModelIds.length === 0 ||
        !nonEmpty(candidate.oracleId) ||
        (candidate.compositionId !== null && candidate.compositionId !== problem.topicId) ||
        (candidate.compositionId === null && !candidate.sourceModelIds.includes(problem.topicId))) {
        return null;
    }
    const relationIds = unique(problem.solution
        .map(step => step.eqId ?? step.masteryId)
        .filter((id) => nonEmpty(id)));
    const quantityIds = unique([
        ...Object.keys(problem.varsDb),
        ...problem.givens,
        ...(problem.targets ?? []),
        ...problem.solution.flatMap(step => [
            step.targetVar,
            ...(step.inputVars ?? []),
            ...(step.nodes ?? [])
        ].filter((id) => nonEmpty(id)))
    ]);
    const selectedScopes = theory.models.filter(model => candidate.sourceModelIds.includes(model.topicId));
    if (selectedScopes.length !== unique(candidate.sourceModelIds).length)
        return null;
    const selectedScopeIds = new Set(selectedScopes.map(model => model.id));
    const sourceEquations = problem.equations.length > 0 ? problem.equations : problem.solverRelations;
    const sourceProvenance = sourceEquations
        .filter(equation => nonEmpty(equation.id))
        .map(equation => Object.freeze({
        modelId: problem.topicId,
        sourceEntityId: equation.id,
        sourceField: `equations.${equation.id}`,
        evidenceKind: "authored"
    }));
    const theoryProvenance = theory.relations
        .filter(relation => selectedScopeIds.has(relation.modelId))
        .map(relation => relation.provenance);
    const modelProvenance = selectedScopes.map(model => model.provenance);
    const quantityProvenance = theory.quantities
        .filter(quantity => selectedScopeIds.has(quantity.modelId) && quantityIds.includes(quantity.id))
        .map(quantity => quantity.provenance);
    const provenance = deduplicateProvenance([
        ...sourceProvenance,
        ...theoryProvenance,
        ...modelProvenance,
        ...quantityProvenance,
        Object.freeze({
            modelId: problem.topicId,
            sourceEntityId: problem.topicId,
            sourceField: "generated-problem-system",
            evidenceKind: "derived",
            description: "Generated system values and derivation are anchored to the selected engineering model."
        })
    ]);
    if (relationIds.length === 0 || quantityIds.length === 0 || provenance.length === 0)
        return null;
    const conceptIds = unique(theory.quantities
        .filter(quantity => selectedScopeIds.has(quantity.modelId) && quantityIds.includes(quantity.id))
        .map(quantity => quantity.engineeringConceptId)
        .filter((id) => nonEmpty(id)));
    const constraints = theory.constraints.filter(constraint => selectedScopeIds.has(constraint.modelId));
    const assumptions = selectedScopes.flatMap(model => model.assumptions.map(assumption => assumption.statement));
    const knowledge = Object.freeze({
        modelId: problem.topicId,
        quantityIds: Object.freeze(quantityIds),
        relationIds: Object.freeze(relationIds),
        constraintIds: Object.freeze(constraints.map(constraint => constraint.id)),
        conceptIds: Object.freeze(conceptIds),
        provenance
    });
    const candidateModelIds = unique(theory.models.map(model => model.topicId)).sort();
    const selectedModelIds = unique(candidate.sourceModelIds).sort();
    if (selectedModelIds.length !== candidate.sourceModelIds.length ||
        selectedModelIds.some(id => !candidateModelIds.includes(id))) {
        return null;
    }
    const generation = Object.freeze({
        generatorVersion: "assessment-engine-v1",
        seed: request.seed,
        candidateModelIds: Object.freeze(candidateModelIds),
        selectedModelIds: Object.freeze(selectedModelIds),
        selectedRelationIds: Object.freeze(relationIds),
        discoveryVersion: theory.version,
        compositionId: candidate.compositionId,
        rejectedCandidates: Object.freeze([])
    });
    return Object.freeze({ knowledge, generation, assumptions: Object.freeze(unique(assumptions)), constraints: Object.freeze(constraints) });
}
function makeResult(knowledge, questions, artifacts, diagnostics, requestedCount) {
    const status = requestedCount > 0 && questions.length >= requestedCount
        ? "complete"
        : questions.length > 0
            ? "partial"
            : "unavailable";
    return Object.freeze({
        status,
        questions: Object.freeze([...questions]),
        artifacts: Object.freeze([...artifacts]),
        diagnostics: Object.freeze([...diagnostics]),
        knowledgeVersion: knowledge?.version ?? 1
    });
}
/** Creates the first runtime assessment engine over discovered engineering relations. */
export function createAssessmentEngine(options = {}) {
    return Object.freeze({
        generate(knowledge, request) {
            const diagnostics = [];
            if (!knowledge || !request || !Number.isSafeInteger(request.count) || request.count < 1 ||
                !Array.isArray(request.kinds) || request.kinds.length === 0 ||
                !nonEmpty(request.seed) ||
                !Number.isSafeInteger(request.maxCandidateEvaluations) || request.maxCandidateEvaluations < 1 ||
                !Number.isSafeInteger(request.maxCompositionDepth) || request.maxCompositionDepth < 0) {
                return makeResult(knowledge, [], [], [{
                        code: "INVALID_REQUEST",
                        message: "Assessment generation requires a positive count, nonempty kinds and seed, and valid evaluation limits."
                    }], request?.count ?? 1);
            }
            const requestedKinds = unique(request.kinds);
            const unsupportedKinds = requestedKinds.filter(kind => !SUPPORTED_KINDS.has(kind));
            for (const kind of unsupportedKinds) {
                diagnostics.push({
                    code: "NO_STRATEGY_REGISTERED",
                    message: `No runtime generation strategy is registered for ${kind}.`
                });
            }
            if ((requestedKinds.includes("word-problem") || requestedKinds.includes("multi-step-mcq") || requestedKinds.includes("structured-multi-step")) && !options.problemProvider) {
                diagnostics.push({
                    code: "WORD_PROBLEM_PROVIDER_REQUIRED",
                    message: "Word-problem generation requires an injected provider backed by the loaded topic/problem generator."
                });
            }
            const quantities = new Map(knowledge.quantities.map(quantity => [quantity.id, quantity]));
            const models = new Map(knowledge.models.map(model => [model.id, model]));
            const requestedModels = request.modelIds ? new Set(request.modelIds) : null;
            const requestedTargets = request.targetQuantityIds ? new Set(request.targetQuantityIds) : null;
            const difficulties = request.difficulty?.length ? request.difficulty : ["intermediate"];
            const questions = [];
            const artifacts = [];
            const requiredKinds = requestedKinds.filter(kind => SUPPORTED_KINDS.has(kind)).slice(0, request.count);
            const hasEnoughCandidates = () => questions.length >= request.count &&
                requiredKinds.every(kind => questions.some(question => question.kind === kind));
            const seenQuestionIds = new Set();
            const seenVectorMethodModels = new Set();
            let candidateEvaluations = 0;
            let generatedIndex = 0;
            const addQuestion = (question, candidateId) => {
                if (!question) {
                    diagnostics.push({
                        code: "CANDIDATE_REJECTED",
                        message: "Candidate could not satisfy the shared assessment contract or its independent oracle check.",
                        candidateId
                    });
                    return false;
                }
                if (!isValidQuestion(question, request)) {
                    diagnostics.push({
                        code: "QUESTION_CONTRACT_REJECTED",
                        message: "Generated question failed provenance, response, solution, seed, or misconception validation.",
                        candidateId: question.id
                    });
                    return false;
                }
                if (seenQuestionIds.has(question.id))
                    return false;
                seenQuestionIds.add(question.id);
                questions.push(question);
                generatedIndex += 1;
                return true;
            };
            if (requestedKinds.some(kind => kind === "conceptual-mcq" || kind === "scenario-mcq" || kind === "numerical-mcq" || kind === "proportionality")) {
                const relations = [...knowledge.relations]
                    .filter(relation => !requestedModels || requestedModels.has(relation.modelId))
                    .sort((left, right) => left.id.localeCompare(right.id));
                relationLoop: for (const relation of relations) {
                    if (candidateEvaluations >= request.maxCandidateEvaluations) {
                        diagnostics.push({
                            code: "CANDIDATE_EVALUATION_LIMIT",
                            message: `Stopped after ${request.maxCandidateEvaluations} relation candidates.`,
                            candidateId: relation.id
                        });
                        break;
                    }
                    candidateEvaluations += 1;
                    const modelScope = models.get(relation.modelId);
                    const vectorProductRelation = relation.kind === "vector-dot-product" || relation.kind === "vector-cross-product";
                    if (!modelScope || (!relation.solverCapable && !vectorProductRelation) || relation.expression.status !== "parsed") {
                        diagnostics.push({
                            code: "RELATION_NOT_SOLVER_READY",
                            message: "Relation is missing a loaded model, a parsed expression, or solver-capable source metadata.",
                            candidateId: relation.id
                        });
                        continue;
                    }
                    if (relation.kind === "vector-dot-product" || relation.kind === "vector-cross-product") {
                        if (requestedKinds.includes("conceptual-mcq") && !seenVectorMethodModels.has(modelScope.id)) {
                            seenVectorMethodModels.add(modelScope.id);
                            const methodQuestion = createVectorOperationSelectionQuestion(knowledge, relation, modelScope, quantities, request);
                            addQuestion(methodQuestion, relation.id + ":vector-method-selection");
                            if (hasEnoughCandidates())
                                break relationLoop;
                        }
                        if (requestedKinds.includes("numerical-mcq")) {
                            const question = createVectorProductQuestion(knowledge, relation, modelScope, quantities, request);
                            addQuestion(question, relation.id + ":vector-product");
                            if (hasEnoughCandidates())
                                break relationLoop;
                        }
                        continue;
                    }
                    if (relation.kind === "engineering-dimension-recovery" &&
                        (relation.sourceRelationId === "inclined-member-vertical-projection" ||
                            relation.sourceRelationId === "inclined-member-horizontal-projection")) {
                        if (requestedKinds.includes("numerical-mcq")) {
                            addQuestion(createTrigonometricProjectionQuestion(knowledge, relation, modelScope, quantities, request), relation.id + ":trigonometric-projection");
                            if (hasEnoughCandidates())
                                break relationLoop;
                        }
                        continue;
                    }
                    const discoveredModels = discoverProportionalityModels(relation);
                    if (discoveredModels.length === 0) {
                        diagnostics.push({
                            code: "RELATION_NOT_MONOMIAL",
                            message: "Relation is not a supported monomial proportionality law; it remains available to other strategies.",
                            candidateId: relation.id
                        });
                        continue;
                    }
                    for (const model of discoveredModels) {
                        if (requestedTargets && !requestedTargets.has(model.dependentQuantityId))
                            continue;
                        const anchor = createRelationAnchor(relation, modelScope, quantities);
                        if (!anchor) {
                            diagnostics.push({
                                code: "RELATION_ANCHOR_INCOMPLETE",
                                message: "A discovered relation references quantities absent from the knowledge model.",
                                candidateId: relation.id
                            });
                            continue;
                        }
                        const trace = createTrace(knowledge, relation, request);
                        const labels = createQuantityLabels(relation.quantityIds, quantities);
                        const difficulty = difficulties[generatedIndex % difficulties.length] ?? "intermediate";
                        if (requestedKinds.includes("conceptual-mcq")) {
                            for (const factor of model.factors) {
                                const question = createProportionalityConceptualAssessment(model, {
                                    difficulty,
                                    knowledge: anchor,
                                    generation: trace,
                                    oracleId: `${relation.id}:validated-relation:v1`,
                                    relationValidated: true,
                                    independentQuantityId: factor.quantityId,
                                    quantityLabels: labels,
                                    assumptions: relation.assumptions.map(assumption => assumption.statement),
                                    constraints: relation.constraints
                                });
                                addQuestion(question, `${relation.id}:${factor.quantityId}:conceptual`);
                                if (hasEnoughCandidates())
                                    break relationLoop;
                            }
                        }
                        if (requestedKinds.includes("scenario-mcq")) {
                            for (const factor of model.factors) {
                                const scenarioChangeFactor = 2;
                                const changes = Object.freeze([Object.freeze({
                                        quantityId: factor.quantityId,
                                        factor: scenarioChangeFactor
                                    })]);
                                const scenarioModel = Object.freeze({ ...model, changes });
                                const oracleExpectedOutputFactor = evaluateMonomialOracle(scenarioModel, changes);
                                if (oracleExpectedOutputFactor === null) {
                                    diagnostics.push({
                                        code: "SCENARIO_ORACLE_FAILED",
                                        message: "The independent monomial oracle could not validate the scenario change.",
                                        candidateId: relation.id
                                    });
                                    continue;
                                }
                                const question = createProportionalityScenarioAssessment(model, {
                                    difficulty,
                                    knowledge: anchor,
                                    generation: trace,
                                    oracleId: `${relation.id}:scenario-monomial-oracle:v1`,
                                    relationValidated: true,
                                    independentQuantityId: factor.quantityId,
                                    quantityLabels: labels,
                                    assumptions: relation.assumptions.map(assumption => assumption.statement),
                                    constraints: relation.constraints,
                                    scenarioTitle: modelScope.title,
                                    scenarioChangeFactor,
                                    oracleExpectedOutputFactor,
                                    assumptionIds: relation.assumptions.map(assumption => assumption.id)
                                });
                                addQuestion(question, `${relation.id}:${factor.quantityId}:scenario`);
                                if (hasEnoughCandidates())
                                    break relationLoop;
                            }
                        }
                        if (!requestedKinds.includes("numerical-mcq") && !requestedKinds.includes("proportionality")) {
                            continue;
                        }
                        const changes = createDeterministicChanges(model, knowledge, quantities, request.seed);
                        if (changes.length === 0) {
                            diagnostics.push({
                                code: "NO_SAFE_CHANGE_PREMISE",
                                message: "No independent quantity has a ratio-change domain that can be safely varied.",
                                candidateId: relation.id
                            });
                            continue;
                        }
                        const changedModel = Object.freeze({
                            ...model,
                            changes
                        });
                        const oracleExpectedOutputFactor = evaluateMonomialOracle(changedModel, changes);
                        if (oracleExpectedOutputFactor === null) {
                            diagnostics.push({
                                code: "MONOMIAL_ORACLE_FAILED",
                                message: "The independent ratio oracle could not evaluate the selected changes.",
                                candidateId: relation.id
                            });
                            continue;
                        }
                        const premiseContext = {
                            difficulty,
                            knowledge: anchor,
                            generation: trace,
                            oracleId: `${relation.id}:monomial-ratio-oracle:v1`,
                            oracleExpectedOutputFactor,
                            quantityLabels: labels,
                            assumptions: ["Changed independent quantities are positive and nonzero.", ...relation.assumptions.map(assumption => assumption.statement)],
                            constraints: relation.constraints
                        };
                        const draft = buildProportionalityAssessmentDraft(changedModel, premiseContext);
                        if (requestedKinds.includes("numerical-mcq")) {
                            const mcqDraft = draft ? Object.freeze({ ...draft, id: `${draft.id}:numerical-mcq` }) : null;
                            const generated = mcqDraft ? createProportionalityAssessment(mcqDraft, "single-choice") : null;
                            const question = generated
                                ? Object.freeze({ ...generated, kind: "numerical-mcq" })
                                : null;
                            addQuestion(question, `${relation.id}:numerical-mcq`);
                            if (hasEnoughCandidates())
                                break relationLoop;
                        }
                        if (requestedKinds.includes("proportionality")) {
                            const generated = draft ? createProportionalityAssessment(draft, "numeric") : null;
                            addQuestion(generated, `${relation.id}:proportionality`);
                            if (hasEnoughCandidates())
                                break relationLoop;
                        }
                    }
                }
            }
            if ((requestedKinds.includes("word-problem") || requestedKinds.includes("multi-step-mcq") || requestedKinds.includes("structured-multi-step")) && options.problemProvider) {
                const scopes = [...knowledge.models]
                    .filter(model => !requestedModels || requestedModels.has(model.id))
                    .sort((left, right) => left.id.localeCompare(right.id));
                for (const model of scopes) {
                    if (candidateEvaluations >= request.maxCandidateEvaluations) {
                        diagnostics.push({
                            code: "CANDIDATE_EVALUATION_LIMIT",
                            message: `Stopped after ${request.maxCandidateEvaluations} candidate evaluations.`,
                            candidateId: model.id
                        });
                        break;
                    }
                    candidateEvaluations += 1;
                    let candidate = null;
                    try {
                        candidate = options.problemProvider.generate(knowledge, model, request);
                    }
                    catch (error) {
                        const reason = error instanceof Error ? error.message : String(error);
                        diagnostics.push({
                            code: "PROBLEM_PROVIDER_FAILED",
                            message: "The generated-problem provider failed for this model: " + reason,
                            candidateId: model.id
                        });
                        continue;
                    }
                    if (!candidate)
                        continue;
                    const problemAnchor = createGeneratedProblemAnchor(candidate.problem, candidate, knowledge, quantities, request);
                    if (!problemAnchor) {
                        diagnostics.push({
                            code: "GENERATED_PROBLEM_ANCHOR_INCOMPLETE",
                            message: "Generated problem lacks source models, relation steps, or source provenance.",
                            candidateId: model.id
                        });
                        continue;
                    }
                    const adaptation = createGeneratedProblemAssessment(candidate.problem, {
                        difficulty: difficulties[generatedIndex % difficulties.length] ?? "intermediate",
                        knowledge: problemAnchor.knowledge,
                        generation: problemAnchor.generation,
                        oracleId: candidate.oracleId,
                        oracleExpectedValue: candidate.oracleExpectedValue,
                        oracleStepValues: candidate.oracleStepValues,
                        assumptions: problemAnchor.assumptions,
                        constraints: problemAnchor.constraints,
                        ...(candidate.absoluteTolerance !== undefined ? { absoluteTolerance: candidate.absoluteTolerance } : {}),
                        ...(candidate.relativeTolerance !== undefined ? { relativeTolerance: candidate.relativeTolerance } : {})
                    });
                    if (adaptation.status === "rejected") {
                        diagnostics.push({
                            code: "WORD_PROBLEM_ASSESSMENT_REJECTED",
                            message: "The generated problem could not satisfy the shared independently validated question contract: " + adaptation.reason,
                            candidateId: model.id
                        });
                        continue;
                    }
                    const wordProblemQuestion = adaptation.question;
                    if (requestedKinds.includes("word-problem") &&
                        addQuestion(wordProblemQuestion, model.id + ":word-problem")) {
                        artifacts.push(Object.freeze({
                            questionId: wordProblemQuestion.id,
                            question: wordProblemQuestion,
                            topic: candidate.topic,
                            problem: Object.freeze({ ...candidate.problem, assessmentQuestion: wordProblemQuestion }),
                            generationMode: candidate.generationMode
                        }));
                    }
                    if (requestedKinds.includes("structured-multi-step")) {
                        const structuredQuestion = createStructuredMultiStepAssessment(wordProblemQuestion, candidate.problem, candidate.oracleStepValues);
                        if (!structuredQuestion) {
                            diagnostics.push({
                                code: "STRUCTURED_MULTI_STEP_UNAVAILABLE",
                                message: "Structured multi-step assessment requires at least two independently replayed solution quantities with declared units, including the final target.",
                                candidateId: model.id
                            });
                        }
                        else if (addQuestion(structuredQuestion, model.id + ":structured-multi-step")) {
                            artifacts.push(Object.freeze({
                                questionId: structuredQuestion.id,
                                question: structuredQuestion,
                                topic: candidate.topic,
                                problem: Object.freeze({ ...candidate.problem, assessmentQuestion: structuredQuestion }),
                                generationMode: candidate.generationMode
                            }));
                        }
                    }
                    if (requestedKinds.includes("multi-step-mcq")) {
                        const multiStepQuestion = createMultiStepNumericalMcq(wordProblemQuestion, candidate.problem);
                        if (multiStepQuestion && addQuestion(multiStepQuestion, model.id + ":multi-step-mcq")) {
                            artifacts.push(Object.freeze({
                                questionId: multiStepQuestion.id,
                                question: multiStepQuestion,
                                topic: candidate.topic,
                                problem: Object.freeze({ ...candidate.problem, assessmentQuestion: multiStepQuestion }),
                                generationMode: candidate.generationMode
                            }));
                        }
                    }
                    if (hasEnoughCandidates())
                        break;
                }
            }
            const sortedQuestions = questions.sort((left, right) => left.id.localeCompare(right.id));
            const selectedQuestions = [];
            const selectedIds = new Set();
            for (const kind of requestedKinds) {
                const candidate = sortedQuestions.find(question => question.kind === kind && !selectedIds.has(question.id));
                if (candidate && selectedQuestions.length < request.count) {
                    selectedQuestions.push(candidate);
                    selectedIds.add(candidate.id);
                }
            }
            for (const candidate of sortedQuestions) {
                if (selectedQuestions.length >= request.count)
                    break;
                if (selectedIds.has(candidate.id))
                    continue;
                selectedQuestions.push(candidate);
                selectedIds.add(candidate.id);
            }
            if (sortedQuestions.length === 0 && requestedKinds.every(kind => !SUPPORTED_KINDS.has(kind))) {
                diagnostics.push({
                    code: "NO_SUPPORTED_QUESTION_KIND",
                    message: "The request contains no question kind supported by the registered strategies."
                });
            }
            const selectedArtifacts = artifacts.filter(artifact => selectedIds.has(artifact.questionId));
            return makeResult(knowledge, selectedQuestions, selectedArtifacts, diagnostics, request.count);
        }
    });
}
