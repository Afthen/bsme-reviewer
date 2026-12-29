/**
 * scripts/dev/fulfill_ctx.js
 * Reads READ / OUTLINE / GREP directives from tmp/ctx_req.txt and writes the
 * results to tmp/ctx_res.txt. Each request has a planning budget (directive
 * count + output lines) so models plan their context needs up front.
 *
 *   READ path               full file (<= FULL_READ_MAX lines, else outline)
 *   READ path:a-b           line range (snaps only when that adds <= SNAP_GROWTH_MAX lines)
 *   READ path:-N            last N lines
 *   READ path#sym[,sym2]    exact symbol bodies, no line numbers needed
 *   OUTLINE path            exact symbol ranges for one file
 *   GREP [-C n] [-i] [-E|-f] term [@ path[:a-b][,path2[:c-d]...]]
 *                           literal, regex (-E), or ranked fuzzy (-f) search
 *   REGISTRY [section ...]  live unit/dim/constant/palette registries; bare = counts
 *   TRACE topic[SI|US] relation -> target {tok:unit, ...} [seed=N]
 *                           re-run one matrix case; report where non-canonical scalars are born */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { LIMITS } from "@scripts/lib/ctx_limits.js";
import { FENCE } from "@scripts/lib/ctx_text.js";
import { handleOutline, handleRead } from "@scripts/lib/ctx_file_tools.js";
import { handleGrep } from "@scripts/lib/ctx_grep_tools.js";
import { handleTrace } from "@scripts/lib/ctx_trace_tools.js";
import { allocateCacheSequence, findLineDelivery, findOutputDelivery, hashText, loadContextCache, recordLineDelivery, recordOutputDelivery, resetContextCache, saveContextCache } from "@scripts/lib/ctx_cache.js";
import { handleGraph, handleTopic, handleUnit, handleConvert, handleSolve, handleHygiene, handleFailures, handleDerive, handleAuditLatex, handleAuditStep, handleRenderStep, handleProblemSteps, handleStepAst, handleDiffStep, handleDiffDerive, handleRoundtripStep, handleRegistry } from "@scripts/lib/ctx_tools.js";
export { LIMITS } from "@scripts/lib/ctx_limits.js";
const HANDLERS = {
    READ: handleRead,
    OUTLINE: handleOutline,
    GREP: handleGrep,
    TRACE: handleTrace,
    GRAPH: handleGraph,
    TOPIC: handleTopic,
    UNIT: handleUnit,
    CONVERT: handleConvert,
    SOLVE: handleSolve,
    HYGIENE: handleHygiene,
    FAILURES: handleFailures,
    DERIVE: handleDerive,
    "AUDIT-LATEX": handleAuditLatex,
    "AUDIT-STEP": handleAuditStep,
    "RENDER-STEP": handleRenderStep,
    "PROBLEM-STEPS": handleProblemSteps,
    "STEP-AST": handleStepAst,
    "DIFF-STEP": handleDiffStep,
    "DIFF-DERIVE": handleDiffDerive,
    "ROUNDTRIP-STEP": handleRoundtripStep,
    REGISTRY: handleRegistry
};
// HANDLERS is the single verb table; usage text and directive grammar derive from it.
const VERBS = Object.keys(HANDLERS);
const USAGE = `Valid: ${VERBS.join(", ")}`;
function isDirectiveWhitespace(character) {
    return character !== undefined && character.trim().length === 0;
}
function parseDirective(line) {
    let boundary = 0;
    while (boundary < line.length && !isDirectiveWhitespace(line[boundary]))
        boundary++;
    const verb = line.slice(0, boundary);
    if (!Object.hasOwn(HANDLERS, verb))
        return null;
    return { verb, arg: line.slice(boundary).trim() };
}
export function parseDirectives(raw) {
    return raw.split("\n")
        .map(line => (line.endsWith("\r") ? line.slice(0, -1) : line).trim())
        .filter(line => line && !line.startsWith(FENCE));
}
function analyzeSourceResult(res, cache) {
    const refs = res.sourceRefs || [];
    if (!refs.length) {
        return { res, cachedCount: 0, markerCount: 0, newRefs: [] };
    }
    const cached = [];
    const newRefs = [];
    const seen = new Set();
    for (const ref of refs) {
        const key = `${ref.rel}\0${ref.line}`;
        const previous = findLineDelivery(cache, ref);
        if (previous) {
            cached.push({ ref, seq: previous.seq });
        }
        else if (seen.has(key)) {
            cached.push({ ref, seq: null });
        }
        else {
            seen.add(key);
            newRefs.push(ref);
        }
    }
    if (!cached.length) {
        return {
            res: { ...res, sourceRefs: newRefs },
            cachedCount: 0,
            markerCount: 0,
            newRefs
        };
    }
    const lines = res.text.split("\n");
    const groups = new Map();
    for (const item of cached) {
        const group = item.ref.group ?? 0;
        if (!groups.has(group))
            groups.set(group, []);
        groups.get(group).push(item);
    }
    const markers = new Map();
    const removed = new Set();
    for (const [group, items] of groups) {
        items.sort((a, b) => a.ref.outputIndex - b.ref.outputIndex);
        const indexes = items.map((item) => item.ref.outputIndex);
        const deliveries = [...new Set(items.map((item) => item.seq).filter(Number.isInteger))];
        const deliveryText = deliveries.length
            ? ` (earlier ${deliveries.length > 1 ? "deliveries" : "delivery"}: ${deliveries.join(", ")})`
            : "";
        markers.set(indexes[0], `[CACHED: ${items.length} source line(s) already included${deliveryText}]`);
        for (const index of indexes.slice(1))
            removed.add(index);
    }
    const compactLines = [];
    for (let i = 0; i < lines.length; i++) {
        if (markers.has(i))
            compactLines.push(markers.get(i));
        else if (!removed.has(i))
            compactLines.push(lines[i]);
    }
    return {
        res: {
            ...res,
            text: compactLines.join("\n"),
            lines: Math.max(1, res.lines - cached.length + groups.size),
            sourceRefs: newRefs
        },
        cachedCount: cached.length,
        markerCount: groups.size,
        newRefs
    };
}
/**
 * Prepares a response and a deferred ledger commit.
 * The caller commits only after its response file has been written successfully.
 */
export async function prepareFulfillment(raw, { root = process.cwd(), cache: useCache = false } = {}) {
    const directives = parseDirectives(raw);
    if (directives.length === 0)
        return { text: "", commit() { } };
    const cache = useCache ? loadContextCache(root) : null;
    const deliverySeq = cache ? allocateCacheSequence(cache) : null;
    const run = directives.slice(0, LIMITS.MAX_DIRECTIVES);
    const dropped = directives.slice(LIMITS.MAX_DIRECTIVES);
    const parts = [];
    let used = 0;
    for (const line of run) {
        const remaining = Math.max(0, LIMITS.MAX_OUTPUT_LINES - used);
        const directive = parseDirective(line);
        let r;
        if (directive) {
            const { verb, arg } = directive;
            try {
                if (cache && (verb === "READ" || verb === "GREP")) {
                    let res = HANDLERS[verb](arg, { root, remaining: Number.MAX_SAFE_INTEGER });
                    let analyzed = analyzeSourceResult(res, cache);
                    if (analyzed.res.lines > remaining && (res.sourceRefs || []).length) {
                        const overhead = Math.max(0, res.lines - res.sourceRefs.length);
                        const retryRemaining = Math.max(0, remaining + analyzed.cachedCount - analyzed.markerCount - overhead);
                        res = HANDLERS[verb](arg, { root, remaining: retryRemaining });
                        analyzed = analyzeSourceResult(res, cache);
                    }
                    r = analyzed.res;
                    if (analyzed.newRefs.length) {
                        for (const ref of analyzed.newRefs) {
                            recordLineDelivery(cache, ref, deliverySeq);
                        }
                    }
                }
                else {
                    const result = HANDLERS[verb](arg, { root, remaining });
                    r = result instanceof Promise ? await result : result;
                    if (cache && verb !== "READ" && verb !== "GREP" &&
                        r.cacheable !== false && r.text) {
                        const outputHash = hashText(r.text);
                        const previous = findOutputDelivery(cache, outputHash);
                        if (previous) {
                            r = {
                                text: `[CACHED: identical ${verb} result already delivered in context delivery ${previous.seq}]\n`,
                                lines: 1
                            };
                        }
                        else {
                            recordOutputDelivery(cache, outputHash, deliverySeq);
                        }
                    }
                }
            }
            catch (err) {
                r = { text: `[${verb} ERROR: ${err.message}]\n`, lines: 1, cacheable: false };
            }
        }
        else {
            r = { text: `[UNRECOGNIZED: ${line}]\n${USAGE}\n`, lines: 1, cacheable: false };
        }
        parts.push(r.text);
        used += r.lines;
    }
    const budgetText = `BUDGET: ${used}/${LIMITS.MAX_OUTPUT_LINES} output lines, ${run.length}/${LIMITS.MAX_DIRECTIVES} directives used.`;
    let header = deliverySeq !== null ? `DELIVERY: ${deliverySeq} | ${budgetText}` : budgetText;
    if (dropped.length) {
        header += `\nNOT RUN (over the ${LIMITS.MAX_DIRECTIVES}-directive limit; prioritize and resend):\n${dropped.join("\n")}`;
    }
    return {
        text: `${header}\n\n${parts.join("\n")}`,
        commit() {
            if (cache)
                saveContextCache(cache);
        }
    };
}
/** Fulfills a raw request; caching is opt-in for programmatic callers. */
export async function fulfill(raw, options = {}) {
    const prepared = await prepareFulfillment(raw, options);
    prepared.commit();
    return prepared.text;
}
const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
    const REQ_FILE = path.resolve("tmp/ctx_req.txt");
    const RES_FILE = path.resolve("tmp/ctx_res.txt");
    const args = process.argv.slice(2);
    if (args.includes("--reset")) {
        resetContextCache();
        if (args.length === 1) {
            console.log("Reset tmp/ctx_cache.txt.");
            process.exit(0);
        }
    }
    if (!fs.existsSync(REQ_FILE)) {
        console.error("Missing tmp/ctx_req.txt: paste the model's directive block there first.");
        process.exit(1);
    }
    const prepared = await prepareFulfillment(fs.readFileSync(REQ_FILE, "utf8"), { cache: true });
    if (!prepared.text) {
        console.error("No READ, OUTLINE, GREP, or TRACE directives found in tmp/ctx_req.txt.");
        process.exit(1);
    }
    fs.mkdirSync(path.dirname(RES_FILE), { recursive: true });
    const tempFile = `${RES_FILE}.tmp-${process.pid}`;
    fs.writeFileSync(tempFile, prepared.text, "utf8");
    fs.renameSync(tempFile, RES_FILE);
    prepared.commit();
    console.log(`Wrote tmp/ctx_res.txt (${prepared.text.split("\n")[0]})`);
}
