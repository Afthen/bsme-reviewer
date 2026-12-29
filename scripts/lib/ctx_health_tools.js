/**
 * HYGIENE and FAILURES commands.
 * Both report on cross-topic correctness and validation evidence.
 */
import { hasPointTempInCompound } from "../../src/cas/units/index.js";
import { fmtSigFig } from "../../src/core/physics/dimensions.js";
import { runMatrixForTopicIds } from "../../test/matrix_worker.js";
import { findTopic, getTopics } from "./ctx_topics.js";
import { clip, formatResult } from "./ctx_output.js";
export async function handleHygiene(arg, { remaining }) {
    const topics = await getTopics();
    const filterTopic = arg.trim() && arg.trim() !== "all" ? findTopic(topics, arg.trim()) : null;
    const targetTopics = filterTopic ? [filterTopic] : topics;
    const lines = [];
    lines.push(`Auditing hygiene for ${targetTopics.length} topic(s)...`);
    let totalIssues = 0;
    for (const topic of targetTopics) {
        const topicIssues = [];
        const usedVars = new Set();
        for (const equation of topic.equations) {
            const variants = Object.values(equation.variants || {});
            const notationSources = [
                equation.canonicalTex,
                equation.baseFormula,
                ...variants.flatMap(variant => [variant.canonicalTex, variant.baseFormula])
            ];
            if (notationSources.some(source => typeof source === "string" &&
                (source.includes("\\circ") || source.includes("^\\circ") || source.includes("^{\\circ}")))) {
                topicIssues.push(`Forbidden \\\\circ or ^\\\\circ in equation '${equation.id}'; use native '°'`);
            }
            // HYGIENE audits the canonical inventory, not a separately maintained relation list.
            for (const key of equation.nodes || [])
                usedVars.add(key);
            for (const variant of variants) {
                for (const key of variant.nodes || [])
                    usedVars.add(key);
            }
        }
        for (const [key, v] of Object.entries(topic.varsDb)) {
            if (v.unit && hasPointTempInCompound(v.unit, v.dimension)) {
                topicIssues.push(`Compound unit for '${key}' ("${v.unit}") must use explicit Δ temperature atoms`);
            }
        }
        const generatedVars = new Set();
        try {
            const si = topic.createSystem({ sys: "SI" });
            const us = topic.createSystem({ sys: "US" });
            Object.keys(si).forEach(key => generatedVars.add(key));
            Object.keys(us).forEach(key => generatedVars.add(key));
            for (const k of Object.keys(topic.varsDb)) {
                if (!topic.varsDb[k].isAbstract) {
                    if (si[k] === undefined)
                        topicIssues.push(`createSystem(SI) missing value for '${k}'`);
                    if (us[k] === undefined)
                        topicIssues.push(`createSystem(US) missing value for '${k}'`);
                }
            }
        }
        catch (e) {
            topicIssues.push(`createSystem threw: ${e.message}`);
        }
        for (const [key, variable] of Object.entries(topic.varsDb)) {
            if (!usedVars.has(key) && !generatedVars.has(key) && !variable.isAbstract) {
                topicIssues.push(`Orphan variable declared in varsDb but unused in equations or system: '${key}'`);
            }
        }
        if (topicIssues.length > 0) {
            lines.push(`\n[${topic.id}] (${topicIssues.length} issues):`);
            for (const iss of topicIssues)
                lines.push(`  - ${iss}`);
            totalIssues += topicIssues.length;
        }
    }
    if (totalIssues === 0) {
        lines.push("\nHygiene Status: ALL CLEAN (0 schema orphans, 0 degree symbol violations, contracts OK).");
    }
    else {
        lines.push(`\nHygiene Status: FAILED with ${totalIssues} issue(s).`);
    }
    return formatResult(`HYGIENE: ${filterTopic ? filterTopic.id : "all"}`, lines, remaining);
}
// ============================================================================
// 7. FAILURES: Derivation Matrix Failure Clustering
// ============================================================================
/** Formats runMatrixForTopicIds() output: clusters by (layer, relation, target); the smallest restate is the example. */
export function summarizeMatrixFailures(failures, cases, topicCount) {
    const lines = [`Completed: ${cases} matrix cases checked across ${topicCount} topic(s).`];
    if (failures.length === 0) {
        lines.push("Matrix Status: ALL CLEAN (0 failures).");
        return lines;
    }
    const clusters = new Map();
    for (const f of failures) {
        const key = `${f.layer} | ${f.where.split(" {")[0].replace(/ seed=\d+$/, "")}`;
        const c = clusters.get(key) || { n: 0, example: f };
        c.n++;
        if ((f.changed ?? Infinity) < (c.example.changed ?? Infinity))
            c.example = f;
        clusters.set(key, c);
    }
    const byLayer = {};
    for (const f of failures)
        byLayer[f.layer] = (byLayer[f.layer] || 0) + 1;
    const ranked = [...clusters].sort((a, b) => b[1].n - a[1].n);
    const MAX_CLUSTERS = 20;
    lines.push(`Matrix Status: ${failures.length} failures found across ${clusters.size} cluster(s):`);
    lines.push(`  By layer: ${Object.entries(byLayer).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    for (const [key, { n, example }] of ranked.slice(0, MAX_CLUSTERS)) {
        lines.push(`  [${n} cases] ${key}`);
        lines.push(`    e.g. ${clip(example.where, 400)}`);
        lines.push(`    ${clip(example.msg.split(" (")[0])}`);
        const m = /evaluates to ([-+\d.eE]+), boxed is ([-+\d.eE]+)/.exec(example.msg);
        const ratio = m ? Number(m[2]) / Number(m[1]) : NaN;
        if (Number.isFinite(ratio))
            lines.push(`    boxed/derivation = ${fmtSigFig(ratio, 6)}`);
    }
    if (ranked.length > MAX_CLUSTERS)
        lines.push(`  ... ${ranked.length - MAX_CLUSTERS} more cluster(s)`);
    return lines;
}
export async function handleFailures(arg, { remaining }) {
    const topics = await getTopics();
    const wanted = arg.trim();
    const filterTopic = wanted ? findTopic(topics, wanted) : null;
    if (wanted && !filterTopic) {
        return { text: `[ERROR: Unknown topic "${wanted}". Available: ${topics.map((t) => t.id).join(", ")}]\n`, lines: 1 };
    }
    const ids = (filterTopic ? [filterTopic] : topics).map((t) => t.id);
    const { failures, cases } = await runMatrixForTopicIds(ids);
    const lines = [`Scanning derivation matrix for ${ids.length} topic(s)...`, ...summarizeMatrixFailures(failures, cases, ids.length)];
    return formatResult(`FAILURES: ${filterTopic ? filterTopic.id : "all"}`, lines, remaining, 120);
}
