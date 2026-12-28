import test from "node:test";
import assert from "node:assert/strict";
import {
  composeEngineeringKnowledgeTheory,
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
  power: { name: "Power", symbol: "P", unit: "W", dimension: "Power", engineeringQuantityKind: "power", aliases: ["rate of work"] }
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

test("display-name normalization separates Unicode punctuation while preserving letters and numbers", () => {
  const topics = [
    makeTopic("display-a", "A", {
      a: { name: "Mass_flow.rate 2", symbol: "x", unit: "W", dimension: "Power" }
    }, "a = a", ["a"]),
    makeTopic("display-b", "B", {
      b: { name: "Mass flow rate 2", symbol: "y", unit: "kW", dimension: "Power" }
    }, "b = b", ["b"])
  ];
  const result = discoverEngineeringKnowledgeStructures(createEngineeringKnowledgeTheory(topics));
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.ok(result.quantityCorrespondences[0]?.evidence.some(item => item.kind === "display-name"));
});

test("display-name normalization applies compatibility normalization to Unicode engineering symbols", () => {
  const topics = [
    makeTopic("display-unicode-a", "A", {
      a: { name: "β₂ coefficient", symbol: "x", unit: "W", dimension: "Power" }
    }, "a = a", ["a"]),
    makeTopic("display-unicode-b", "B", {
      b: { name: "β2-coefficient", symbol: "y", unit: "kW", dimension: "Power" }
    }, "b = b", ["b"])
  ];
  const result = discoverEngineeringKnowledgeStructures(createEngineeringKnowledgeTheory(topics));
  assert.equal(result.quantityCorrespondences.length, 1);
  assert.ok(result.quantityCorrespondences[0]?.evidence.some(item => item.kind === "display-name"));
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


test("solver relations augment rather than replace descriptive equations", () => {
  const base = makeTopic("mixed", "Machine Design", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" }
  }, "power = power", ["power"]);
  const descriptive = {
    ...base.equations[0],
    id: "descriptive-law",
    name: "Descriptive power relationship",
    solverCapable: false
  };
  const topic = {
    ...base,
    equations: [base.equations[0], descriptive],
    solverRelations: [{ ...base.equations[0], solverCapable: true }]
  };
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.relations.length, 2);
  assert.equal(theory.relations.filter(relation => relation.solverCapable).length, 1);
  assert.equal(theory.relations.filter(relation => !relation.solverCapable).length, 1);
});

test("an empty solver subset does not discard authored equations", () => {
  const topic = makeTopic("empty-solver", "Powerplant", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" }
  }, "power = power", ["power"]);
  topic.solverRelations = [];
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.relations.length, 1);
});

test("explicit theory composition preserves occurrences and converts units", () => {
  const topics = [
    makeTopic("shaft", "Machine Design", {
      power: { name: "Shaft power", symbol: "P_s", unit: "W", dimension: "Power", engineeringQuantityKind: "power" }
    }, "power = power", ["power"]),
    makeTopic("generator", "Powerplant", {
      power: { name: "Generator input power", symbol: "P_g", unit: "kW", dimension: "Power", engineeringQuantityKind: "power" }
    }, "power = power", ["power"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const left = theory.quantities.find(quantity => quantity.modelId === theory.models[0]?.id);
  const right = theory.quantities.find(quantity => quantity.modelId === theory.models[1]?.id);
  assert.ok(left && right);
  const composed = composeEngineeringKnowledgeTheory(theory, {
    id: "shaft-generator-train",
    title: "Shaft-to-generator power train",
    assertions: [{
      id: "direct-power-coupling",
      leftQuantityId: left.id,
      rightQuantityId: right.id,
      evidence: {
        kind: "problem-assumption",
        assumptionId: "ideal-coupling",
        statement: "The shaft output is directly coupled to the generator input; losses are neglected.",
        sourceEntityId: "problem-premise-1",
        sourceField: "assumptions.power-boundary"
      }
    }]
  });
  assert.equal(composed.quantities.length, theory.quantities.length);
  assert.notEqual(composed.quantities[0]?.id, composed.quantities[1]?.id);
  assert.equal(composed.models.length, theory.models.length + 1);
  assert.equal(composed.relations.length, theory.relations.length + 1);
  assert.equal(composed.compositions.length, 1);
  const boundary = composed.relations.find(relation => relation.kind === "boundary-equality");
  assert.equal(boundary?.solverCapable, true);
  assert.equal(boundary?.expression.status, "parsed");
  assert.equal(boundary?.quantityIds.length, 2);
  assert.equal(boundary?.assumptions[0]?.kind, "problem-assumption");
  assert.equal(boundary?.expression.status === "parsed" ? boundary.expression.equalities[0]?.right?.kind : null, "binary");
  assert.equal(composed.compositions[0]?.semantics, "explicitly-constrained-product");
  assert.equal(theory.compositions.length, 0);
});

test("declared boundary composition requires matching source boundary IDs", () => {
  const topics = [
    makeTopic("boundary-a", "Machine Design", {
      power: { name: "Power", symbol: "P_a", unit: "W", dimension: "Power", engineeringQuantityKind: "power", boundaryId: "shaft-port" }
    }, "power = power", ["power"]),
    makeTopic("boundary-b", "Powerplant", {
      power: { name: "Power", symbol: "P_b", unit: "kW", dimension: "Power", engineeringQuantityKind: "power", boundaryId: "shaft-port" }
    }, "power = power", ["power"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  const left = theory.quantities[0];
  const right = theory.quantities[1];
  assert.ok(left && right);
  const input = {
    id: "declared-shaft-boundary",
    title: "Declared shaft boundary",
    assertions: [{
      id: "same-shaft-port",
      leftQuantityId: left.id,
      rightQuantityId: right.id,
      evidence: { kind: "declared-boundary", boundaryId: "shaft-port" }
    }]
  };
  assert.equal(composeEngineeringKnowledgeTheory(theory, input).compositions.length, 1);
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    ...input,
    id: "wrong-boundary",
    assertions: [{ ...input.assertions[0], evidence: { kind: "declared-boundary", boundaryId: "other-port" } }]
  }), /match the boundary id/);
});

test("composition rejects unknown or dimensionally incompatible boundary units", () => {
  const topics = [
    makeTopic("power-source", "Machine Design", {
      power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" }
    }, "power = power", ["power"]),
    makeTopic("force-sink", "Machine Design", {
      force: { name: "Force", symbol: "F", unit: "N", dimension: "Force" }
    }, "force = force", ["force"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    id: "invalid-power-force",
    title: "Invalid power-force composition",
    assertions: [{
      id: "invalid-boundary",
      leftQuantityId: theory.quantities[0].id,
      rightQuantityId: theory.quantities[1].id,
      evidence: {
        kind: "problem-assumption",
        assumptionId: "invalid",
        statement: "Treat power as force.",
        sourceEntityId: "bad-premise",
        sourceField: "assumptions"
      }
    }]
  }), /compatible dimensions/);
});

test("composition requires connected source models and explicit evidence", () => {
  const topics = ["a", "b", "c", "d"].map(id => makeTopic(id, id, {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power", engineeringQuantityKind: "power" }
  }, "power = power", ["power"]));
  const theory = createEngineeringKnowledgeTheory(topics);
  const q = theory.quantities;
  const evidence = {
    kind: "problem-assumption",
    assumptionId: "connection",
    statement: "The connected components share the same power flow.",
    sourceEntityId: "premise",
    sourceField: "assumptions"
  };
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    id: "disconnected",
    title: "Disconnected",
    assertions: [
      { id: "ab", leftQuantityId: q[0].id, rightQuantityId: q[1].id, evidence },
      { id: "cd", leftQuantityId: q[2].id, rightQuantityId: q[3].id, evidence }
    ]
  }), /connect every source model/);
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    id: "inferred-only",
    title: "Inferred only",
    assertions: [{ id: "ab", leftQuantityId: q[0].id, rightQuantityId: q[1].id }]
  }), /explicit evidence/);
});


test("solver projection reuses the CAS and preserves source and inversion guards", async () => {
  const { projectEngineeringTheoryForSolver } = await import("../src/core/engineering_theory_solver.js");
  const topic = makeTopic("drive", "Machine Design", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" },
    torque: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" },
    speed: { name: "Angular speed", symbol: "omega", unit: "rad/s", dimension: "Angular velocity" }
  }, "power = torque * speed", ["power", "torque", "speed"]);
  const theory = createEngineeringKnowledgeTheory([topic]);
  const projection = projectEngineeringTheoryForSolver(theory);
  const torque = theory.quantities.find(quantity => quantity.localKey === "torque");
  const isolation = projection.isolations.find(item => item.targetQuantityId === torque?.id);
  assert.ok(isolation, "the existing CAS should isolate torque from the typed relation");
  assert.equal(isolation.status, "exact-isolation");
  assert.match(isolation.expression, /q[0-9a-z]+/);
  assert.equal(isolation.targetUnit, "N*m");
  assert.ok(isolation.sourceRelationIds.length === 1);
  assert.ok(isolation.provenance.some(item => item.evidenceKind === "authored"));
  const speedSymbol = projection.quantitySymbols[theory.quantities.find(quantity => quantity.localKey === "speed").id];
  assert.ok(isolation.nonZeroGuards.includes(speedSymbol + " != 0"));
  assert.equal(projection.diagnostics.derivedIsolations, projection.isolations.length);
});

test("solver projection fails closed for descriptive and unsupported relations", async () => {
  const { projectEngineeringTheoryForSolver } = await import("../src/core/engineering_theory_solver.js");
  const descriptive = makeTopic("descriptive", "HVAC", {
    heat: { name: "Heat", symbol: "Q", unit: "J", dimension: "Energy" },
    mass: { name: "Mass", symbol: "m", unit: "kg", dimension: "Mass" }
  }, "heat = mass * unsupportedFunction(mass)", ["heat", "mass"]);
  descriptive.equations[0].solverCapable = false;
  const theory = createEngineeringKnowledgeTheory([descriptive]);
  const projection = projectEngineeringTheoryForSolver(theory);
  assert.equal(projection.isolations.length, 0);
  assert.equal(projection.diagnostics.consideredRelations, 0);
});


test("CAS projection eliminates an explicitly shared quantity across two source models", async () => {
  const { projectEngineeringTheoryForSolver } = await import("../src/core/engineering_theory_solver.js");
  const drive = makeTopic("drive", "Machine Design", {
    power: { name: "Drive power", symbol: "P", unit: "W", dimension: "Power", engineeringQuantityKind: "power" },
    torque: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" },
    speed: { name: "Angular speed", symbol: "omega", unit: "rad/s", dimension: "Angular velocity" }
  }, "power = torque * speed", ["power", "torque", "speed"]);
  const plant = makeTopic("plant", "Powerplant Design", {
    power: { name: "Plant input power", symbol: "P_i", unit: "W", dimension: "Power", engineeringQuantityKind: "power" },
    efficiency: { name: "Efficiency", symbol: "eta", unit: "ratio", dimension: "Dimensionless" },
    output: { name: "Useful output", symbol: "P_o", unit: "W", dimension: "Power" }
  }, "output = power * efficiency", ["output", "power", "efficiency"]);
  const theory = createEngineeringKnowledgeTheory([drive, plant]);
  const driveModelId = theory.models.find(model => model.topicId === "drive").id;
  const plantModelId = theory.models.find(model => model.topicId === "plant").id;
  const drivePower = theory.quantities.find(quantity =>
    quantity.modelId === driveModelId && quantity.localKey === "power"
  );
  const plantPower = theory.quantities.find(quantity =>
    quantity.modelId === plantModelId && quantity.localKey === "power"
  );
  const composed = composeEngineeringKnowledgeTheory(theory, {
    id: "drive-plant-power-boundary",
    title: "Drive and plant share one explicit power boundary",
    assertions: [{
      id: "shared-power",
      name: "Shared transmitted power",
      leftQuantityId: drivePower.id,
      rightQuantityId: plantPower.id,
      evidence: {
        kind: "problem-assumption",
        assumptionId: "shared-power",
        statement: "The generated scenario explicitly imposes the same power at the drive output and plant input.",
        sourceEntityId: "generated-premise:drive-plant",
        sourceField: "shared-boundary:power"
      }
    }]
  });
  const composition = composed.compositions.at(-1);
  const projection = projectEngineeringTheoryForSolver(composed, composition.id);
  const torque = theory.quantities.find(quantity =>
    quantity.modelId === driveModelId && quantity.localKey === "torque"
  );
  const isolation = projection.isolations.find(item =>
    item.targetQuantityId === torque.id && item.derivationKind === "cross-model-elimination"
  );
  assert.ok(isolation, "the CAS should derive a cross-model torque isolation");
  assert.equal(isolation.status, "exact-isolation");
  assert.equal(isolation.sourceRelationIds.length, 2);
  assert.equal(isolation.sourceModelIds.length, 2);
  assert.equal(isolation.boundaryRelationIds.length, 1);
  assert.equal(isolation.eliminatedQuantityIds.length, 2);
  assert.ok(composition.assumptionIds.some(id => isolation.assumptions.includes(id)));
  assert.equal(isolation.targetUnit, "N*m");
  const efficiencySymbol = projection.quantitySymbols[theory.quantities.find(quantity =>
    quantity.modelId === plantModelId && quantity.localKey === "efficiency"
  ).id];
  const speedSymbol = projection.quantitySymbols[torque ? theory.quantities.find(quantity =>
    quantity.modelId === driveModelId && quantity.localKey === "speed"
  ).id : ""];
  assert.ok(isolation.nonZeroGuards.includes(efficiencySymbol + " != 0"));
  assert.ok(isolation.nonZeroGuards.includes(speedSymbol + " != 0"));
  assert.equal(projection.diagnostics.derivedEliminations > 0, true);
});


test("loaded topic assumptions and citations survive canonical knowledge ingestion", async () => {
  const { loadTopic } = await import("../src/topics/index.js");
  const topic = await loadTopic("engineering_economics_cash_flow_equivalence");
  assert.ok(topic);

  const theory = createEngineeringKnowledgeTheory([topic]);
  const model = theory.models.find(item => item.topicId === topic.id);
  assert.ok(model);
  assert.equal(model.modelClassification, "synthetic-teaching-model");
  assert.equal(model.empiricalValidation, false);
  assert.equal(model.assumptions.length, 5);
  assert.ok(model.assumptions.some(item => item.statement.includes("end-of-year compounding")));
  assert.ok(model.sourceEvidence.some(item => item.citation?.includes("Blank, L. T.")));
  assert.ok(model.sourceEvidence.every(item => item.evidenceKind === "authored"));
  // A citation is evidence about the model, not proof that the model is empirically validated.
  assert.equal(model.provenance.evidenceKind, "unknown");
});

test("missing model metadata remains unknown rather than being inferred", () => {
  const topic = makeTopic("metadata-unknown", "Test", powerVars(), "power = power", ["power"]);
  const model = createEngineeringKnowledgeTheory([topic]).models[0];
  assert.equal(model.modelClassification, null);
  assert.equal(model.empiricalValidation, null);
  assert.deepEqual(model.sourceEvidence, []);
});


test("composition requires explicit physical quantity semantics beyond dimensional and unit compatibility", () => {
  const topics = [
    makeTopic("torque-source", "Machine Design", {
      moment: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" }
    }, "moment = moment", ["moment"]),
    makeTopic("energy-sink", "Powerplant", {
      moment: { name: "Energy", symbol: "E", unit: "N*m", dimension: "Torque" }
    }, "moment = moment", ["moment"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  assert.equal(theory.quantities[0]?.unitSemantics.engineeringQuantityKindSource, "not-declared");
  assert.equal(theory.quantities[0]?.unitSemantics.unitQuantityKind, "linear");
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    id: "unknown-torque-energy-boundary",
    title: "Unspecified torque-energy boundary",
    assertions: [{
      id: "unspecified-boundary",
      leftQuantityId: theory.quantities[0].id,
      rightQuantityId: theory.quantities[1].id,
      evidence: {
        kind: "problem-assumption",
        assumptionId: "unqualified-equality",
        statement: "Treat the two moments as equal.",
        sourceEntityId: "test-premise",
        sourceField: "assumptions"
      }
    }]
  }), /compatible dimensions, quantity kinds, and unit kinds/);
});

test("explicit quantity kinds are preserved and incompatible false friends cannot be composed", () => {
  const topics = [
    makeTopic("torque-source", "Machine Design", {
      moment: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque", engineeringQuantityKind: "torque" }
    }, "moment = moment", ["moment"]),
    makeTopic("energy-sink", "Powerplant", {
      moment: { name: "Energy", symbol: "E", unit: "N*m", dimension: "Torque", engineeringQuantityKind: "energy" }
    }, "moment = moment", ["moment"])
  ];
  const theory = createEngineeringKnowledgeTheory(topics);
  assert.equal(theory.quantities[0]?.unitSemantics.engineeringQuantityKind, "torque");
  assert.equal(theory.quantities[0]?.unitSemantics.engineeringQuantityKindSource, "declared");
  assert.equal(theory.quantities[1]?.unitSemantics.engineeringQuantityKind, "energy");
  assert.throws(() => composeEngineeringKnowledgeTheory(theory, {
    id: "torque-energy-false-friend",
    title: "Invalid torque-energy equality",
    assertions: [{
      id: "false-boundary",
      leftQuantityId: theory.quantities[0].id,
      rightQuantityId: theory.quantities[1].id,
      evidence: {
        kind: "problem-assumption",
        assumptionId: "false-equality",
        statement: "Torque and energy are equal.",
        sourceEntityId: "test-premise",
        sourceField: "assumptions"
      }
    }]
  }), /compatible dimensions, quantity kinds, and unit kinds/);
});


test("rejects declared engineering quantity kinds that contradict registered unit dimensions", () => {
  const topic = makeTopic("false-power", "Machine Design", {
    power: { name: "Power", symbol: "P", unit: "ratio", dimension: "Dimensionless", engineeringQuantityKind: "power" }
  }, "power = power", ["power"]);
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.quantities[0]?.unitSemantics.status, "unknown");
  assert.equal(theory.quantities[0]?.unitSemantics.reason, "incompatible-engineering-quantity-dimension");
});

test("rejects unknown engineering quantity kinds separately from dimension mismatches", () => {
  const topic = makeTopic("unknown-engineering-kind", "Machine Design", {
    flow: {
      name: "Flow",
      symbol: "Q",
      unit: "m^3/s",
      dimension: "Volume flow",
      engineeringQuantityKind: "volumetric-flow"
    }
  }, "flow = flow", ["flow"]);
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.quantities[0]?.unitSemantics.status, "unknown");
  assert.equal(theory.quantities[0]?.unitSemantics.reason, "invalid-engineering-quantity-kind");
});

test("keeps unit-registry quantity kind separate from engineering quantity kind", () => {
  const topic = makeTopic("valid-power", "Machine Design", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power", engineeringQuantityKind: "power" }
  }, "power = power", ["power"]);
  const theory = createEngineeringKnowledgeTheory([topic]);
  assert.equal(theory.quantities[0]?.unitSemantics.status, "known");
  assert.equal(theory.quantities[0]?.unitSemantics.unitQuantityKind, "linear");
  assert.equal(theory.quantities[0]?.unitSemantics.engineeringQuantityKind, "power");
  assert.equal(theory.quantities[0]?.unitSemantics.engineeringQuantityKindSource, "declared");
});
