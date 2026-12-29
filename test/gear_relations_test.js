import test from "node:test";
import assert from "node:assert/strict";
import { BEVEL_GEAR_RELATIONS } from "../src/topics/machine_design/bevel_gears/relations.js";
import { HELICAL_RELATION_GRAPH } from "../src/topics/machine_design/helical_gears/relations.js";
import { GEAR_RELATION_GRAPH } from "../src/topics/machine_design/spur_gears/relations.js";
function assertRelationSet(relations, minimum) {
    assert.ok(relations.length >= minimum);
    const ids = relations.map(relation => relation.id);
    assert.equal(new Set(ids).size, ids.length, "gear relation IDs must be unique within a topic");
    assert.ok(relations.every(relation => relation.canonicalTex && relation.baseFormula), "every gear relation must retain its canonical display and executable formula");
}
test("bevel gear relation graph preserves outer-cone geometry and pinion load decomposition", () => {
    assertRelationSet(BEVEL_GEAR_RELATIONS, 10);
    assert.ok(BEVEL_GEAR_RELATIONS.some(relation => relation.id === "eq_bevel_pitch_diameter_1"));
    assert.ok(BEVEL_GEAR_RELATIONS.some(relation => relation.id === "eq_bevel_axial_load"));
    assert.ok(BEVEL_GEAR_RELATIONS.some(relation => relation.variants?.SI && relation.variants?.US));
});
test("helical gear relation graph composes shared gear laws and helical-specific geometry", () => {
    assertRelationSet(HELICAL_RELATION_GRAPH, 20);
    assert.ok(HELICAL_RELATION_GRAPH.some(relation => relation.id === "eq_helical_pcn"));
    assert.ok(HELICAL_RELATION_GRAPH.some(relation => relation.id === "eq_helical_wear_load"));
});
test("spur gear relation graph composes shared gear laws and tooth geometry", () => {
    assertRelationSet(GEAR_RELATION_GRAPH, 20);
    assert.ok(GEAR_RELATION_GRAPH.some(relation => relation.id === "eq_working_depth"));
    assert.ok(GEAR_RELATION_GRAPH.some(relation => relation.id === "eq_wear_load"));
});
