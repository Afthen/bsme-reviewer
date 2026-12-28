import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/dimensions.js";
import {
  createEngineeringKnowledgeTheory,
  discoverEngineeringKnowledgeStructures
} from "../src/core/engineering_theory.js";
import { buildEngineeringKnowledgeGraph } from "../src/core/knowledge_graph.js";

function quantity(name, symbol, dimension, unit, semanticRole, engineeringConceptId) {
  return { name, symbol, dimension, unit, semanticRole, ...(engineeringConceptId ? { engineeringConceptId } : {}), provenance: { citation: "Synthetic graph fixture" } };
}

function topic(id, subject, variables, equations) {
  return { id, title: id, subject, varsDb: variables, equations };
}

test("knowledge graph exposes deterministic quantity, relation, model, topic, and subject resolutions", () => {
  const theory = createEngineeringKnowledgeTheory([
    topic("force-model", "Engineering Mechanics", {
      F: quantity("Force", "F", DIMENSIONS.FORCE, "N", "force"),
      m: quantity("Mass", "m", DIMENSIONS.MASS, "kg", "mass", "mechanics.mass"),
      a: quantity("Acceleration", "a", DIMENSIONS.ACCELERATION, "m/s^2", "acceleration")
    }, [{ id: "newton-second-law", name: "Newton's second law", baseFormula: "F = m * a", solverCapable: true }]),
    topic("weight-model", "Engineering Mechanics", {
      W: quantity("Weight", "W", DIMENSIONS.FORCE, "N", "force"),
      m: quantity("Mass", "m", DIMENSIONS.MASS, "kg", "mass", "mechanics.mass"),
      g: quantity("Gravitational acceleration", "g", DIMENSIONS.ACCELERATION, "m/s^2", "acceleration")
    }, [{ id: "weight-relation", name: "Weight", baseFormula: "W = m * g", solverCapable: true }])
  ]);
  const discovery = discoverEngineeringKnowledgeStructures(theory);
  const graph = buildEngineeringKnowledgeGraph(theory, discovery);
  const repeated = buildEngineeringKnowledgeGraph(theory, discovery);

  assert.deepEqual(graph, repeated);
  assert.equal(graph.diagnostics.modelCount, 2);
  assert.equal(graph.diagnostics.conceptCount, 1);
  assert.equal(graph.diagnostics.derivationCount, 2);
  assert.ok(graph.diagnostics.candidateCorrespondenceCount > 0);
  assert.equal(graph.views.quantity.resolution, "quantity");
  assert.equal(graph.views.relation.resolution, "relation");
  assert.equal(graph.views.concept.resolution, "concept");
  assert.equal(graph.views.model.resolution, "model");
  assert.equal(graph.views.topic.resolution, "topic");
  assert.equal(graph.views.subject.resolution, "subject");
  assert.equal(graph.views.concept.nodes.filter(node => node.type === "concept").length, 1);
  assert.equal(graph.views.concept.nodes.find(node => node.type === "concept").label, "Mass (mechanics.mass)");
  assert.equal(graph.views.concept.edges.length, 2);
  assert.ok(graph.views.concept.edges.every(edge => edge.type === "represents-concept" && edge.provenance.evidenceKind === "authored"));
  assert.equal(graph.views.concept.cyclicNodeIds.length, 0);
  assert.equal(graph.views.concept.topologicalOrder.length, graph.views.concept.nodes.length);
  assert.equal(graph.views.topic.nodes.filter(node => node.type === "topic").length, 2);
  assert.equal(graph.views.topic.edges.length, 2);
  assert.ok(graph.views.topic.edges.every(edge => edge.type === "belongs-to-topic" && edge.provenance.modelId === edge.source.slice("model:".length) && edge.provenance.sourceEntityId.length > 0 && edge.provenance.sourceField.length > 0));
  assert.equal(graph.views.topic.cyclicNodeIds.length, 0);
  assert.equal(graph.views.topic.topologicalOrder.length, graph.views.topic.nodes.length);

  const forceId = theory.quantities.find(item => item.modelId === theory.models[0].id && item.localKey === "F").id;
  const massIds = theory.quantities.filter(item => item.localKey === "m").map(item => "quantity:" + item.id);
  const forceNode = graph.views.quantity.nodes.find(node => node.id === "quantity:" + forceId);
  assert.ok(forceNode);
  assert.equal(forceNode.quantity?.localKey, "F");
  assert.equal(forceNode.quantity?.symbol, "F");
  assert.equal(forceNode.quantity?.unit, "N");
  assert.equal(forceNode.quantity?.semanticRole, "force");
  assert.equal(forceNode.quantity?.unitSemantics.status, "known");
  assert.equal(forceNode.quantity?.unitSemantics.unitQuantityKind, "linear");
  assert.equal(forceNode.quantity?.unitSemantics.engineeringQuantityKindSource, "not-declared");
  assert.equal(forceNode.provenance?.citation, "Synthetic graph fixture");
  const massNode = graph.views.quantity.nodes.find(node => node.id === massIds[0]);
  assert.equal(massNode?.quantity?.engineeringConceptId, "mechanics.mass");
  const forceEdges = graph.views.quantity.edges.filter(edge => edge.target === "quantity:" + forceId);
  assert.deepEqual(forceEdges.map(edge => edge.source).sort(), [massIds[0], "quantity:" + theory.quantities.find(item => item.localKey === "a").id].sort());
  assert.ok(graph.views.relation.edges.some(edge => edge.type === "requires"));
  assert.ok(graph.views.model.edges.some(edge => edge.type === "contains"));
  assert.ok(graph.views.subject.nodes.some(node => node.label === "Engineering Mechanics"));
  assert.equal(graph.views.quantity.edges.some(edge => edge.type === "corresponds-to"), false);
  assert.equal(graph.views.quantity.cyclicNodeIds.length, 0);
  assert.equal(graph.views.quantity.topologicalOrder.length, graph.views.quantity.nodes.length);
});

test("quantity graph nodes preserve engineering quantity kind, boundary identity, physical domain, and provenance", () => {
  const theory = createEngineeringKnowledgeTheory([
    topic("shaft-boundary-model", "Machine Design", {
      T: {
        name: "Shaft output torque",
        symbol: "T",
        unit: "N*m",
        dimension: "Torque",
        engineeringQuantityKind: "torque",
        engineeringConceptId: "mechanics.torque",
        semanticRole: "shaft-output",
        boundaryId: "drive-coupling",
        domain: { min: 0, minInclusive: true },
        provenance: { citation: "Machine design reference fixture" }
      }
    }, [])
  ]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  const quantity = graph.views.quantity.nodes.find(node => node.type === "quantity");
  assert.ok(quantity);
  assert.equal(quantity.quantity?.localKey, "T");
  assert.equal(quantity.quantity?.unit, "N*m");
  assert.equal(quantity.quantity?.unitSemantics.status, "known");
  assert.equal(quantity.quantity?.unitSemantics.engineeringQuantityKind, "torque");
  assert.equal(quantity.quantity?.unitSemantics.engineeringQuantityKindSource, "declared");
  assert.equal(quantity.quantity?.engineeringConceptId, "mechanics.torque");
  assert.equal(quantity.quantity?.semanticRole, "shaft-output");
  assert.equal(quantity.quantity?.boundaryId, "drive-coupling");
  assert.deepEqual(quantity.quantity?.domain, { min: 0, minInclusive: true });
  assert.equal(quantity.provenance?.citation, "Machine design reference fixture");
  assert.equal(quantity.provenance?.sourceField, "varsDb.T");
});

test("wide independent quantity layers retain deterministic lexical order", () => {
  const variables = Object.fromEntries(Array.from({ length: 2048 }, (_, index) => {
    const key = "q" + String(index).padStart(4, "0");
    return [key, quantity("Quantity " + index, key, DIMENSIONS.DIMENSIONLESS, "dimless", "scalar")];
  }));
  const theory = createEngineeringKnowledgeTheory([
    topic("wide-independent-model", "Synthetic", variables, [])
  ]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  const order = graph.views.quantity.topologicalOrder;

  assert.equal(order.length, 2048);
  assert.deepEqual(order, [...order].sort((left, right) => left < right ? -1 : left > right ? 1 : 0));
});

test("newly ready nodes re-enter lexical priority ahead of later independent nodes", () => {
  const theory = createEngineeringKnowledgeTheory([
    topic("priority-queue-model", "Synthetic", {
      a: quantity("Source quantity", "a", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar"),
      b: quantity("Derived quantity", "b", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar"),
      z: quantity("Independent quantity", "z", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar")
    }, [{ id: "b-from-a", name: "b from a", baseFormula: "b = a", solverCapable: true }])
  ]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  const nodeId = (key) => "quantity:" + theory.quantities.find(item => item.localKey === key).id;
  const order = graph.views.quantity.topologicalOrder;

  assert.ok(order.indexOf(nodeId("a")) < order.indexOf(nodeId("b")));
  assert.ok(order.indexOf(nodeId("b")) < order.indexOf(nodeId("z")));
});

test("mutually dependent authored solver relations are surfaced as cycles, not silently removed", () => {
  const theory = createEngineeringKnowledgeTheory([
    topic("cyclic-model", "Synthetic", {
      x: quantity("x", "x", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar"),
      y: quantity("y", "y", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar")
    }, [
      { id: "x-from-y", name: "x from y", baseFormula: "x = y", solverCapable: true },
      { id: "y-from-x", name: "y from x", baseFormula: "y = x", solverCapable: true }
    ])
  ]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  assert.equal(graph.diagnostics.derivationCount, 2);
  assert.equal(graph.views.quantity.cyclicNodeIds.length, 2);
  assert.deepEqual(graph.views.quantity.topologicalOrder, []);
});

test("non-solver relations do not become derivation edges", () => {
  const theory = createEngineeringKnowledgeTheory([
    topic("descriptive-model", "Synthetic", {
      x: quantity("x", "x", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar"),
      y: quantity("y", "y", DIMENSIONS.DIMENSIONLESS, "dimless", "scalar")
    }, [{ id: "descriptive", name: "descriptive relation", baseFormula: "x = y", solverCapable: false }])
  ]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  assert.equal(graph.diagnostics.derivationCount, 0);
  assert.equal(graph.views.quantity.edges.length, 0);
});


test("model graph nodes preserve assumptions, classification, validation status, and source evidence", () => {
  const modelTopic = {
    ...topic("source-backed-model", "Powerplant Design", {
      power: quantity("Power", "P", DIMENSIONS.POWER, "W", "power")
    }, [{ id: "power-identity", name: "Power identity", baseFormula: "power = power", solverCapable: true }]),
    modelClassification: "synthetic-teaching-model",
    empiricalValidation: false,
    modelAssumptions: ["The scenario uses a steady operating point."],
    sources: ["Author, A. (2026). Engineering Model Reference."]
  };
  const theory = createEngineeringKnowledgeTheory([modelTopic]);
  const graph = buildEngineeringKnowledgeGraph(theory);
  const modelNode = graph.views.model.nodes.find(node => node.type === "model");

  assert.ok(modelNode);
  assert.equal(modelNode.modelClassification, "synthetic-teaching-model");
  assert.equal(modelNode.empiricalValidation, false);
  assert.equal(modelNode.assumptions?.[0]?.statement, "The scenario uses a steady operating point.");
  assert.equal(modelNode.sourceEvidence?.[0]?.citation, "Author, A. (2026). Engineering Model Reference.");
  assert.equal(modelNode.sourceEvidence?.[0]?.evidenceKind, "authored");
  assert.equal(modelNode.provenance?.evidenceKind, "unknown");
});
