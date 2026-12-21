import type { VariableDatabase } from "../cas/algebra.js";
import type { EquationEntityLike } from "./equation.js";
import type { ProblemStep, ProblemSystem } from "./problem_types.js";

export interface AlignedDerivationResult {
  readonly tex: string;
  readonly conversionScalars?: number[];
  readonly [key: string]: unknown;
}

export function buildAlignedDerivationWithAnalysis(
  step: ProblemStep,
  system?: ProblemSystem,
  allSteps?: readonly ProblemStep[],
  varsDb?: VariableDatabase,
  relations?: readonly EquationEntityLike[],
  answeredVariables?: ReadonlySet<string>,
  givens?: readonly string[],
  overrides?: Readonly<Record<string, number>>
): AlignedDerivationResult;
