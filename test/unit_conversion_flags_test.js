import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY_MASTERY, STORAGE_KEY_UNIT_CONVERSION_MASTERY, STORAGE_KEY_UNIT_CONVERSION_FLAGS, STORAGE_KEY_MASTERY_DEVICE, getUnitConversionFactorFlags, mergeUnitConversionFlags, parseMasteryPayload, readUnitConversionFlags, serializeMasteryPayload, setUnitConversionFactorFlag } from "../src/mastery/storage.js";
const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const values = new Map();
const writes = [];
const memoryStorage = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
        writes.push(key);
        values.set(key, String(value));
    },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
};
Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: memoryStorage
});
test.after(() => {
    if (originalStorageDescriptor) {
        Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
    }
    else {
        delete globalThis.localStorage;
    }
});
function reset() {
    values.clear();
    writes.length = 0;
    values.set(STORAGE_KEY_MASTERY_DEVICE, "device-test-00000001");
}
function makeFlag(overrides = {}) {
    const context = {
        equationId: "eq_force_from_mass_acceleration",
        targetVar: "F",
        targetUnit: "lb_f",
        systemMode: "US",
        unitFrame: { F: "lb_f", mass: "lb_m", acceleration: "ft/s^2" }
    };
    return {
        id: "factor-test-1",
        factorIndex: 0,
        factorValue: 32.174,
        context,
        ...overrides
    };
}
test("flagging one conversion factor persists independently of answer and formula mastery", () => {
    reset();
    values.set(STORAGE_KEY_MASTERY, JSON.stringify({ eq_force: { successes: 2 } }));
    values.set(STORAGE_KEY_UNIT_CONVERSION_MASTERY, JSON.stringify({ length: { attempts: 4 } }));
    assert.equal(setUnitConversionFactorFlag(makeFlag()), true);
    assert.deepEqual(writes, [STORAGE_KEY_UNIT_CONVERSION_FLAGS]);
    assert.deepEqual(getUnitConversionFactorFlags(makeFlag().context).map(flag => flag.id), [
        "factor-test-1"
    ]);
    assert.deepEqual(JSON.parse(values.get(STORAGE_KEY_MASTERY)), { eq_force: { successes: 2 } });
    assert.deepEqual(JSON.parse(values.get(STORAGE_KEY_UNIT_CONVERSION_MASTERY)), {
        length: { attempts: 4 }
    });
    assert.equal(getUnitConversionFactorFlags({
        ...makeFlag().context,
        equationId: "eq_unrelated"
    }).length, 0);
});
test("unflagging writes a tombstone so a later import cannot silently resurrect the flag", () => {
    reset();
    const flag = makeFlag();
    assert.equal(setUnitConversionFactorFlag(flag, true), true);
    const active = readUnitConversionFlags().flags[flag.id];
    assert.equal(setUnitConversionFactorFlag(flag, false), true);
    const inactive = readUnitConversionFlags().flags[flag.id];
    assert.ok(inactive.updatedAt > active.updatedAt, "an immediate unflag must advance the per-factor logical timestamp");
    assert.equal(getUnitConversionFactorFlags(flag.context).length, 0);
    assert.equal(inactive.active, false);
});
test("progress export version 7 preserves factor flags and versions 5 and 6 remain importable", () => {
    reset();
    const flag = makeFlag();
    setUnitConversionFactorFlag(flag, true);
    const payload = serializeMasteryPayload({}, 0, {
        deviceId: "device-test-00000001",
        masteryReplicas: {},
        masteryWorkVector: {},
        mcqReplicas: {},
        unitConversionReplicas: {},
        unitConversionFlags: readUnitConversionFlags()
    });
    const parsed = parseMasteryPayload(payload);
    assert.equal(JSON.parse(payload).version, 7);
    assert.equal(parsed.success, true);
    assert.equal(parsed.unitConversionFlags.flags[flag.id].factorValue, 32.174);
    const version6 = parseMasteryPayload(JSON.stringify({
        version: 6,
        deviceId: "device-test-00000001",
        masteryReplicas: {},
        masteryWorkVector: {},
        mcqReplicas: {},
        unitConversionReplicas: {}
    }));
    assert.equal(version6.success, true);
    assert.deepEqual(version6.unitConversionFlags, { version: 1, flags: {} });
    const version5 = parseMasteryPayload(JSON.stringify({
        version: 5,
        deviceId: "device-test-00000001",
        masteryReplicas: {},
        masteryWorkVector: {},
        mcqReplicas: {}
    }));
    assert.equal(version5.success, true);
    assert.deepEqual(version5.unitConversionFlags, { version: 1, flags: {} });
});
test("flag imports merge by update state and preserve an explicit unflag", () => {
    const active = makeFlag({
        active: true,
        updatedAt: 10,
        deviceId: "device-source-0001"
    });
    const inactive = makeFlag({
        active: false,
        updatedAt: 20,
        deviceId: "device-source-0002"
    });
    const oldThenNew = mergeUnitConversionFlags({ version: 1, flags: { [active.id]: active } }, { version: 1, flags: { [inactive.id]: inactive } });
    const newThenOld = mergeUnitConversionFlags({ version: 1, flags: { [inactive.id]: inactive } }, { version: 1, flags: { [active.id]: active } });
    assert.equal(oldThenNew.success, true);
    assert.equal(newThenOld.success, true);
    assert.deepEqual(oldThenNew.value, newThenOld.value);
    assert.equal(oldThenNew.value.flags[active.id].active, false);
});
