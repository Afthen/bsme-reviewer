/**
 * GRAPH and TOPIC commands.
 * TOPIC inspects the complete equation inventory; GRAPH inspects its solver projection.
 */
import { solveDAG, canSolveTarget } from "@core/knowledge/graph_solver.js";
import { withSeededRandom } from "@test/matrix_helpers.js";
import { findTopic, getTopics } from "@scripts/lib/ctx_topics.js";
import { formatResult } from "@scripts/lib/ctx_output.js";
export async function handleGraph(arg, { remaining }) {
    const topics = await getTopics();
    const parts = arg.trim().split(/\s+/);
    const topicId = parts[0];
    const topic = findTopic(topics, topicId);
    if (!topic) {
        return { text: `[ERROR: Unknown topic "${topicId}". Available: ${topics.map((t) => t.id).join(", ")}]\n`, lines: 1 };
    }
    const opts = {};
    for (let i = 1; i < parts.length; i++) {
        const eq = parts[i].indexOf("=");
        if (eq > 0)
            opts[parts[i].slice(0, eq).toLowerCase()] = parts[i].slice(eq + 1);
    }
    const sys = opts.sys === "US" ? "US" : "SI";
    const seed = opts.seed ? Number(opts.seed) : 1;
    const S = withSeededRandom(seed, () => topic.createSystem({ sys }));
    const lines = [];
    lines.push(`Topic: ${topic.id} (System: ${sys})`);
    lines.push(`Variables: ${Object.keys(topic.varsDb).length} | Relations: ${topic.solverRelations.length}`);
    if (!opts.givens) {
        lines.push("\n--- Bipartite Graph Summary ---");
        for (const rel of topic.solverRelations) {
            const activeVariant = rel.variants?.[sys] || null;
            const nodes = activeVariant?.nodes || rel.nodes || [];
            const formula = activeVariant?.baseFormula || rel.baseFormula || "";
            lines.push(`${rel.id}: [${nodes.join(", ")}]  formula: ${formula}`);
        }
        return formatResult(`GRAPH: ${topic.id}`, lines, remaining);
    }
    const givens = opts.givens.split(",").map((s) => s.trim()).filter(Boolean);
    lines.push(`Givens: [${givens.join(", ")}]`);
    if (opts.target) {
        const reachable = canSolveTarget(givens, opts.target, topic.solverRelations, S, topic.varsDb);
        lines.push(`Target: ${opts.target} -> Reachable: ${reachable ? "YES" : "NO"}`);
    }
    const steps = solveDAG(givens, S, topic.solverRelations, topic.varsDb);
    lines.push(`\nUnrolled Solution Path (${steps.length} steps):`);
    if (!steps.length) {
        lines.push("  (no relations fired from the provided givens)");
    }
    else {
        for (let i = 0; i < steps.length; i++) {
            const st = steps[i];
            const parents = st.parentIndices?.length ? `parents: [${st.parentIndices.join(", ")}]` : "root givens";
            lines.push(`  Step ${i + 1}: ${st.targetVar} via ${st.eqId} (${st.rhsExpr}) [${parents}]`);
        }
    }
    return formatResult(`GRAPH: ${topic.id} givens=${givens.join(",")}`, lines, remaining);
}
// ============================================================================
// 2. TOPIC: One-Page Slice Overview
// ============================================================================
export async function handleTopic(arg, { remaining }) {
    const topics = await getTopics();
    const topic = findTopic(topics, arg);
    if (!topic) {
        return { text: `[ERROR: Unknown topic "${arg}". Available: ${topics.map((t) => t.id).join(", ")}]\n`, lines: 1 };
    }
    const lines = [];
    lines.push(`Topic: ${topic.id} (Category: ${topic.category || "n/a"}, Title: ${topic.title || "n/a"})`);
    lines.push("\n--- Variables (varsDb) ---");
    for (const [key, v] of Object.entries(topic.varsDb)) {
        const sym = v.symbol || key;
        const dim = v.dimension || "dimless";
        const u = v.unit || "dimless";
        lines.push(`  ${key.padEnd(14)} sym: ${sym.padEnd(12)} dim: ${dim.padEnd(20)} unit: ${u}`);
    }
    lines.push("\n--- Equation Inventory ---");
    const solverIds = new Set(topic.solverRelations.map(equation => equation.id));
    for (const equation of topic.equations) {
        const capability = solverIds.has(equation.id) ? "solver" : "derivation-only";
        const mastery = equation.mastery === false ? "not mastery material" : "mastery material";
        const derivation = equation.derivation
            ? ` [derivation nodes: ${(equation.derivation.nodes || equation.derivation.steps || []).length}]`
            : "";
        const required = equation.requiredUnits
            ? ` [requiredUnits: ${JSON.stringify(equation.requiredUnits)}]`
            : "";
        const variants = equation.variants
            ? ` [variants: ${Object.keys(equation.variants).join(",")}]`
            : "";
        lines.push(`  ${equation.id.padEnd(38)} [${capability}; ${mastery}] ${equation.canonicalTex || equation.baseFormula || ""}${derivation}${required}${variants}`);
    }
    lines.push(`Solver projection: ${topic.solverRelations.length} of ${topic.equations.length} equations`);
    try {
        const si = topic.createSystem({ sys: "SI" });
        const us = topic.createSystem({ sys: "US" });
        const missingSI = Object.keys(topic.varsDb).filter((k) => si[k] === undefined && !topic.varsDb[k].isAbstract);
        const missingUS = Object.keys(topic.varsDb).filter((k) => us[k] === undefined && !topic.varsDb[k].isAbstract);
        lines.push("\n--- Contract Status ---");
        lines.push(`  createSystem(SI): ${missingSI.length === 0 ? "OK" : `Missing keys: ${missingSI.join(", ")}`}`);
        lines.push(`  createSystem(US): ${missingUS.length === 0 ? "OK" : `Missing keys: ${missingUS.join(", ")}`}`);
    }
    catch (e) {
        lines.push(`\n--- Contract Error: ${e.message} ---`);
    }
    return formatResult(`TOPIC: ${topic.id}`, lines, remaining);
}
// ============================================================================
