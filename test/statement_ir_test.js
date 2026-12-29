import test from "node:test";
import assert from "node:assert/strict";
import { asFact, asTable, buildStatementIR, composeAlternatives, composeStatementIR, createStatementChooser, groupExplicit, paragraphOf, sequenceOf, validateStatementComposition, validateStatementIR } from "../src/core/problem/statement_ir.js";
import { projectSolutionPathForStatement } from "../src/core/problem/problem_gen.js";
const scalarVars = {
    t_db: { name: "Dry-bulb temperature", symbol: "T_{db}", unit: "°C", dimension: "Temperature" },
    t_wb: { name: "Wet-bulb temperature", symbol: "T_{wb}", unit: "°C", dimension: "Temperature" },
    h: { name: "Moist-air enthalpy", symbol: "h", unit: "kJ/kg", dimension: "Specific Energy" },
    v: { name: "Specific volume", symbol: "v", unit: "m^3/kg", dimension: "Specific Volume" }
};
function scalarIR(extra = {}) {
    return buildStatementIR({
        givens: ["t_db", "t_wb"],
        visibleGoals: ["h", "v"],
        system: { t_db: 30, t_wb: 20, h: 55, v: 0.9, _u: { t_db: "°C", t_wb: "°C", h: "kJ/kg", v: "m^3/kg" } },
        varsDb: scalarVars,
        topicConfig: { id: "hvac-air-properties", title: "Air Properties", noun: "moist-air system" },
        ...extra
    });
}
test("statement IR preserves explicit givens, hides goal values, and validates selected-path facts", () => {
    const ir = scalarIR({
        selectedPath: [
            { stepIndex: 0, relationId: "eq_air_enthalpy", target: "h", nodes: ["h", "t_db", "t_wb"], visible: true },
            { stepIndex: 1, relationId: "eq_hidden", target: "v", nodes: ["v", "t_db"], visible: false }
        ]
    });
    assert.equal(validateStatementIR(ir).valid, true);
    assert.equal(ir.facts.filter(fact => fact.kind === "given").length, 2);
    const dryBulbFact = ir.facts.find(fact => fact.kind === "given" && fact.payload.variable === "t_db");
    assert.equal(dryBulbFact.payload.value, 30);
    assert.equal(dryBulbFact.payload.unit, "°C");
    assert.deepEqual(dryBulbFact.source, { type: "given", variable: "t_db", occurrence: 0 });
    assert.equal(ir.facts.filter(fact => fact.kind === "goal").length, 2);
    assert.equal(ir.facts.find(fact => fact.kind === "goal").payload.value, undefined);
    assert.equal(ir.selectedRelationFactIds.length, 1);
    assert.equal(ir.facts.find(fact => fact.id === "selectedRelation:1:eq_hidden").visibility, false);
    assert.ok(ir.visibleFactIds.includes("given:t_db:0"));
    assert.ok(!ir.visibleFactIds.includes("selectedRelation:1:eq_hidden"));
    const candidates = composeAlternatives(ir);
    assert.ok(candidates.length >= 1 && candidates.length <= 8);
    for (const candidate of candidates) {
        assert.equal(validateStatementComposition(ir, candidate).valid, true);
    }
    const sequence = sequenceOf(ir, ir.selectedRelationFactIds, "selectedPath");
    assert.equal(sequence.kind, "sequence");
    assert.throws(() => sequenceOf(ir, ir.selectedRelationFactIds, "arbitrary"), /ordering source/);
});
test("statement collection facts preserve explicit row and column order", () => {
    const varsDb = {
        T_1: { name: "Outdoor temperature", symbol: "T_1", unit: "°C", dimension: "Temperature",
            statementCollection: { id: "air-profile", index: 1, columnId: "temperature", title: "Air profile", rowLabel: "Stream", columnLabel: "Temperature", columnOrder: 0, rowName: "Outdoor" } },
        P_1: { name: "Outdoor pressure", symbol: "P_1", unit: "kPa", dimension: "Pressure",
            statementCollection: { id: "air-profile", index: 1, columnId: "pressure", title: "Air profile", rowLabel: "Stream", columnLabel: "Pressure", columnOrder: 1, rowName: "Outdoor" } },
        T_2: { name: "Return temperature", symbol: "T_2", unit: "°C", dimension: "Temperature",
            statementCollection: { id: "air-profile", index: 2, columnId: "temperature", title: "Air profile", rowLabel: "Stream", columnLabel: "Temperature", columnOrder: 0, rowName: "Return" } },
        P_2: { name: "Return pressure", symbol: "P_2", unit: "kPa", dimension: "Pressure",
            statementCollection: { id: "air-profile", index: 2, columnId: "pressure", title: "Air profile", rowLabel: "Stream", columnLabel: "Pressure", columnOrder: 1, rowName: "Return" } }
    };
    const ir = buildStatementIR({
        givens: ["P_2", "T_1", "P_1", "T_2"],
        visibleGoals: [],
        system: { T_1: 30, P_1: 101, T_2: 22, P_2: 99, _u: { T_1: "°C", P_1: "kPa", T_2: "°C", P_2: "kPa" } },
        varsDb
    });
    assert.equal(ir.validation.collectionsSupported, true);
    assert.deepEqual(ir.scalarGivenFactIds, []);
    assert.equal(ir.collections.length, 1);
    assert.deepEqual(ir.collections[0].rows.map(row => row.index), [1, 2]);
    assert.deepEqual(ir.facts.find(fact => fact.kind === "collection").payload.columns.map(column => column.id), ["temperature", "pressure"]);
    assert.deepEqual(ir.collections[0].rows[0].cellFactIds, ["given:T_1:0", "given:P_1:0"]);
    const row = groupExplicit(ir, "air-profile", 1);
    assert.deepEqual(row.children.map(child => child.factId), ["given:T_1:0", "given:P_1:0"]);
    const table = asTable(ir, "air-profile");
    assert.equal(table.kind, "table");
    assert.equal(table.rows.length, 2);
    const candidates = composeAlternatives(ir);
    assert.ok(candidates.some(candidate => candidate.root.children.some(node => node.kind === "table")));
    assert.ok(candidates.every(candidate => validateStatementComposition(ir, candidate).valid));
});
test("malformed collection metadata fails closed to scalar facts", () => {
    const varsDb = {
        a: { name: "A", symbol: "A", unit: "m", dimension: "Length",
            statementCollection: { id: "set", index: 0, columnId: "a", title: "Set", rowLabel: "Row", columnLabel: "A", columnOrder: 0 } },
        b: { name: "B", symbol: "B", unit: "m", dimension: "Length",
            statementCollection: { id: "set", index: 0, columnId: "b", title: "Different title", rowLabel: "Row", columnLabel: "B", columnOrder: 1 } }
    };
    const ir = buildStatementIR({
        givens: ["a", "b"],
        visibleGoals: ["c"],
        system: { a: 1, b: 2, c: 3, _u: { a: "m", b: "m", c: "m" } },
        varsDb: { ...varsDb, c: { name: "C", symbol: "C", unit: "m", dimension: "Length" } }
    });
    assert.equal(ir.validation.collectionsSupported, false);
    assert.deepEqual(ir.collectionFactIds, []);
    assert.equal(ir.scalarGivenFactIds.length, 2);
    assert.equal(validateStatementIR(ir).valid, true);
    const candidate = composeStatementIR(ir, () => 0).selected;
    assert.equal(validateStatementComposition(ir, candidate).valid, true);
    assert.equal(candidate.root.children.some(node => node.kind === "table"), false);
});
test("invalid selected-path projections are omitted rather than inferred", () => {
    const ir = scalarIR({
        selectedPath: [{
                stepIndex: 0,
                relationId: "eq_bad",
                target: "h",
                nodes: ["t_db", "t_wb"],
                visible: true
            }]
    });
    assert.equal(ir.validation.selectedPathSupported, false);
    assert.deepEqual(ir.selectedRelationFactIds, []);
    assert.equal(validateStatementIR(ir).valid, true);
    const candidate = composeStatementIR(ir, () => 0).selected;
    assert.equal(validateStatementComposition(ir, candidate).valid, true);
    assert.equal(JSON.stringify(candidate).includes("eq_bad"), false);
});
test("statement snapshots and compositions are deeply immutable and do not mutate frozen inputs", () => {
    const system = Object.freeze({
        t_db: 30,
        t_wb: 20,
        h: 55,
        v: 0.9,
        _u: Object.freeze({ t_db: "°C", t_wb: "°C", h: "kJ/kg", v: "m^3/kg" })
    });
    const varsDb = Object.freeze(Object.fromEntries(Object.entries(scalarVars).map(([key, value]) => [key, Object.freeze({ ...value })])));
    const ir = buildStatementIR({
        givens: Object.freeze(["t_db", "t_wb"]),
        visibleGoals: Object.freeze(["h"]),
        system,
        varsDb,
        topicConfig: Object.freeze({ id: "frozen-topic", title: "Frozen Topic" })
    });
    assert.ok(Object.isFrozen(ir));
    assert.ok(Object.isFrozen(ir.facts));
    assert.ok(Object.isFrozen(ir.facts[0].payload));
    assert.throws(() => { ir.facts[0].payload.name = "mutated"; }, TypeError);
    const composition = composeStatementIR(ir, createStatementChooser("fixed-seed"));
    assert.ok(Object.isFrozen(composition));
    assert.ok(Object.isFrozen(composition.selected.root));
    assert.throws(() => { composition.selected.root.id = "mutated"; }, TypeError);
    assert.equal(system.t_db, 30);
    assert.equal(varsDb.t_db.name, "Dry-bulb temperature");
});
test("composition chooser is seeded independently and candidates remain bounded", () => {
    const ir = scalarIR({
        selectedPath: [{ stepIndex: 0, relationId: "eq_h", target: "h", nodes: ["h", "t_db", "t_wb"], visible: true }]
    });
    const a = createStatementChooser("alpha");
    const b = createStatementChooser("alpha");
    const c = createStatementChooser("beta");
    assert.equal(a(), b());
    assert.notEqual(createStatementChooser("alpha")(), c());
    const candidates = composeAlternatives(ir);
    assert.ok(candidates.length > 1 && candidates.length <= 8);
    const first = composeStatementIR(ir, () => 0);
    const last = composeStatementIR(ir, () => 0.999999);
    assert.notDeepEqual(first.selected, last.selected);
    assert.deepEqual(composeStatementIR(ir, createStatementChooser("repeat")).selected, composeStatementIR(ir, createStatementChooser("repeat")).selected);
});
test("composition validator rejects dangling facts, duplicate references, and cycles", () => {
    const ir = scalarIR();
    const dangling = {
        id: "dangling",
        root: { id: "root", kind: "paragraph", children: [{ id: "missing", kind: "fact", factId: "missing-fact" }] }
    };
    assert.equal(validateStatementComposition(ir, dangling).valid, false);
    const duplicate = {
        id: "duplicate",
        root: {
            id: "root",
            kind: "paragraph",
            children: [
                { id: "one", kind: "fact", factId: ir.systemFactId },
                { id: "two", kind: "fact", factId: ir.systemFactId }
            ]
        }
    };
    assert.equal(validateStatementComposition(ir, duplicate).valid, false);
    const cycleRoot = { id: "cycle", kind: "paragraph", children: [] };
    cycleRoot.children.push(cycleRoot);
    assert.equal(validateStatementComposition(ir, { id: "cycle", root: cycleRoot }).valid, false);
});
test("composition primitives reject hidden facts and arbitrary groupings", () => {
    const ir = scalarIR({
        selectedPath: [{ stepIndex: 0, relationId: "eq_hidden", target: "h", nodes: ["h", "t_db"], visible: false }]
    });
    assert.throws(() => asFact(ir, "selectedRelation:0:eq_hidden"), /hidden/);
    assert.throws(() => groupExplicit(ir, "not-a-collection", 0), /explicit collection row/);
    assert.equal(paragraphOf("p", [asFact(ir, ir.systemFactId)]).kind, "paragraph");
});
test("problem generation passes only a frozen, bounded selected-path projection", () => {
    const solution = Object.freeze([
        Object.freeze({
            stepIdx: 3,
            eqId: "eq_enthalpy",
            targetVar: "h",
            nodes: Object.freeze(["h", "t_db", "W"]),
            isFaded: false,
            expectedVal: 91.2,
            rhsExpr: "c_pa*t_db + W*h_fg",
            answer: 91.2
        }),
        Object.freeze({
            id: "eq_specific_volume",
            targetVar: "v",
            nodes: Object.freeze(["v", "T", "P"]),
            isFaded: true,
            expectedVal: 0.88,
            answer: 0.88
        })
    ]);
    const projection = projectSolutionPathForStatement(solution);
    assert.ok(Object.isFrozen(projection));
    assert.ok(projection.every(step => Object.isFrozen(step) && Object.isFrozen(step.nodes)));
    assert.deepEqual(projection, [
        { stepIndex: 3, relationId: "eq_enthalpy", target: "h", nodes: ["h", "t_db", "W"], visible: true },
        { stepIndex: 1, relationId: "eq_specific_volume", target: "v", nodes: ["v", "T", "P"], visible: false }
    ]);
    const serialized = JSON.stringify(projection);
    assert.doesNotMatch(serialized, /expectedVal|rhsExpr|answer/);
    assert.equal(solution[0].expectedVal, 91.2);
});
test("unknown variable metadata falls back without inventing relation facts", () => {
    const ir = buildStatementIR({
        givens: ["known"],
        visibleGoals: ["unknown"],
        system: { known: 12, unknown: 18, _u: { known: "m", unknown: "m" } },
        varsDb: { known: { name: "Known length", symbol: "L", unit: "m", dimension: "Length" } }
    });
    assert.equal(ir.validation.metadataSupported, false);
    assert.equal(ir.validation.supported, false);
    assert.ok(ir.validation.reasons.includes("missing-variable-metadata:unknown"));
    assert.equal(ir.facts.find(fact => fact.kind === "goal").payload.value, undefined);
    assert.equal(ir.selectedRelationFactIds.length, 0);
    const candidate = composeStatementIR(ir, () => 0).selected;
    assert.equal(validateStatementComposition(ir, candidate).valid, true);
});
test("mixed-discipline facts retain canonical identities, exact values, and units", () => {
    const varsDb = {
        omega: { name: "Angular velocity", symbol: "ω", unit: "rad/s", dimension: "Angular Velocity" },
        P: { name: "Shaft power", symbol: "P", unit: "kW", dimension: "Power" },
        T: { name: "Temperature", symbol: "T", unit: "°C", dimension: "Temperature" }
    };
    const ir = buildStatementIR({
        givens: ["omega", "P"],
        visibleGoals: ["T"],
        system: { omega: 12.5, P: 4.2, T: 75, _u: { omega: "rad/s", P: "kW", T: "°C" } },
        varsDb,
        topicConfig: { id: "mixed-mechanical-system", noun: "coupled mechanical system" }
    });
    assert.equal(ir.validation.metadataSupported, true);
    assert.equal(ir.facts.find(fact => fact.kind === "given" && fact.payload.variable === "omega").payload.value, 12.5);
    assert.equal(ir.facts.find(fact => fact.kind === "given" && fact.payload.variable === "P").payload.unit, "kW");
    assert.equal(ir.facts.find(fact => fact.kind === "goal").payload.variable, "T");
    assert.equal(ir.facts.find(fact => fact.kind === "goal").payload.value, undefined);
    assert.equal(validateStatementComposition(ir, composeStatementIR(ir, () => 0).selected).valid, true);
});
test("repeated explicit givens receive unique occurrence identities", () => {
    const ir = buildStatementIR({
        givens: ["t_db", "t_db"],
        visibleGoals: [],
        system: { t_db: 30, _u: { t_db: "°C" } },
        varsDb: scalarVars
    });
    assert.deepEqual(ir.scalarGivenFactIds, ["given:t_db:0", "given:t_db:1"]);
    assert.equal(validateStatementIR(ir).valid, true);
    assert.equal(validateStatementComposition(ir, composeStatementIR(ir, () => 0).selected).valid, true);
});
test("empty and single-fact statements remain valid bounded snapshots", () => {
    const empty = buildStatementIR({ givens: [], visibleGoals: [], system: {}, varsDb: {} });
    assert.deepEqual(empty.visibleFactIds, [empty.systemFactId]);
    assert.equal(validateStatementComposition(empty, composeStatementIR(empty, () => 0).selected).valid, true);
    const single = buildStatementIR({
        givens: ["t_db"],
        visibleGoals: ["h"],
        system: { t_db: 25, h: 48, _u: { t_db: "°C", h: "kJ/kg" } },
        varsDb: scalarVars
    });
    assert.equal(single.facts.filter(fact => fact.kind === "given").length, 1);
    assert.equal(single.facts.filter(fact => fact.kind === "goal").length, 1);
    assert.equal(validateStatementComposition(single, composeStatementIR(single, () => 0).selected).valid, true);
});
test("selected process stages retain their declared order across every composition", () => {
    const ir = buildStatementIR({
        givens: ["t_db"],
        visibleGoals: ["h", "v"],
        system: { t_db: 30, h: 55, v: 0.9, _u: { t_db: "°C", h: "kJ/kg", v: "m^3/kg" } },
        varsDb: scalarVars,
        selectedPath: [
            { stepIndex: 0, relationId: "eq_stage_one", target: "h", nodes: ["h", "t_db"], visible: true },
            { stepIndex: 1, relationId: "eq_stage_two", target: "v", nodes: ["v", "h"], visible: true }
        ]
    });
    for (const candidate of composeAlternatives(ir)) {
        const sequence = candidate.root.children.find(node => node.kind === "sequence");
        assert.ok(sequence);
        assert.deepEqual(sequence.children.map(node => node.factId), [
            "selectedRelation:0:eq_stage_one",
            "selectedRelation:1:eq_stage_two"
        ]);
    }
});
test("topic equation inventory alone cannot create selected-relation facts", () => {
    const ir = buildStatementIR({
        givens: ["t_db", "t_wb"],
        visibleGoals: ["h"],
        system: { t_db: 30, t_wb: 20, h: 55, _u: { t_db: "°C", t_wb: "°C", h: "kJ/kg" } },
        varsDb: scalarVars,
        topicConfig: {
            id: "inventory-only",
            equations: [{ id: "eq_air_enthalpy", nodes: ["h", "t_db", "t_wb"], baseFormula: "not projected" }]
        }
    });
    assert.equal(ir.selectedRelationFactIds.length, 0);
    assert.equal(ir.facts.some(fact => fact.kind === "selectedRelation"), false);
    assert.doesNotMatch(JSON.stringify(ir), /not projected/);
});
test("sparse declared collections preserve empty cells without inventing values", () => {
    const varsDb = {
        A_1: { unit: "m", statementCollection: { id: "sparse", index: 1, columnId: "a", title: "Sparse set", rowLabel: "Row", columnLabel: "A", columnOrder: 0 } },
        B_1: { unit: "s", statementCollection: { id: "sparse", index: 1, columnId: "b", title: "Sparse set", rowLabel: "Row", columnLabel: "B", columnOrder: 1 } },
        A_2: { unit: "m", statementCollection: { id: "sparse", index: 2, columnId: "a", title: "Sparse set", rowLabel: "Row", columnLabel: "A", columnOrder: 0 } }
    };
    const ir = buildStatementIR({
        givens: ["A_1", "B_1", "A_2"],
        visibleGoals: [],
        system: { A_1: 1, B_1: 2, A_2: 3, _u: { A_1: "m", B_1: "s", A_2: "m" } },
        varsDb
    });
    assert.equal(ir.validation.collectionsSupported, true);
    assert.deepEqual(ir.collections[0].rows[1].cellFactIds, ["given:A_2:0", null]);
    assert.equal(validateStatementComposition(ir, composeStatementIR(ir, () => 0).selected).valid, true);
});
test("freezing the IR does not freeze nested source metadata for givens or goals", () => {
    const givenDimension = { family: "length", exponents: { L: 1 } };
    const goalDimension = { family: "time", exponents: { T: 1 } };
    const varsDb = {
        x: { name: "Length", symbol: "L", unit: "m", dimension: givenDimension },
        t: { name: "Time", symbol: "t", unit: "s", dimension: goalDimension }
    };
    const ir = buildStatementIR({
        givens: ["x"],
        visibleGoals: ["t"],
        system: { x: 2, t: 5, _u: { x: "m", t: "s" } },
        varsDb
    });
    const givenSnapshot = ir.facts.find(fact => fact.kind === "given").payload.dimension;
    const goalSnapshot = ir.facts.find(fact => fact.kind === "goal").payload.dimension;
    for (const [snapshot, source] of [[givenSnapshot, givenDimension], [goalSnapshot, goalDimension]]) {
        assert.notStrictEqual(snapshot, source);
        assert.notStrictEqual(snapshot.exponents, source.exponents);
        assert.ok(Object.isFrozen(snapshot));
        assert.ok(Object.isFrozen(snapshot.exponents));
        assert.equal(Object.isFrozen(source), false);
        assert.equal(Object.isFrozen(source.exponents), false);
    }
});
test("selected-path relations require operands from givens or earlier visible steps", () => {
    const valid = scalarIR({
        selectedPath: [
            { stepIndex: 0, relationId: "eq_h", target: "h", nodes: ["h", "t_db", "t_wb"], visible: true },
            { stepIndex: 1, relationId: "eq_v", target: "v", nodes: ["v", "h", "t_wb"], visible: true }
        ]
    });
    assert.equal(valid.validation.selectedPathSupported, true);
    assert.equal(valid.selectedRelationFactIds.length, 2);
    assert.equal(validateStatementIR(valid).valid, true);
    const hiddenDependency = scalarIR({
        selectedPath: [
            { stepIndex: 0, relationId: "eq_hidden_h", target: "h", nodes: ["h", "t_db"], visible: false },
            { stepIndex: 1, relationId: "eq_v", target: "v", nodes: ["v", "h"], visible: true }
        ]
    });
    assert.equal(hiddenDependency.validation.selectedPathSupported, false);
    assert.deepEqual(hiddenDependency.selectedRelationFactIds, []);
    assert.ok(hiddenDependency.validation.reasons.includes("selected-path-dependency-unavailable:h"));
    assert.equal(validateStatementComposition(hiddenDependency, composeStatementIR(hiddenDependency, () => 0).selected).valid, true);
    const outOfOrder = {
        id: "selected-before-givens",
        root: paragraphOf("root:selected-before-givens", [
            asFact(valid, valid.systemFactId),
            sequenceOf(valid, valid.selectedRelationFactIds, "selectedPath"),
            paragraphOf("root:givens", valid.scalarGivenFactIds.map(id => asFact(valid, id))),
            paragraphOf("root:goals", valid.goalFactIds.map(id => asFact(valid, id)))
        ])
    };
    const validation = validateStatementComposition(valid, outOfOrder);
    assert.equal(validation.valid, false);
    assert.ok(validation.errors.includes("composition-selected-path-dependency:selectedRelation:0:eq_h"));
});
test("IR validator rejects unresolved source pointers, goal values, and hidden indexed relations", () => {
    const ir = scalarIR({
        selectedPath: [{
                stepIndex: 0,
                relationId: "eq_h",
                target: "h",
                nodes: ["h", "t_db", "t_wb"],
                visible: true
            }]
    });
    const badGivenSource = JSON.parse(JSON.stringify(ir));
    badGivenSource.facts.find(fact => fact.kind === "given").source.variable = "not-t_db";
    assert.equal(validateStatementIR(badGivenSource).valid, false);
    const leakingGoal = JSON.parse(JSON.stringify(ir));
    leakingGoal.facts.find(fact => fact.kind === "goal").payload.value = 55;
    assert.equal(validateStatementIR(leakingGoal).valid, false);
    const hiddenIndexedRelation = JSON.parse(JSON.stringify(ir));
    hiddenIndexedRelation.facts.find(fact => fact.kind === "selectedRelation").visibility = false;
    assert.equal(validateStatementIR(hiddenIndexedRelation).valid, false);
});
test("selected-path source indexes must be strictly increasing", () => {
    const ir = scalarIR({
        selectedPath: [
            { stepIndex: 2, relationId: "eq_later", target: "h", nodes: ["h", "t_db"], visible: true },
            { stepIndex: 1, relationId: "eq_earlier", target: "v", nodes: ["v", "t_wb"], visible: true }
        ]
    });
    assert.equal(ir.validation.selectedPathSupported, false);
    assert.deepEqual(ir.selectedRelationFactIds, []);
    assert.ok(ir.validation.reasons.includes("selected-path-step-order-invalid:1"));
});
test("selected relation facts cannot bypass the ordered selected-path sequence", () => {
    const ir = scalarIR({
        selectedPath: [
            { stepIndex: 0, relationId: "eq_h", target: "h", nodes: ["h", "t_db", "t_wb"], visible: true }
        ]
    });
    const unordered = {
        id: "unordered-selected-relations",
        root: paragraphOf("root:unordered-selected-relations", [
            asFact(ir, ir.systemFactId),
            paragraphOf("root:unordered-givens", ir.scalarGivenFactIds.map(id => asFact(ir, id))),
            ...ir.selectedRelationFactIds.map(id => asFact(ir, id)),
            paragraphOf("root:unordered-goals", ir.goalFactIds.map(id => asFact(ir, id)))
        ])
    };
    const validation = validateStatementComposition(ir, unordered);
    assert.equal(validation.valid, false);
    assert.ok(validation.errors.includes("composition-selected-relation-outside-sequence:" + ir.selectedRelationFactIds[0]));
    assert.ok(validation.errors.includes("composition-selected-sequence-count-invalid"));
});
test("IR validator rejects malformed nested records without throwing", () => {
    const withNullFact = structuredClone(scalarIR());
    withNullFact.facts.push(null);
    assert.equal(validateStatementIR(withNullFact).valid, false);
    const withMalformedRelation = structuredClone(scalarIR({
        selectedPath: [{
                stepIndex: 0, relationId: "eq_h", target: "h",
                nodes: ["h", "t_db", "t_wb"], visible: true
            }]
    }));
    withMalformedRelation.facts.find(fact => fact.kind === "selectedRelation").payload.operands = null;
    assert.equal(validateStatementIR(withMalformedRelation).valid, false);
    const withMalformedCollection = structuredClone(buildStatementIR({
        givens: ["T_1", "P_1"],
        visibleGoals: [],
        system: { T_1: 30, P_1: 101, _u: { T_1: "°C", P_1: "kPa" } },
        varsDb: {
            T_1: { unit: "°C", statementCollection: {
                    id: "air", index: 1, columnId: "temperature", title: "Air",
                    rowLabel: "Stream", columnLabel: "Temperature", columnOrder: 0
                } },
            P_1: { unit: "kPa", statementCollection: {
                    id: "air", index: 1, columnId: "pressure", title: "Air",
                    rowLabel: "Stream", columnLabel: "Pressure", columnOrder: 1
                } }
        }
    }));
    const collectionFact = withMalformedCollection.facts.find(fact => fact.kind === "collection");
    collectionFact.payload.columns = [null];
    collectionFact.payload.rows = [null];
    withMalformedCollection.collections = [null];
    assert.equal(validateStatementIR(withMalformedCollection).valid, false);
});
test("collection validation rejects a malformed referenced given without throwing", () => {
    const ir = structuredClone(buildStatementIR({
        givens: ["T_1", "P_1"],
        visibleGoals: [],
        system: { T_1: 30, P_1: 101, _u: { T_1: "°C", P_1: "kPa" } },
        varsDb: {
            T_1: { unit: "°C", statementCollection: {
                    id: "air", index: 1, columnId: "temperature", title: "Air",
                    rowLabel: "Stream", columnLabel: "Temperature", columnOrder: 0
                } },
            P_1: { unit: "kPa", statementCollection: {
                    id: "air", index: 1, columnId: "pressure", title: "Air",
                    rowLabel: "Stream", columnLabel: "Pressure", columnOrder: 1
                } }
        }
    }));
    const collection = ir.facts.find(fact => fact.kind === "collection");
    const row = collection.payload.rows[0];
    row.cellFactIds[0] = "given:malformed:0";
    collection.payload.cellFactIds[0] = "given:malformed:0";
    ir.collections[0].rows[0].cellFactIds[0] = "given:malformed:0";
    ir.facts.push({
        id: "given:malformed:0",
        kind: "given",
        factClass: "explicit",
        source: { type: "given", variable: "malformed", occurrence: 0 },
        visibility: true,
        payload: null
    });
    ir.visibleFactIds.push("given:malformed:0");
    assert.equal(validateStatementIR(ir).valid, false);
});
test("IR validation rejects null fact records and null payloads without throwing", () => {
    const base = buildStatementIR({
        givens: ["T_1"],
        visibleGoals: [],
        system: { T_1: 25 },
        varsDb: { T_1: { unit: "°C", dimension: "Temperature" } }
    });
    const nullFact = structuredClone(base);
    nullFact.facts.push(null);
    assert.doesNotThrow(() => {
        assert.equal(validateStatementIR(nullFact).valid, false);
    });
    const nullPayload = structuredClone(base);
    const given = nullPayload.facts.find(fact => fact.kind === "given");
    given.payload = null;
    assert.doesNotThrow(() => {
        assert.equal(validateStatementIR(nullPayload).valid, false);
    });
});
