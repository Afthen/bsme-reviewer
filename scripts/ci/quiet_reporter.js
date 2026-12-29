/**
 * scripts/ci/quiet_reporter.js
 * Node --test custom reporter that suppresses passing tests, prints leaf failures,
 * and optionally emits per-file/per-test timing diagnostics.
 */
import path from "node:path";
function indent(str, pad) {
    return String(str).split("\n").map(line => `${pad}${line}`).join("\n");
}
function describeError(value) {
    if (value === null || value === undefined)
        return "";
    if (typeof value === "string")
        return value;
    if (value instanceof Error)
        return value.stack || value.message || value.name;
    if (typeof value === "object") {
        try {
            const serialized = JSON.stringify(value);
            if (serialized)
                return serialized;
        }
        catch {
            // Fall through to safe field extraction for cyclic error payloads.
        }
        const name = typeof value.name === "string" ? value.name : "Error";
        const message = typeof value.message === "string" ? value.message : "Test failed";
        return `${name}: ${message}`;
    }
    try {
        return String(value);
    }
    catch {
        return "Test failed";
    }
}
export default async function* quietReporter(source) {
    const startedAt = Date.now();
    let passed = 0;
    let failed = 0;
    const fileTimings = [];
    const testTimings = [];
    for await (const event of source) {
        const data = event.data || {};
        const details = data.details || {};
        if (event.type === "test:pass") {
            if (details.type !== "suite")
                passed++;
            continue;
        }
        if (event.type === "test:fail") {
            const err = details.error;
            const root = err?.cause || err;
            const msgText = describeError(root);
            const isHookFailure = err?.failureType === "hookFailed" ||
                err?.failureType === "uncaughtException" ||
                err?.failureType === "unhandledRejection";
            const isAggregateFailure = /^\d+ subtests? failed$/.test(msgText.trim());
            if ((details.type === "suite" && !isHookFailure) || isAggregateFailure)
                continue;
            failed++;
            const fileLoc = data.file
                ? `${path.relative(process.cwd(), data.file).replace(/\\/g, "/")}${data.line ? `:${data.line}` : ""} `
                : "";
            const errorStacks = [err?.stack, err?.cause?.stack]
                .filter(value => typeof value === "string" && value.length > 0);
            const msg = errorStacks.join("\nCaused by:\n") || describeError(root) || "Test failed";
            yield `\n✖ ${fileLoc}${data.name || "(unnamed)"} [${details.type || "unknown"}; ${err?.failureType || "unknown"}]\n${indent(msg, "  ")}\n`;
            continue;
        }
        if (event.type === "test:summary" && data.file && Number.isFinite(data.duration_ms)) {
            fileTimings.push({
                file: path.relative(process.cwd(), data.file).split(path.sep).join("/"),
                duration_ms: data.duration_ms,
                tests: data.counts?.tests ?? 0
            });
            continue;
        }
        if (event.type === "test:complete" && details.type !== "suite" &&
            Number.isFinite(details.duration_ms)) {
            testTimings.push({
                file: data.file ? path.relative(process.cwd(), data.file).split(path.sep).join("/") : "",
                line: data.line,
                name: data.name || "(unnamed)",
                duration_ms: details.duration_ms
            });
            continue;
        }
        if (event.type === "test:stdout" || event.type === "test:stderr") {
            if (data.message)
                yield data.message;
        }
    }
    if (process.env.BSME_TEST_TIMINGS === "1") {
        const slowFiles = [...fileTimings].sort((a, b) => b.duration_ms - a.duration_ms).slice(0, 10);
        const slowTests = [...testTimings].sort((a, b) => b.duration_ms - a.duration_ms).slice(0, 10);
        if (slowFiles.length) {
            yield "[test] slowest files (per-file duration):\n";
            for (const item of slowFiles) {
                yield `  ${item.file}: ${(item.duration_ms / 1000).toFixed(2)}s (${item.tests} tests)\n`;
            }
        }
        if (slowTests.length) {
            yield "[test] slowest tests:\n";
            for (const item of slowTests) {
                const location = item.file ? `${item.file}${item.line ? `:${item.line}` : ""} ` : "";
                yield `  ${location}${item.name}: ${item.duration_ms.toFixed(1)}ms\n`;
            }
        }
    }
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);
    yield `[test] ${passed} passed, ${failed} failed (${elapsed}s)\n`;
}
