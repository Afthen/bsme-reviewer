import type { MathAst } from "@cas/ast.js";
import type { VariableDatabase } from "@cas/algebra.js";
import type { MaterialTopic } from "@mastery/material.js";
import type { EquationEntityLike } from "@core/knowledge/equation.js";
import type { DerivationDefinition, DerivationEdge, DerivationNode, UnitMap } from "@core/knowledge/relation_builder.js";

export interface ProblemSystem extends Record<string, unknown> {
  readonly sys?: string;
  readonly _u?: Readonly<Record<string, string>>;
}

export interface ProblemStep extends Omit<Partial<EquationEntityLike>, "derivation" | "nodes"> {
  readonly id?: string;
  readonly eqId?: string;
  readonly masteryId?: string;
  readonly targetVar: string;
  readonly stepIdx?: number;
  readonly expectedVal?: unknown;
  readonly parentIndices?: readonly number[];
  readonly inputVars?: readonly string[];
  readonly rhsExpr?: string;
  readonly equationTex?: string;
  readonly nodes?: readonly string[];
  readonly requiredUnits?: UnitMap | null;
  readonly unitContract?: { readonly strict?: boolean; readonly units?: UnitMap };
  readonly baseFormula?: string;
  readonly formula?: string;
  readonly canonicalTex?: string;
  readonly derivation?: DerivationDefinition | null;
  readonly principle?: string | null;
  readonly application?: string | null;
  readonly [key: string]: unknown;
}

export interface GeneratedProblem extends Record<string, unknown> {
  readonly topicId: string;
  readonly statement: string;
  readonly solution: ProblemStep[];
  solutionSteps?: ProblemStep[];
  readonly equations: readonly EquationEntityLike[];
  readonly solverRelations: readonly EquationEntityLike[];
  readonly system: ProblemSystem;
  readonly varsDb: VariableDatabase;
  readonly givens: readonly string[];
  readonly targets?: readonly string[];
  readonly goalVar?: string;
  readonly quickAnswer?: boolean;
  readonly problemCode?: string;
  readonly omittedStatementConstants?: readonly string[];
}

export type ProblemTopic = Pick<MaterialTopic, "id"> & Partial<MaterialTopic>;

export interface ProblemStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface PersistedProblem extends Omit<GeneratedProblem, "varsDb" | "givens"> {
  readonly varsDb?: VariableDatabase;
  readonly givens?: readonly string[];
}

export interface ProblemSession {
  readonly version: 3;
  readonly topicId: string;
  readonly problem: PersistedProblem;
}

export interface ProblemMeasurementTarget {
  _measurementProblemId?: string;
  readonly [key: string]: unknown;
}

export interface EquationPathInput {
  readonly givens?: readonly string[];
  readonly targets?: readonly string[] | string;
  readonly selectedEquationIds?: readonly string[];
  readonly relations?: readonly EquationEntityLike[];
  readonly systemMode?: string | null;
  readonly varsDb?: VariableDatabase;
}

export interface EquationPathStep {
  readonly equationId: string;
  readonly masteryId: string;
  readonly targetVar: string;
  readonly inputVars: string[];
}

export type EquationPathResult =
  | {
      readonly status: "invalid-input" | "invalid-relations" | "invalid";
      readonly valid: false;
      readonly complete: false;
      readonly reason: string;
      readonly [key: string]: unknown;
    }
  | {
      readonly status: "incomplete";
      readonly valid: false;
      readonly complete: false;
      readonly reason: "target_unreachable";
      readonly missingTargets: string[];
      readonly knownVariables: string[];
      readonly steps: EquationPathStep[];
    }
  | {
      readonly status: "complete";
      readonly valid: true;
      readonly complete: true;
      readonly reason: null;
      readonly knownVariables: string[];
      readonly steps: EquationPathStep[];
      readonly contributingEquationIds: string[];
      readonly contributingMasteryIds: string[];
    };

export interface EquationSelectionFrontier {
  readonly validPrefix: boolean;
  readonly targetReachable: boolean;
  readonly knownVariables: string[];
  readonly requiredVariables: string[];
  readonly availableEquationIds: string[];
  readonly lockedReasons: Record<string, string>;
}

export type EquationSelectionAssessment =
  | {
      readonly valid: false;
      readonly reason: string;
      readonly equationId?: string;
      readonly targetVar?: string;
      readonly [key: string]: unknown;
    }
  | {
      readonly valid: true;
      readonly reason: null;
      readonly equationId: string;
      readonly targetVar: string;
      readonly inputVariables: string[];
      readonly knownVariables: string[];
      readonly path: EquationPathResult;
    };

export interface EquationSelectionExercise {
  readonly topicId: string;
  readonly systemMode: string | null;
  readonly givens: string[];
  readonly targets: string[];
  readonly relations: EquationEntityLike[];
  readonly varsDb: VariableDatabase;
}

export interface LearnerAvailableDerivationInput {
  readonly step?: ProblemStep | null;
  readonly knownVariables?: Iterable<string>;
  readonly relations?: readonly EquationEntityLike[];
  readonly varsDb?: VariableDatabase;
  readonly system?: ProblemSystem;
  readonly excludedConversionFactors?: readonly number[];
  readonly excludedEquationIds?: readonly string[];
}

export interface LearnerDerivation extends ProblemStep {
  readonly nodes: readonly string[];
  readonly id: string;
  readonly eqId: string;
  readonly masteryId: string;
  readonly rhsExpr: string;
  readonly equationTex: string;
  readonly conversionScalars: number[];
  readonly _usesOriginalEquation: boolean;
}

export interface SolutionDerivationInput {
  readonly step?: ProblemStep | null;
  readonly derivation?: DerivationDefinition | null;
  readonly equations?: readonly EquationEntityLike[];
  readonly relations?: readonly EquationEntityLike[];
  readonly system?: ProblemSystem;
  readonly varsDb?: VariableDatabase;
  readonly knownVariables?: readonly string[] | ReadonlySet<string>;
}

export interface SolutionDerivationLayers {
  readonly principleTex: string;
  readonly principleDescription: string;
  readonly applicationTex: string;
  readonly applicationDescription: string;
  readonly applicationFormula: string;
  readonly instanceStep: ProblemStep;
}

export interface ComposedEquationParts {
  readonly lhs: MathAst;
  readonly rhs: MathAst;
  readonly outputVar: string;
}

export interface ComposedEquation {
  readonly lhs: MathAst;
  readonly rhs: MathAst;
  readonly outputVar: string;
}

export interface DerivationGraph {
  readonly nodes: readonly DerivationNode[];
  readonly edges: readonly DerivationEdge[];
}

export interface DerivationProducer {
  readonly equationId: string;
  readonly outputVariable: string;
  readonly inputVariables: string[];
  readonly depth: number;
}

export interface DerivationTrace {
  readonly reachable: boolean;
  readonly producerKeys: Set<string>;
  readonly requiredVariables: Set<string>;
}
