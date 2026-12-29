/**
 * PROBLEM-STEPS command: generate a complete student-facing solution narrative.
 */
import { fmtSigFig } from "../../src/core/physics/dimensions.js";
import { generateProblem } from "../../src/core/problem/problem_gen.js";
import { withSeededRandom } from "../../test/matrix_helpers.js";
import { findTopic, getTopics } from "./ctx_topics.js";
import { formatResult } from "./ctx_output.js";
export async function handleProblemSteps(arg, { remaining }) {
    const parts = arg.trim().split(/\s+/);
    const topicId = parts[0];
    let mode = null;
    let seed = 1;
    for (let i = 1; i < parts.length; i++) {
        if (/^sys=(SI|US|MIXED)$/i.test(parts[i]))
            mode = parts[i].slice(4).toUpperCase();
        else if (/^seed=(\d+)$/i.test(parts[i]))
            seed = Number(parts[i].slice(5));
    }
    const topics = await getTopics();
    const topic = findTopic(topics, topicId);
    if (!topic)
        return { text: `[ERROR: Unknown topic "${topicId}"]\n`, lines: 1 };
    const lines = [];
    try {
        const prob = withSeededRandom(seed, () => generateProblem(topic, () => 0, { mode }));
        const sol = prob.solution || [];
        const active = sol.filter(s => !s.isFaded);
        const deliverable = active[active.length - 1]?.targetVar || sol[sol.length - 1]?.targetVar;
        lines.push(`Problem Deliverable: ${deliverable || "none"} (Topic: ${topic.id}, System: ${prob.system?.sys || mode || "random"})`);
        const givenText = (prob.givens || []).map(k => {
            const val = prob.system?.[k];
            const u = prob.system?._u?.[k] || topic.varsDb[k]?.unit || "";
            const uStr = u && u !== "dimless" && u !== "ratio" ? ` ${u}` : "";
            return `${k} = ${typeof val === "number" ? fmtSigFig(val, 6) : val}${uStr}`;
        });
        lines.push(`Givens: ${givenText.join(", ")}`);
        lines.push(`\nSteps Sequence (${sol.length} total):`);
        sol.forEach((st, idx) => {
            const status = st.isFaded ? "[FADED / HIDDEN]" : "[ACTIVE / VISIBLE]";
            const u = prob.system?._u?.[st.targetVar] || topic.varsDb[st.targetVar]?.unit || "";
            const uStr = u && u !== "dimless" && u !== "ratio" ? ` ${u}` : "";
            lines.push(`  Step ${idx + 1} ${status}: Solve for ${st.targetVar} via ${st.eqId || st.id}`);
            lines.push(`    Formula: ${st.baseFormula || st.rhsExpr}`);
            lines.push(`    Expected: ${fmtSigFig(st.expectedVal, 6)}${uStr}`);
        });
    }
    catch (e) {
        lines.push(`[Problem generation error: ${e.message}]`);
    }
    return formatResult(`PROBLEM-STEPS: ${topic.id}`, lines, remaining);
}
// ============================================================================
