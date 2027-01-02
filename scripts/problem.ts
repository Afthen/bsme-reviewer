import { loadTopic } from "@topics/index.js";
import { replayProblemFromCode } from "@core/problem/problem_replay.js";
import type { ReplayTopic } from "@core/problem/problem_replay.js";
import { decodeReplaySeed, extractProblemCode } from "@core/problem/problem_code.js";
import { fmtSigFig } from "@core/physics/dimensions.js";

function stripHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function runProblemCli(args: readonly string[]): Promise<number> {
  const input = args.join(" ").trim();
  if (!input) {
    console.error("Usage: npm run problem -- <code or link>");
    return 1;
  }
  try {
    const { code, problem, versionNote } = await replayProblemFromCode(
      input,
      async id => (await loadTopic(id)) as ReplayTopic | null
    );
    if (versionNote) console.log(versionNote);
    console.log(`Problem code: ${input.trim()}`);
    console.log(`Topic: ${problem.topicId}`);
    console.log(`Title: ${problem.title}`);
    console.log(`Unit system: ${problem.system.sys || code.unitSystem}`);
    console.log(`Generator version: ${code.version}`);
    const decoded = extractProblemCode(input);
    const payload = decoded ? decodeReplaySeed(decoded.seed) : null;
    console.log("Seed data");
    console.log(`  original seed: ${payload?.originalSeed ?? code.seed}`);
    console.log(`  draw offset: ${payload?.drawOffset ?? 0}`);
    if (payload?.generationProfile) {
      console.log(`  generation profile: ${JSON.stringify(payload.generationProfile)}`);
    }
    if (payload?.plan) {
      console.log(`  goal: ${payload.plan.goalVar}`);
      console.log(`  target equation: ${payload.plan.targetEqId}`);
      console.log(`  givens: ${payload.plan.givens.join(", ")}`);
      console.log(`  distractors: ${payload.plan.distractors.join(", ") || "none"}`);
      console.log(`  faded equations: ${payload.plan.fadedEqIds.join(", ") || "none"}`);
    }
    console.log("\nStatement");
    console.log(stripHtml(problem.statement));
    console.log("\nGivens");
    for (const key of problem.givens ?? []) {
      const meta = problem.varsDb?.[key] || {};
      const unit = problem.system?._u?.[key] || meta.unit || "";
      const unitText = unit && unit !== "dimless" && unit !== "ratio" ? ` ${unit}` : "";
      const value = problem.system?.[key];
      const shown = typeof value === "number" ? fmtSigFig(value, 6) : String(value ?? "");
      console.log(`  ${key} = ${shown}${unitText}`);
    }
    console.log("\nSteps");
    for (const [index, step] of (problem.solution ?? []).entries()) {
      const unit = problem.system?._u?.[step.targetVar] || problem.varsDb?.[step.targetVar]?.unit || "";
      const unitText = unit && unit !== "dimless" && unit !== "ratio" ? ` ${unit}` : "";
      const formula = step.baseFormula || step.rhsExpr || "";
      console.log(`  ${index + 1}. ${step.targetVar} = ${fmtSigFig(step.expectedVal, 6)}${unitText}${step.isFaded ? " [faded]" : ""}`);
      console.log(`     ${formula}`);
    }
    const answer = problem.solution?.at(-1);
    if (answer) {
      const unit = problem.system?._u?.[answer.targetVar] || problem.varsDb?.[answer.targetVar]?.unit || "";
      const unitText = unit && unit !== "dimless" && unit !== "ratio" ? ` ${unit}` : "";
      console.log("\nAnswer");
      console.log(`  ${answer.targetVar} = ${fmtSigFig(answer.expectedVal, 6)}${unitText}`);
    }
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (process.argv[1]?.endsWith("problem.ts") || process.argv[1]?.endsWith("problem.js")) {
  runProblemCli(process.argv.slice(2)).then(code => { process.exitCode = code; });
}
