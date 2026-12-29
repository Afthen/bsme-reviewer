import test from "node:test";
import assert from "node:assert/strict";
test("concurrent topic loads share one canonical in-flight result", async () => {
    const registry = await import("../src/topics/index.js?concurrent-cache-regression");
    const [first, second] = await Promise.all([
        registry.loadTopic("bevel_gears"),
        registry.loadTopic("bevel_gears")
    ]);
    assert.ok(first);
    assert.strictEqual(second, first);
});
test("concurrent MCQ set loads share one canonical in-flight result", async () => {
    const registry = await import("../src/mcq/index.js?concurrent-cache-regression");
    const setId = registry.MCQ_MANIFEST[0]?.id;
    assert.ok(setId, "at least one MCQ set must be registered");
    const [first, second] = await Promise.all([
        registry.loadMcqSet(setId),
        registry.loadMcqSet(setId)
    ]);
    assert.ok(first);
    assert.strictEqual(second, first);
});
