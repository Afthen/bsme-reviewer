import type { MaterialEquation, MaterialTopic } from "./material.js";

export type WorkVector = Record<string, number>;
export type JsonRecord = Record<string, unknown>;

export interface UnitConversionContext {
  readonly equationId: string;
  readonly targetVar: string;
  readonly targetUnit: string;
  readonly systemMode: string;
  readonly unitFrame: Readonly<Record<string, string>>;
}

export interface UnitConversionFlagInput {
  readonly id: string;
  readonly factorIndex: number;
  readonly factorValue: number;
  readonly context: UnitConversionContext;
}

export interface UnitConversionFlag extends UnitConversionFlagInput {
  readonly active: boolean;
  readonly updatedAt: number;
  readonly deviceId: string;
}

export interface UnitConversionFlags {
  readonly version: 1;
  readonly flags: Record<string, UnitConversionFlag>;
}

export type MeasurementSource =
  | "direct-numerical"
  | "answer-reveal"
  | "inferred-prerequisite"
  | "equation-selection";

export interface MeasurementCounters {
  attempts: number;
  correct?: number;
  incorrect?: number;
  partial?: number;
  revealed?: number;
}

export interface MeasurementMetadata {
  sources: Record<MeasurementSource, MeasurementCounters>;
  diagnostics: Record<string, number>;
}

export interface MasteryEvidenceRecord {
  successes: number;
  failures: number;
  attempts: number;
  partialAttempts: number;
  equationSelectionAttempts?: number;
  equationSelectionSuccesses?: number;
  equationSelectionFailures?: number;
  processedEventIds?: string[];
  measurement?: MeasurementMetadata;
  lastWorkVector: WorkVector;
  lastWork?: number;
}

export interface MasteryShard {
  revision: number;
  records: Record<string, MasteryEvidenceRecord>;
}

export type MasteryReplicaMap = Record<string, MasteryShard>;

export interface McqAttemptProvenance {
  readonly mode: "study" | "exam";
  readonly inAppAssistance: "none" | "hint" | "scaffold" | "answer-reveal" | "unknown";
  readonly retrievalTiming: "unclassified" | "immediate" | "delayed";
  readonly assessmentIntegrity: "unvalidated";
  readonly scoringBasis: "authored-key";
}

export interface McqEventProvenanceView {
  readonly mode: "study" | "exam" | "unknown";
  readonly inAppAssistance: "none" | "hint" | "scaffold" | "answer-reveal" | "unknown";
  readonly retrievalTiming: "unclassified" | "immediate" | "delayed" | "unknown";
  readonly assessmentIntegrity: "unvalidated" | "unknown";
  readonly scoringBasis: "authored-key" | "unknown";
}

export interface McqEvent {
  id: string;
  success: boolean;
  timestamp: number;
  deviceId?: string;
  revision?: number;
  causal?: WorkVector;
  externalEventId?: string;
  /** Absent on historical events; absence means unknown, never independent. */
  provenance?: McqAttemptProvenance;
}

export interface McqQuestionRecord {
  seenBase?: number;
  events: McqEvent[];
}

export interface McqShard {
  revision: number;
  questions: Record<string, McqQuestionRecord>;
}

export type McqReplicaMap = Record<string, McqShard>;

export interface UnitConversionEvent {
  id: string;
  deviceId: string;
  revision: number;
  causal: WorkVector;
  externalEventId: string;
  success: boolean;
  timestamp: number;
}

export interface UnitConversionSkillRecord {
  events: UnitConversionEvent[];
}

export interface UnitConversionShard {
  revision: number;
  skills: Record<string, UnitConversionSkillRecord>;
}

export type UnitConversionReplicaMap = Record<string, UnitConversionShard>;

export interface UnitConversionMasteryRecord {
  attempts: number;
  successes: number;
  failures: number;
  mastery: number;
  lastAttemptAt: number;
}

export interface McqMasteryRecord {
  attempts: boolean[];
  seen: number;
}

export type McqMasteryStore = Record<string, McqMasteryRecord>;

export interface MasteryStateRecord {
  successes: number;
  failures: number;
  attempts: number;
  partialAttempts: number;
  lastWork: number;
}

export type MasteryState = Record<string, MasteryStateRecord>;

export interface LegacyMasteryRecord {
  attempts?: unknown;
  successes?: number;
  failures?: number;
  lastWork?: number;
  [key: string]: unknown;
}

export type LegacyMasteryStore = Record<string, LegacyMasteryRecord>;

export interface LegacyV4Record {
  successes: number;
  failures: number;
  attempts: number;
  partialAttempts: number;
  lastWork: number;
}

export interface LegacyV4Import {
  readonly newState: Record<string, LegacyV4Record>;
  readonly masteryWork: number;
  readonly mcqMastery: McqMasteryStore | null;
}

export type MergeResult<T> =
  | { readonly success: true; readonly value: T }
  | { readonly success: false; readonly reason: string };

export type UnitConversionAttemptResult =
  | false
  | { readonly success: true; readonly duplicate: true }
  | { readonly success: true; readonly duplicate: false; readonly event: UnitConversionEvent };

export interface MasteryPayloadExtras {
  readonly deviceId?: string;
  readonly masteryReplicas?: MasteryReplicaMap;
  readonly masteryWorkVector?: WorkVector;
  readonly mcqReplicas?: McqReplicaMap;
  readonly unitConversionReplicas?: UnitConversionReplicaMap;
  readonly unitConversionFlags?: UnitConversionFlags;
}

export type MasteryImportResult =
  | { readonly success: false; readonly reason: string }
  | ({
      readonly success: true;
      readonly version: 4;
      readonly newState: Record<string, LegacyV4Record>;
      readonly masteryWork: number;
      readonly mcqMastery: McqMasteryStore | null;
    })
  | ({
      readonly success: true;
      readonly version: 5 | 6 | 7;
      readonly masteryReplicas: MasteryReplicaMap;
      readonly masteryWorkVector: WorkVector;
      readonly mcqReplicas: McqReplicaMap;
      readonly unitConversionReplicas: UnitConversionReplicaMap;
      readonly unitConversionFlags: UnitConversionFlags;
    });

export type MasteryTarget = string | MaterialEquation;
export type MasteryTopic = MaterialTopic & {
  readonly subject?: string;
  readonly category?: string;
  readonly categoryPath?: readonly string[];
};

export interface EvidenceOptions {
  readonly eventId?: string;
  readonly partial?: boolean;
  readonly measurement?: {
    readonly source?: MeasurementSource;
    readonly diagnostic?: unknown;
  };
}

export interface AncestorEvidence extends MaterialEquation {
  readonly weight?: number;
}

export type AncestorEvidenceInput = string | AncestorEvidence;

export interface EvidenceSnapshot {
  successes: number;
  failures: number;
  attempts: number;
  partialAttempts: number;
  equationSelectionAttempts: number;
  equationSelectionSuccesses: number;
  equationSelectionFailures: number;
  retention: number;
}

export interface AggregateMasteryRecord extends EvidenceSnapshot {
  measurement: MeasurementMetadata;
  lastWork: number;
}

export interface MasteryDetails extends Omit<EvidenceSnapshot, "retention"> {
  readonly key: string | null;
  readonly complexity: number;
  readonly hasAttempts: boolean;
  readonly hasEvidence: boolean;
  readonly evidenceState: "retained" | "decayed" | "unassessed";
  readonly selectionMastery: number;
  readonly selectionWeakness: number;
  readonly selectionEvidenceCoverage: number;
  readonly retainedEvidenceMass: number;
  readonly measurement: MeasurementMetadata;
  readonly observedMastery: number | null;
  readonly confidence: number;
  readonly decayMultiplier: number;
  readonly score: number;
  readonly posteriorMean: number;
  readonly posteriorAlpha: number;
  readonly posteriorBeta: number;
  readonly posteriorVariance: number;
}

export interface DecayedMasteryOptions {
  readonly details?: boolean;
}

export interface EquationSelectionOptions {
  readonly eventId?: string;
  readonly diagnostic?: unknown;
}

export interface MasteryObservationLike {
  readonly posteriorAlpha?: number;
  readonly posteriorBeta?: number;
  readonly score?: number;
  readonly hasEvidence?: boolean;
  readonly hasAttempts?: boolean;
  readonly selectionMastery?: number;
  readonly attempts?: number;
  readonly posteriorVariance?: number;
}

export type MasteryObservationInput = number | MasteryObservationLike | null | undefined;

export interface NormalizedMasteryObservation {
  readonly score: number;
  readonly hasEvidence: boolean;
  readonly hasAttempts: boolean;
  readonly selectionMastery: number;
  readonly attempts: number | null;
  readonly variance: number;
}

export interface MasteryContribution extends NormalizedMasteryObservation {
  readonly key: string;
  weight: number;
}

export interface MasterySummary {
  readonly score: number;
  readonly scoreSum: number;
  readonly selectionMastery: number;
  readonly selectionWeakness: number;
  readonly observedScore: number | null;
  readonly observedScoreSum: number;
  readonly materialWeight: number;
  readonly weaknessMass: number;
  readonly observedMaterialWeight: number;
  readonly observed: number;
  readonly attempted: number;
  readonly decayed: number;
  readonly unassessed: number;
  readonly total: number;
  readonly hasEvidence: boolean;
  readonly hasAttempts: boolean;
  readonly attempts: number | null;
  readonly varianceMass: number;
  readonly variance: number;
  readonly posteriorVariance: number;
  readonly posteriorSd: number;
  readonly contributions: Map<string, MasteryContribution>;
}

export type MasteryMaterialEntry =
  | MaterialEquation
  | {
      readonly equation: MaterialEquation;
      readonly topic?: MaterialTopic | string | null;
      readonly materialWeight?: number;
    };

export interface CausalEvent {
  readonly id: string;
  readonly timestamp: number;
  readonly deviceId?: string;
  readonly revision?: number;
  readonly causal?: WorkVector;
}
