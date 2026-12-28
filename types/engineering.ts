import type { PhysicalDomain } from "../src/core/physical-domain.js";
export type { PhysicalDomain } from "../src/core/physical-domain.js";

/**
 * Strict, runtime-independent contracts for BSME engineering domain data.
 * These formalize the semantic boundaries already enforced by the JS engines.
 */
export type DimensionVector = Readonly<Record<string, number>>;
export type UnitQuantityKind =
  | "linear" | "absolute-temperature" | "temperature-interval"
  | "angular-displacement" | "cycle-count" | "cyclic-frequency"
  | "angular-frequency" | "radioactive-activity" | "absorbed-dose"
  | "dose-equivalent" | "catalytic-activity" | "tooth-count";

export type EngineeringQuantityKind = "power" | "torque" | "energy" | "thermal-energy" | "efficiency";

export interface UnitReference {
  readonly symbol: string;
  readonly unitQuantityKind: UnitQuantityKind;
  readonly dimension: DimensionVector;
}

export interface StatementCollection {
  readonly id: string;
  readonly index: number;
  readonly columnId: string;
  readonly title: string;
  readonly rowLabel: string;
  readonly columnLabel: string;
  readonly columnOrder: number;
  readonly rowName?: string;
}

export interface VariableMetadata {
  readonly name: string;
  readonly symbol: string;
  readonly unit: string;
  readonly dimension: DimensionVector;
  readonly unitQuantityKind?: UnitQuantityKind;
  readonly domain?: PhysicalDomain;
  readonly isAbstract?: boolean;
  readonly statementCollection?: StatementCollection;
}

export interface StrictUnitContract {
  readonly strict: true;
  readonly units: Readonly<Record<string, string>>;
}

export interface DerivationStep {
  readonly id: string;
  readonly equationId: string;
  readonly explanation?: string;
}

export interface DerivationReference {
  readonly id: string;
  readonly source?: string;
  readonly steps?: readonly DerivationStep[];
}

export interface EquationDefinition {
  readonly id: string;
  readonly name: string;
  readonly canonicalTex: string;
  readonly kind?: string;
  readonly mastery?: boolean;
  readonly solverCapable: boolean;
  readonly classification?: "universal" | "contextual" | "empirical";
  readonly unitContract?: StrictUnitContract;
  readonly derivation?: DerivationReference;
  readonly provenance?: string;
}

export interface LinearConstraintTerm {
  readonly variable: string;
  readonly coefficient: number;
}

export interface LinearPhysicalConstraint {
  readonly terms: readonly [LinearConstraintTerm, LinearConstraintTerm, ...LinearConstraintTerm[]];
  readonly equals?: number;
}

export interface VariablePhysicalConstraint {
  readonly variable: string;
  readonly domain: PhysicalDomain;
}

export type PhysicalConstraint = LinearPhysicalConstraint | VariablePhysicalConstraint;
export type SolverAdmissionStatus = "admitted" | "rejected" | "unknown";

export interface SolverAdmission {
  readonly status: SolverAdmissionStatus;
  readonly equationId: string;
  readonly reasons: readonly string[];
}

export interface TopicVariableDefinition {
  readonly name?: string;
  readonly symbol?: string;
  readonly dimension?: string;
  readonly unit?: string;
  /** Engineering quantity concept (e.g. power or torque), distinct from unit-registry semantics. */
  readonly engineeringQuantityKind?: EngineeringQuantityKind;
  /** Optional assertion about affine/angular unit behavior; the unit registry remains authoritative. */
  readonly unitQuantityKind?: UnitQuantityKind;
  readonly engineeringConceptId?: string;
  readonly semanticRole?: string;
  readonly boundaryId?: string;
  readonly domain?: Readonly<{ min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean; integer?: boolean }>;
  readonly aliases?: readonly string[];
  readonly nameAliases?: readonly string[];
  readonly symbolAliases?: readonly string[];
  readonly baseVar?: string;
  readonly isAbstract?: boolean;
  readonly isInteger?: boolean;
  readonly isConstant?: boolean;
  readonly typical?: readonly [number, number];
  readonly goalEligibility?: "never" | "sampled-only";
  readonly [key: string]: unknown;
}
