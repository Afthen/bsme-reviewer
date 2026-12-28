function compareText(left, right) {
    return left < right ? -1 : left > right ? 1 : 0;
}
function collectQuantityIds(expression, result) {
    if (!expression)
        return;
    if (expression.kind === "quantity") {
        result.add(expression.quantityId);
        return;
    }
    if (expression.kind === "group") {
        collectQuantityIds(expression.expression, result);
        return;
    }
    if (expression.kind === "call") {
        collectQuantityIds(expression.argument, result);
        return;
    }
    if (expression.kind === "binary") {
        collectQuantityIds(expression.left, result);
        collectQuantityIds(expression.right, result);
    }
}
function findDerivations(theory) {
    const knownQuantities = new Set(theory.quantities.map(quantity => quantity.id));
    const derivations = [];
    for (const relation of theory.relations) {
        if (!relation.solverCapable || relation.expression.status !== "parsed")
            continue;
        for (const equality of relation.expression.equalities) {
            if (equality.left.kind !== "quantity" || !knownQuantities.has(equality.left.quantityId))
                continue;
            const inputs = new Set();
            collectQuantityIds(equality.right, inputs);
            const inputQuantityIds = [...inputs].filter(id => knownQuantities.has(id)).sort(compareText);
            if (inputQuantityIds.length === 0)
                continue;
            derivations.push(Object.freeze({
                id: "derivation:" + relation.id + ":" + equality.segmentIndex,
                relation,
                inputQuantityIds: Object.freeze(inputQuantityIds),
                outputQuantityId: equality.left.quantityId,
                segmentIndex: equality.segmentIndex
            }));
        }
    }
    return Object.freeze(derivations.sort((left, right) => compareText(left.id, right.id)));
}
function stronglyConnectedNodes(nodeIds, edges) {
    const adjacency = new Map();
    for (const id of nodeIds)
        adjacency.set(id, []);
    for (const edge of edges) {
        const targets = adjacency.get(edge.source);
        if (targets && adjacency.has(edge.target))
            targets.push(edge.target);
    }
    for (const targets of adjacency.values())
        targets.sort(compareText);
    let nextIndex = 0;
    const indexById = new Map();
    const lowLinkById = new Map();
    const stack = [];
    const onStack = new Set();
    const cyclic = new Set();
    const visit = (id) => {
        const index = nextIndex++;
        indexById.set(id, index);
        lowLinkById.set(id, index);
        stack.push(id);
        onStack.add(id);
        for (const target of adjacency.get(id) ?? []) {
            if (!indexById.has(target)) {
                visit(target);
                lowLinkById.set(id, Math.min(lowLinkById.get(id) ?? index, lowLinkById.get(target) ?? index));
            }
            else if (onStack.has(target)) {
                lowLinkById.set(id, Math.min(lowLinkById.get(id) ?? index, indexById.get(target) ?? index));
            }
        }
        if (lowLinkById.get(id) !== indexById.get(id))
            return;
        const component = [];
        let member;
        do {
            member = stack.pop();
            if (member === undefined)
                break;
            onStack.delete(member);
            component.push(member);
        } while (member !== id);
        if (component.length > 1) {
            for (const value of component)
                cyclic.add(value);
        }
        else if ((adjacency.get(id) ?? []).includes(id)) {
            cyclic.add(id);
        }
    };
    for (const id of [...nodeIds].sort(compareText)) {
        if (!indexById.has(id))
            visit(id);
    }
    return Object.freeze([...cyclic].sort(compareText));
}
function pushReadyMinHeap(heap, value) {
    let index = heap.length;
    heap.push(value);
    while (index > 0) {
        const parent = (index - 1) >> 1;
        const parentValue = heap[parent];
        if (parentValue === undefined || compareText(parentValue, value) <= 0)
            break;
        heap[index] = parentValue;
        index = parent;
    }
    heap[index] = value;
}
function popReadyMinHeap(heap) {
    const first = heap[0];
    const last = heap.pop();
    if (first === undefined || last === undefined || heap.length === 0)
        return first;
    let index = 0;
    while (true) {
        const left = index * 2 + 1;
        if (left >= heap.length)
            break;
        const right = left + 1;
        const leftValue = heap[left];
        const rightValue = heap[right];
        if (leftValue === undefined)
            break;
        const child = rightValue !== undefined && compareText(rightValue, leftValue) < 0 ? right : left;
        const childValue = heap[child];
        if (childValue === undefined || compareText(last, childValue) <= 0)
            break;
        heap[index] = childValue;
        index = child;
    }
    heap[index] = last;
    return first;
}
function topologicalOrder(nodeIds, edges, cyclicNodeIds) {
    if (cyclicNodeIds.length > 0)
        return Object.freeze([]);
    const indegree = new Map(nodeIds.map(id => [id, 0]));
    const adjacency = new Map(nodeIds.map(id => [id, []]));
    for (const edge of edges) {
        const targets = adjacency.get(edge.source);
        if (!targets || !indegree.has(edge.target))
            continue;
        targets.push(edge.target);
        indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
    }
    const ready = [];
    for (const [id, degree] of indegree) {
        if (degree === 0)
            pushReadyMinHeap(ready, id);
    }
    const ordered = [];
    while (ready.length > 0) {
        const current = popReadyMinHeap(ready);
        if (current === undefined)
            break;
        ordered.push(current);
        for (const target of adjacency.get(current) ?? []) {
            const degree = (indegree.get(target) ?? 0) - 1;
            indegree.set(target, degree);
            if (degree === 0)
                pushReadyMinHeap(ready, target);
        }
    }
    return Object.freeze(ordered.length === nodeIds.length ? ordered : []);
}
function makeView(resolution, nodes, edges, orderedNodeIds, cycleEdges) {
    const nodeIds = nodes.map(node => node.id);
    const cyclicNodeIds = stronglyConnectedNodes(orderedNodeIds, cycleEdges);
    return Object.freeze({
        resolution,
        nodes: Object.freeze([...nodes].sort((left, right) => compareText(left.id, right.id))),
        edges: Object.freeze([...edges].sort((left, right) => compareText(left.id, right.id))),
        topologicalOrder: topologicalOrder(orderedNodeIds, cycleEdges, cyclicNodeIds),
        cyclicNodeIds
    });
}
export function buildEngineeringKnowledgeGraph(theory, discovery) {
    const derivations = findDerivations(theory);
    const quantityNodes = theory.quantities.map(quantity => Object.freeze({
        id: "quantity:" + quantity.id,
        type: "quantity",
        label: quantity.name,
        modelId: quantity.modelId,
        quantity: Object.freeze({
            localKey: quantity.localKey,
            symbol: quantity.symbol,
            aliases: quantity.aliases,
            dimensionLabel: quantity.dimensionLabel,
            unit: quantity.unit,
            unitSemantics: quantity.unitSemantics,
            ...(quantity.engineeringConceptId ? { engineeringConceptId: quantity.engineeringConceptId } : {}),
            ...(quantity.semanticRole ? { semanticRole: quantity.semanticRole } : {}),
            ...(quantity.boundaryId ? { boundaryId: quantity.boundaryId } : {}),
            ...(quantity.domain ? { domain: quantity.domain } : {})
        }),
        provenance: quantity.provenance
    }));
    const conceptLabels = new Map();
    for (const quantity of theory.quantities) {
        const conceptId = quantity.engineeringConceptId?.trim();
        if (!conceptId)
            continue;
        const existingLabel = conceptLabels.get(conceptId);
        if (!existingLabel || compareText(quantity.name, existingLabel) < 0) {
            conceptLabels.set(conceptId, quantity.name);
        }
    }
    const conceptNodes = [...conceptLabels.entries()].map(([conceptId, label]) => Object.freeze({
        id: "concept:" + conceptId,
        type: "concept",
        label: label + " (" + conceptId + ")"
    }));
    const conceptEdges = theory.quantities.flatMap(quantity => {
        const conceptId = quantity.engineeringConceptId?.trim();
        if (!conceptId)
            return [];
        return [Object.freeze({
                id: "represents-concept:" + quantity.id + ":" + conceptId,
                source: "quantity:" + quantity.id,
                target: "concept:" + conceptId,
                type: "represents-concept",
                provenance: quantity.provenance
            })];
    });
    const relationNodes = theory.relations.map(relation => Object.freeze({
        id: "relation:" + relation.id,
        type: "relation",
        label: relation.name,
        modelId: relation.modelId,
        relationId: relation.id
    }));
    const modelNodes = theory.models.map(model => Object.freeze({
        id: "model:" + model.id,
        type: "model",
        label: model.title,
        modelId: model.id,
        ...(model.subject ? { subject: model.subject } : {}),
        assumptions: model.assumptions,
        modelClassification: model.modelClassification,
        empiricalValidation: model.empiricalValidation,
        sourceEvidence: model.sourceEvidence,
        provenance: model.provenance
    }));
    const topicById = new Map();
    for (const model of theory.models) {
        const existing = topicById.get(model.topicId);
        if (!existing || compareText(model.title, existing.title) < 0)
            topicById.set(model.topicId, model);
    }
    const topicNodes = [...topicById.entries()].map(([topicId, model]) => Object.freeze({
        id: "topic:" + topicId, type: "topic", label: model.title
    }));
    const topicEdges = theory.models.map(model => Object.freeze({
        id: "belongs-to-topic:" + model.id + ":" + model.topicId,
        source: "model:" + model.id, target: "topic:" + model.topicId,
        type: "belongs-to-topic", provenance: model.provenance
    }));
    const subjectLabels = [...new Set(theory.models.map(model => model.subject ?? model.category ?? "Unclassified"))].sort(compareText);
    const subjectNodes = subjectLabels.map(subject => Object.freeze({
        id: "subject:" + subject,
        type: "subject",
        label: subject,
        subject
    }));
    const derivationNodes = derivations.map(derivation => Object.freeze({
        id: derivation.id,
        type: "derivation",
        label: derivation.relation.name,
        modelId: derivation.relation.modelId,
        relationId: derivation.relation.id
    }));
    const containsEdges = [];
    const modelById = new Map(theory.models.map(model => [model.id, model]));
    for (const quantity of theory.quantities) {
        const model = modelById.get(quantity.modelId);
        if (!model)
            continue;
        containsEdges.push(Object.freeze({
            id: "contains:quantity:" + quantity.id,
            source: "model:" + model.id,
            target: "quantity:" + quantity.id,
            type: "contains",
            provenance: model.provenance
        }));
    }
    for (const relation of theory.relations) {
        containsEdges.push(Object.freeze({
            id: "contains:relation:" + relation.id,
            source: "model:" + relation.modelId,
            target: "relation:" + relation.id,
            type: "contains",
            relationId: relation.id,
            provenance: relation.provenance
        }));
    }
    const classificationEdges = theory.models.map(model => {
        const label = model.subject ?? model.category ?? "Unclassified";
        return Object.freeze({
            id: "classified-as:" + model.id + ":" + label,
            source: "model:" + model.id,
            target: "subject:" + label,
            type: "classified-as",
            provenance: model.provenance
        });
    });
    const relationEdges = [];
    const quantityEdges = [];
    for (const derivation of derivations) {
        relationEdges.push(Object.freeze({
            id: "defines:" + derivation.id,
            source: "relation:" + derivation.relation.id,
            target: derivation.id,
            type: "defines",
            relationId: derivation.relation.id,
            provenance: derivation.relation.provenance
        }));
        relationEdges.push(Object.freeze({
            id: "produces:" + derivation.id,
            source: derivation.id,
            target: "quantity:" + derivation.outputQuantityId,
            type: "produces",
            relationId: derivation.relation.id,
            provenance: derivation.relation.provenance
        }));
        for (const inputId of derivation.inputQuantityIds) {
            relationEdges.push(Object.freeze({
                id: "requires:" + derivation.id + ":" + inputId,
                source: "quantity:" + inputId,
                target: derivation.id,
                type: "requires",
                relationId: derivation.relation.id,
                provenance: derivation.relation.provenance
            }));
            quantityEdges.push(Object.freeze({
                id: "derives-to:" + derivation.id + ":" + inputId,
                source: "quantity:" + inputId,
                target: "quantity:" + derivation.outputQuantityId,
                type: "derives-to",
                relationId: derivation.relation.id,
                provenance: derivation.relation.provenance
            }));
        }
    }
    const compositionEdges = [];
    for (const composition of theory.compositions) {
        for (const sourceModelId of composition.sourceModelIds) {
            compositionEdges.push(Object.freeze({
                id: "composes-into:" + sourceModelId + ":" + composition.modelId,
                source: "model:" + sourceModelId,
                target: "model:" + composition.modelId,
                type: "composes-into",
                provenance: composition.provenance
            }));
        }
    }
    const quantityView = makeView("quantity", quantityNodes, quantityEdges, quantityNodes.map(node => node.id), quantityEdges);
    const conceptView = makeView("concept", [...quantityNodes, ...conceptNodes], conceptEdges, [...quantityNodes, ...conceptNodes].map(node => node.id), []);
    const relationView = makeView("relation", [...quantityNodes, ...relationNodes, ...derivationNodes], relationEdges, [...quantityNodes, ...relationNodes, ...derivationNodes].map(node => node.id), relationEdges);
    const modelView = makeView("model", [...modelNodes, ...relationNodes, ...quantityNodes], [...containsEdges, ...compositionEdges], modelNodes.map(node => node.id), compositionEdges);
    const topicView = makeView("topic", [...topicNodes, ...modelNodes], topicEdges, [...topicNodes, ...modelNodes].map(node => node.id), []);
    const subjectView = makeView("subject", [...subjectNodes, ...modelNodes], classificationEdges, [...subjectNodes, ...modelNodes].map(node => node.id), []);
    return Object.freeze({
        version: 1,
        views: Object.freeze({
            quantity: quantityView,
            relation: relationView,
            concept: conceptView,
            model: modelView,
            topic: topicView,
            subject: subjectView
        }),
        candidateCorrespondences: discovery?.quantityCorrespondences ?? Object.freeze([]),
        diagnostics: Object.freeze({
            modelCount: theory.models.length,
            conceptCount: conceptNodes.length,
            quantityCount: theory.quantities.length,
            relationCount: theory.relations.length,
            derivationCount: derivations.length,
            unsupportedRelationCount: theory.relations.filter(relation => relation.expression.status === "unsupported").length,
            nonSolverRelationCount: theory.relations.filter(relation => !relation.solverCapable).length,
            candidateCorrespondenceCount: discovery?.quantityCorrespondences.length ?? 0,
            cyclicQuantityCount: quantityView.cyclicNodeIds.length
        })
    });
}
