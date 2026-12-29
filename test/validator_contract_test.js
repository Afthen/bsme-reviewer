import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateTopic } from "./validator.js";
function topicFor({ formula = "x = 2", nodes = ["x"], values = {} } = {}) {
    return {
        id: "validator-finite-comparison-contract",
        title: "Validator finite comparison contract",
        varsDb: Object.fromEntries(nodes.map(name => [name, {}])),
        solverRelations: [{
                id: "synthetic-relation",
                nodes,
                solvable: [],
                baseFormula: formula
            }],
        createSystem: ({ sys }) => ({ sys, ...values })
    };
}
describe("topic validator finite-comparison contract", () => {
    it("records stable replay identity and sampled physical inputs without patching Math.random", () => {
        const originalRandom = Math.random;
        const topic = topicFor({ formula: "x = y", nodes: ["x", "y"], values: { x: 2, y: 2 } });
        const first = validateTopic(topic, { rootSeed: 1234 });
        const second = validateTopic(topic, { rootSeed: 1234 });
        assert.equal(Math.random, originalRandom);
        assert.deepEqual(first.sampleCases, second.sampleCases);
        assert.deepEqual(first.sampleCases.map(sample => sample.systemMode), ["SI", "US"]);
        for (const sample of first.sampleCases) {
            assert.equal(sample.rootSeed, 1234);
            assert.equal(sample.topicId, topic.id);
            assert.ok(Number.isSafeInteger(sample.derivedSeed));
            assert.deepEqual(sample.inputs, {
                sys: sample.systemMode,
                values: { x: 2, y: 2 },
                units: {}
            });
            assert.deepEqual(sample.errors, []);
        }
    });
    it("reports the deterministic case seed when a topic factory throws", () => {
        const topic = topicFor();
        topic.createSystem = ({ sys }) => {
            if (sys === "SI")
                throw new Error("injected factory failure");
            return { sys, x: 2 };
        };
        const report = validateTopic(topic, { rootSeed: 99 });
        const failed = report.sampleCases.find(sample => sample.systemMode === "SI");
        assert.equal(failed.rootSeed, 99);
        assert.equal(failed.inputs, null);
        assert.match(failed.errors[0], /derivedSeed=\d+/);
        assert.match(failed.errors[0], /topicId=validator-finite-comparison-contract/);
    });
    it("rejects missing, null, string, NaN, and infinite expected values", () => {
        const cases = [
            ["missing", {}],
            ["null", { x: null }],
            ["string", { x: "2" }],
            ["NaN", { x: NaN }],
            ["positive infinity", { x: Infinity }],
            ["negative infinity", { x: -Infinity }]
        ];
        for (const [label, values] of cases) {
            const report = validateTopic(topicFor({ values }));
            assert.equal(report.testedPairs, 2, label);
            assert.equal(report.passedPairs, 0, label);
            assert.equal(report.passedRelations, 0, label);
            assert.ok(report.errors.some(error => error.includes("Invalid ground truth")), label);
        }
    });
    it("rejects non-finite computed values even when the expected value is finite", () => {
        for (const value of [NaN, Infinity, -Infinity]) {
            const report = validateTopic(topicFor({
                formula: "x = y",
                nodes: ["x", "y"],
                values: { x: 2, y: value }
            }));
            assert.equal(report.passedPairs, 0, String(value));
            assert.equal(report.passedRelations, 0, String(value));
            assert.ok(report.errors.some(error => error.includes("Non-finite evaluation")), String(value));
        }
    });
    it("preserves finite zero and negative-value comparisons", () => {
        for (const value of [0, -2]) {
            const report = validateTopic(topicFor({
                formula: "x = y",
                nodes: ["x", "y"],
                values: { x: value, y: value }
            }));
            assert.equal(report.errors.length, 0, String(value));
            assert.equal(report.testedPairs, 4, String(value));
            assert.equal(report.passedPairs, 4, String(value));
            assert.equal(report.passedRelations, 2, String(value));
        }
    });
});
