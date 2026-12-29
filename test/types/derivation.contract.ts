import {
  buildAlignedDerivation,
  buildAlignedDerivationWithAnalysis,
  buildTempConversionExpr
} from "@core/knowledge/derivation.js";
import type { AlignedDerivationResult } from "@core/knowledge/derivation.js";
import type { ProblemStep, ProblemSystem } from "@core/problem/problem_types.js";

const step: ProblemStep = { targetVar: "x" };
const system: ProblemSystem = {};
const rendered: string = buildAlignedDerivation(step, system);
const analyzed: AlignedDerivationResult = buildAlignedDerivationWithAnalysis(step, system);
const conversion: string = buildTempConversionExpr(32, "degF", "degC", "temperature");
void [rendered, analyzed, conversion];
