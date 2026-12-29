import os from "node:os";
import { performance } from "node:perf_hooks";
import { flattenMcqReplicas, flattenUnitConversionReplicas } from "../../src/mastery/storage.js";
const sizes = (process.env.BENCH_HISTORY_SIZES || "100,250,500,1000")
    .split(",").map(value => Number(value.trim()));
const repetitions = Number(process.env.BENCH_HISTORY_REPETITIONS || 5);
if (!sizes.length || sizes.some(size => !Number.isSafeInteger(size) || size < 1)) {
    throw new Error("BENCH_HISTORY_SIZES must contain positive safe integers.");
}
if (!Number.isSafeInteger(repetitions) || repetitions < 1) {
    throw new Error("BENCH_HISTORY_REPETITIONS must be a positive safe integer.");
}
function makeMcqReplicas(count) {
    const events = Array.from({ length: count }, (_, index) => {
        const revision = index + 1;
        return {
            id: `mcq-device-a-${revision}`,
            deviceId: "device-a",
            revision,
            causal: { "device-a": revision - 1 },
            success: revision % 3 !== 0,
            timestamp: revision
        };
    });
    return {
        "device-a": {
            revision: count,
            questions: { "question-a": { seenBase: 0, events } }
        }
    };
}
function makeUnitConversionReplicas(count) {
    const events = Array.from({ length: count }, (_, index) => {
        const revision = index + 1;
        return {
            id: `unit-device-a-${revision}`,
            deviceId: "device-a",
            revision,
            causal: { "device-a": revision - 1 },
            externalEventId: `external-${revision}`,
            success: revision % 3 !== 0,
            timestamp: revision
        };
    });
    return {
        "device-a": {
            revision: count,
            skills: { "skill-a": { events } }
        }
    };
}
function summarize(samples) {
    const sorted = [...samples].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;
    return {
        samples: sorted.length,
        median_ms: Number(median.toFixed(3)),
        min_ms: Number(sorted[0].toFixed(3)),
        max_ms: Number(sorted.at(-1).toFixed(3))
    };
}
function measure(fn) {
    const start = performance.now();
    const result = fn();
    return { elapsedMs: performance.now() - start, result };
}
const rows = [];
for (const count of sizes) {
    const mcq = makeMcqReplicas(count);
    const unit = makeUnitConversionReplicas(count);
    const mcqBytes = Buffer.byteLength(JSON.stringify(mcq));
    const unitBytes = Buffer.byteLength(JSON.stringify(unit));
    const mcqSamples = [];
    const unitSamples = [];
    const serializationSamples = [];
    // One untimed warm-up per projection avoids charging module/JIT startup to
    // the smallest history size.
    flattenMcqReplicas(mcq);
    flattenUnitConversionReplicas(unit);
    JSON.stringify({ mcq, unit });
    for (let iteration = 0; iteration < repetitions; iteration++) {
        const mcqRun = measure(() => flattenMcqReplicas(mcq));
        const unitRun = measure(() => flattenUnitConversionReplicas(unit));
        const serializationRun = measure(() => JSON.stringify({ mcq, unit }));
        if (mcqRun.result["question-a"]?.seen !== count) {
            throw new Error(`MCQ history lost events at size ${count}.`);
        }
        if (mcqRun.result["question-a"]?.attempts.length !== Math.min(10, count)) {
            throw new Error(`MCQ recent-window semantics changed at size ${count}.`);
        }
        if (unitRun.result["skill-a"]?.attempts !== count) {
            throw new Error(`Unit-conversion history lost events at size ${count}.`);
        }
        mcqSamples.push(mcqRun.elapsedMs);
        unitSamples.push(unitRun.elapsedMs);
        serializationSamples.push(serializationRun.elapsedMs);
    }
    rows.push({
        events_per_ledger: count,
        mcq_serialized_bytes: mcqBytes,
        unit_conversion_serialized_bytes: unitBytes,
        mcq_projection: summarize(mcqSamples),
        unit_conversion_projection: summarize(unitSamples),
        combined_serialization: summarize(serializationSamples)
    });
}
console.log(JSON.stringify({
    benchmark: "synthetic-mastery-history-growth",
    synthetic: true,
    note: "This characterizes current projection/serialization cost; it is not a user-device latency threshold or a proposed compaction algorithm.",
    environment: {
        platform: process.platform,
        os_release: os.release(),
        architecture: os.arch(),
        node: process.version,
        cpu_model: os.cpus()[0]?.model || null,
        logical_cpu_count: os.availableParallelism?.() || os.cpus().length,
        total_memory_bytes: os.totalmem()
    },
    repetitions,
    rows
}, null, 2));
