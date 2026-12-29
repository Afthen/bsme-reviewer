import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { buildProblemStatementDocument, renderProblemStatementDocument } from "../../src/core/problem/problem_statement.js";
import { generateProblem, projectSolutionPathForStatement } from "../../src/core/problem/problem_gen.js";
import { withSeededRandom } from "../../test/matrix_helpers.js";
import { loadTopic } from "../../src/topics/index.js";
const topicIds = [
    "shafting_rigidity_deflection",
    "hvac_air_properties",
    "powerplant_design_diesel_cycle",
    "powerplant_design_solar_photovoltaic",
    "powerplant_design_actual_brayton"
];
const seeds = [1, 2];
const sections = [
    "# Seeded semantic statement review corpus",
    "",
    "Review each generated exposition for engineering accuracy, clarity, redundancy, goal-answer isolation, unit identity, and accessible structure.",
    ""
];
for (const topicId of topicIds) {
    const topic = await loadTopic(topicId);
    if (!topic)
        throw new Error(`Missing corpus topic: ${topicId}`);
    for (const seed of seeds) {
        const problem = withSeededRandom(seed, () => generateProblem(topic, () => 0, { mode: "SI", statementSeed: seed, generationProfile: { disableFading: true } }));
        const visibleGoals = problem.solution
            .filter(step => step.isFaded !== true)
            .map(step => step.targetVar);
        const document = buildProblemStatementDocument(problem.givens, visibleGoals, problem.system, problem.varsDb, topic, Object.freeze({
            selectedPath: projectSolutionPathForStatement(problem.solution),
            seed
        }));
        const html = renderProblemStatementDocument(document);
        const plain = html
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/\s+/g, " ")
            .trim();
        if (!document.statementIR.validation.valid) {
            throw new Error(`${topicId} seed ${seed} produced invalid semantic IR: ${JSON.stringify(document.statementIR.validation)}`);
        }
        sections.push(`## ${topicId} — seed ${seed}`, "");
        sections.push(`- Semantic layout: ${document.statementComposition?.layoutId ?? "unspecified"}`);
        sections.push(`- Givens: ${problem.givens.length}; visible goals: ${visibleGoals.length}; semantic facts: ${document.statementIR.facts.length}`);
        sections.push(`- Validation: ${JSON.stringify(document.statementIR.validation)}`, "");
        sections.push(plain, "", "<details><summary>Rendered semantic HTML</summary>", "", "```html", html, "```", "", "</details>", "");
    }
}
const outputPath = "tmp/statement-review-corpus.md";
mkdirSync(dirname(outputPath), { recursive: true });
const report = sections.join("\n");
writeFileSync(outputPath, report);
process.stdout.write(report + "\n");
process.stdout.write(`\\nWrote ${outputPath} (${topicIds.length * seeds.length} cases).\\n`);
