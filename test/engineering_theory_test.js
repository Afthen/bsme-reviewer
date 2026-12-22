import test from "node:test";
import assert from "node:assert/strict";
import {
  createEngineeringKnowledgeTheory,
  discoverEngineeringKnowledgeStructures
} from "../src/core/engineering_theory.js";

function makeTopic(id, subject, varsDb, formula, nodes) {
  return {
    id,
    title: id,
    subject,
    varsDb,
    equations: [{
      id: id + "-law",
      name: id + " relation",
      baseFormula: formula,
      nodes,
      solverCapable: true,
      provenance: "declared source relation"
    }],
    createSystem: () => ({})
  };
}

const powerVars = () => ({
  power: { name: "Power", symbol: "P", unit: "W", dimension: "Power", aliases: ["rate of work"] }
});

test("knowledge theory namespaces occurrences and discovers N-topic structural patterns", () => {
  const topics = [
    makeTopic("shaft", "Machine Design", {
      ...powerVars(),
      torque: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" },
      angular_speed: { name: "Angular speed", symbol: "omega", unit: "rad/s", dimension: "Angular velocity" }
    }, "power = torque * angular_speed", ["power", "torque", "angular_speed"]),
    makeTopic("diesel", "Powerplant", {
      ...powerVars(),
      mass_flow: { name: "Mass flow", symbol: "m_dot", unit: "kg/s", dimension: "Mass flow" },
      specific_energy: { name: "Specific energy", symbol: "h", unit: "J/kg", dimension: "Specific energy" }
    }, "power = mass_flow * specific_energy", ["power", "mass_flow", "specific_energy"]),
    makeTopic("electrical", "Electrical", {
      ...powerVars(),
      voltage: { name: "Voltage", symbol: "V", unit: "V", dimension: "Voltage" },
      current: { name: "Current", symbol: "I", unit: "A", dimension: "Current" }
    }, "power = voltage * current", ["power", "voltage", "current"])
  ];

  const theory = createEngineeringKnowledgeTheory(topics);
  assert.equal(theory.models.length, 3);
  assert.equal(theory.relations.length, 3);
  assert.equal(new Set(theory.quantities.map(quantity => quantity.id)).size, theory.quantities.length);

  const result = discoverEngineeringKnowledgeStructures(theory);
  const productPattern = result.structuralPatterns.find(pattern => pattern.modelIds.length === 3);
  assert.ok(productPattern, "the same relation shape should emerge across three unrelated topic families");
  assert.equal(productPattern.status, "structural-analogy");
  assert.equal(productPattern.equivalenceProven, false);
  assert.equal(productPattern.relationIds.length, 3);

  const powerCandidates = result.quantityCorrespondences.filter(candidate =>
    theory.quantities.find(quantity => quantity.id === candidate.leftQuantityId)?.localKey === "power" &&
    theory.quantities.find(quantity => quantity.id === candidate.rightQuantityId)?.localKey === "power"
  );
  assert.equal(powerCandidates.length, 3);
  assert.ok(powerCandidates.every(candidate => candidate.canUnify === false));
  assert.ok(powerCandidates.every(candidate => candidate.status === "candidate"));
  assert.ok(powerCandidates.every(candidate => candidate.solverCapableOnBothSides));
  assert.ok(powerCandidates.every(candidate => candidate.leftSolverRelationIds.length > 0 && candidate.rightSolverRelationIds.length > 0));
});

test("dimension compatibility alone never creates a quantity correspondence", () => {
  const topics = [
    makeTopic("torque-model", "Machine Design", {
      torque: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" },
      force: { name: "Force", symbol: "F", unit: "N", dimension: "Force" },
      radius: { name: "Radius", symbol: "r", unit: "m", dimension: "Length" }
    }, "torque = force * radius", ["torque", "force", "radius"]),
    makeTopic("energy-model", "Powerplant", {
      energy: { name: "Energy", symbol: "E", unit: "J", dimension: "Energy" },
      force: { name: "Force", symbol: "F", unit: "N", dimension: "Force" },
      distance: { name: "Distance", symbol: "s", unit: "m", dimension: "Length" }
    }, "energy = force * distance", ["energy", "force", "distance"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const result = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(result.quantityCorrespondences.some(candidate => {
    const left = theory.quantities.find(quantity => quantity.id === candidate.leftQuantityId);
    const right = theory.quantities.find(quantity => quantity.id === candidate.rightQuantityId);
    return (left?.localKey === "torque" && right?.localKey === "energy") ||
      (left?.localKey === "energy" && right?.localKey === "torque");
  }), false);
});

test("unknown units and unreferenced quantities are excluded from correspondence discovery", () => {
  const topics = [
    makeTopic("a", "A", { flow: { name: "Flow", symbol: "q", unit: "unknown-unit", dimension: "Flow" } }, "flow = flow", ["flow"]),
    makeTopic("b", "B", { flow: { name: "Flow", symbol: "q", unit: "unknown-unit", dimension: "Flow" } }, "flow = flow", ["flow"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const result = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(result.quantityCorrespondences.length, 0);
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "unknown"));
  assert.equal(result.diagnostics.unknownUnitQuantityCount, 2);
});

test("ambiguous aliases fail closed while equality chains remain explicit", () => {
  const ambiguous = makeTopic("ambiguous", "Test", {
    left: { name: "Left", symbol: "L", unit: "W", dimension: "Power", aliases: ["shared"] },
    right: { name: "Right", symbol: "R", unit: "W", dimension: "Power", aliases: ["shared"] },
    output: { name: "Output", symbol: "O", unit: "W", dimension: "Power" }
  }, "shared = left + right", ["left", "right", "output"]);
  const chain = makeTopic("chain", "Test", {
    a: { name: "A", symbol: "a", unit: "W", dimension: "Power" },
    b: { name: "B", symbol: "b", unit: "W", dimension: "Power" },
    c: { name: "C", symbol: "c", unit: "W", dimension: "Power" }
  }, "a = b = c", ["a", "b", "c"]);

  const theory = createEngineeringKnowledgeTheory([ambiguous, chain]);
  const ambiguousRelation = theory.relations.find(relation => relation.modelId.includes("ambiguous"));
  const chainRelation = theory.relations.find(relation => relation.modelId.includes("chain"));
  assert.equal(ambiguousRelation?.expression.status, "unsupported");
  assert.match(ambiguousRelation?.expression.status === "unsupported" ? ambiguousRelation.expression.reason : "", /ambiguous-identifier/);
  assert.equal(discoverEngineeringKnowledgeStructures(theory).diagnostics.unsupportedRelationCount, 1);
  assert.equal(chainRelation?.expression.status, "parsed");
  assert.equal(chainRelation?.expression.status === "parsed" ? chainRelation.expression.equalities.length : 0, 2);
});

test("typed constraints are normalized and unknown constraint shapes are retained as opaque", () => {
  const topic = {
    ...makeTopic("constraints", "Test", powerVars(), "power = power", ["power"]),
    constraints: [
      { variable: "power", positive: true },
      { terms: [{ variable: "power", coefficient: 1 }], equals: 10 },
      { left: "power", operator: ">=", right: 0 },
      { unsupportedConstraint: true }
    ]
  };
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.deepEqual(theory.constraints.map(constraint => constraint.kind), [
    "variable-domain", "linear", "relational", "opaque"
  ]);
  assert.equal(discoverEngineeringKnowledgeStructures(theory).diagnostics.opaqueConstraintCount, 1);
});

test("discovery reports deterministic resource truncation rather than silently dropping candidates", () => {
  const topics = [
    makeTopic("a", "A", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]),
    makeTopic("b", "B", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]),
    makeTopic("c", "C", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const result = discoverEngineeringKnowledgeStructures(theory, { maxComparisons: 1 });
  assert.equal(result.diagnostics.truncated, true);
  assert.equal(result.diagnostics.maxComparisons, 1);
});


test("model and relation assumptions retain distinct scope and provenance", () => {
  const base = makeTopic("assumptions", "Test", powerVars(), "power = power", ["power"]);
  const topic = {
    ...base,
    assumptions: { id: "steady", kind: "operating-condition", statement: "steady-state operation" },
    equations: [{ ...base.equations[0], assumptions: { id: "ideal", kind: "idealization", statement: "losses are neglected" } }]
  };
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.models[0]?.assumptions[0]?.statement, "steady-state operation");
  assert.equal(theory.relations[0]?.assumptions[0]?.statement, "losses are neglected");
  assert.equal(theory.relations[0]?.assumptions[0]?.relationId, theory.relations[0]?.id);
});


test("convertible units permit concept candidates without merging occurrences", () => {
  const topics = [
    makeTopic("si", "Machine Design", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]),
    makeTopic("metric", "Powerplant", { power: { name: "Power", symbol: "P", unit: "kW", dimension: "Power" } }, "power = power", ["power"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const result = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.equal(result.quantityCorrespondences[0]?.canUnify, false);
  assert.equal(result.quantityCorrespondences[0]?.evidence.some(item => item.kind === "display-name"), true);
});


test("an exact candidate cap is not reported as truncation", () => {
  const topics = [
    makeTopic("a", "A", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]),
    makeTopic("b", "B", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"])
  ];
  const result = discoverEngineeringKnowledgeStructures(createEngineeringKnowledgeTheory(topics), { maxCandidates: 1 });
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.equal(result.diagnostics.truncated, false);
});

test("empty provenance objects remain unknown rather than becoming invented evidence", () => {
  const topic = makeTopic("provenance", "Test", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power", provenance: {} }
  }, "power = power", ["power"]);
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.quantities[0]?.provenance.evidenceKind, "unknown");
});

test("invalid variable database input fails at the ingestion boundary", () => {
  assert.throws(() => createEngineeringKnowledgeTheory([{ id: "bad", varsDb: null }]), /variable database object/);
});


test("relations without source IDs are retained with deterministic occurrence IDs", () => {
  const theory = createEngineeringKnowledgeTheory([{
    id: "unkeyed-relation",
    varsDb: { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } },
    equations: [{ name: "identity", baseFormula: "power = power", nodes: ["power"], solverCapable: true }]
  }]);
  assert.equal(theory.relations.length, 1);
  assert.equal(theory.relations[0]?.sourceRelationId, "0");
  assert.equal(theory.relations[0]?.expression.status, "parsed");
});

test("Unicode engineering aliases participate in correspondence discovery", () => {
  const topics = [
    makeTopic("greek-a", "A", { a: { name: "First coefficient", symbol: "x", unit: "W", dimension: "Power", aliases: ["β coefficient"] } }, "a = a", ["a"]),
    makeTopic("greek-b", "B", { b: { name: "Second coefficient", symbol: "y", unit: "W", dimension: "Power", aliases: ["β-coefficient"] } }, "b = b", ["b"])
  ];
  const result = discoverEngineeringKnowledgeStructures(createEngineeringKnowledgeTheory(topics));
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.ok(result.quantityCorrespondences[0]?.evidence.some(item => item.kind === "alias"));
});

test("correspondence candidates distinguish solver-capable from descriptive participation", () => {
  const descriptive = makeTopic("descriptive", "A", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]);
  descriptive.equations[0].solverCapable = false;
  const solvable = makeTopic("solvable", "B", { power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" } }, "power = power", ["power"]);
  const result = discoverEngineeringKnowledgeStructures(createEngineeringKnowledgeTheory([descriptive, solvable]));
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.equal(result.quantityCorrespondences[0]?.solverCapableOnBothSides, false);
  assert.equal(result.quantityCorrespondences[0]?.leftSolverRelationIds.length, 0);
  assert.equal(result.quantityCorrespondences[0]?.rightSolverRelationIds.length, 1);
});
