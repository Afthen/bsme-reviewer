import type { UnitConversionAttemptResult, UnitConversionMasteryRecord, UnitConversionReplicaMap } from "./types.js";
/**
 * Independent unit-conversion mastery API.
 *
 * Unit conversion is tracked by physical dimension and quantity kind. It does
 * not share formula mastery evidence or MCQ question records.
 */
import {
  appendUnitConversionMasteryAttempt,
  flattenUnitConversionReplicas,
  readUnitConversionMasteryStore,
  readUnitConversionReplicaSnapshot,
  getUnitConversionReplicaStorageIssue,
  writeUnitConversionMasteryStore
} from "./storage.js";

let unitConversionStorageIssue: string | null = null;

export function loadUnitConversionMastery(): Record<string, UnitConversionMasteryRecord> {
  const snapshot = readUnitConversionReplicaSnapshot();
  unitConversionStorageIssue = snapshot.status === "invalid" ? snapshot.reason : null;
  if (snapshot.status === "invalid") return {};
  const mastery = flattenUnitConversionReplicas(snapshot.replicas);
  writeUnitConversionMasteryStore(mastery);
  return mastery;
}

export function getUnitConversionMasteryStorageIssue(): string | null {
  unitConversionStorageIssue = getUnitConversionReplicaStorageIssue();
  return unitConversionStorageIssue;
}

export function recordUnitConversionAttempt(skillId: string, success: boolean, { eventId }: { readonly eventId?: string } = {}): UnitConversionAttemptResult {
  if (getUnitConversionMasteryStorageIssue()) return false;
  return appendUnitConversionMasteryAttempt(skillId, Boolean(success), eventId);
}

export function getUnitConversionMastery(skillId: string): UnitConversionMasteryRecord {
  const mastery = loadUnitConversionMastery();
  return mastery[skillId] || {
    attempts: 0,
    successes: 0,
    failures: 0,
    mastery: 0.5,
    lastAttemptAt: 0
  };
}

export function getUnitConversionMasteryStore(): Record<string, UnitConversionMasteryRecord> {
  return loadUnitConversionMastery();
}

export function getUnitConversionMasteryReplicas(): UnitConversionReplicaMap {
  const snapshot = readUnitConversionReplicaSnapshot();
  return snapshot.status === "invalid" ? {} : snapshot.replicas;
}
