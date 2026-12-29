import type { UnitConversionAttemptResult, UnitConversionMasteryRecord, UnitConversionReplicaMap } from "@mastery/types.js";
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
  readUnitConversionReplicas,
  validateUnitConversionReplicas,
  writeUnitConversionMasteryStore
} from "@mastery/storage.js";

export function loadUnitConversionMastery(): Record<string, UnitConversionMasteryRecord> {
  const replicas = readUnitConversionReplicas();
  if (!validateUnitConversionReplicas(replicas)) return {};
  const mastery = flattenUnitConversionReplicas(replicas);
  writeUnitConversionMasteryStore(mastery);
  return mastery;
}

export function recordUnitConversionAttempt(skillId: string, success: boolean, { eventId }: { readonly eventId?: string } = {}): UnitConversionAttemptResult {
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
  const replicas = readUnitConversionReplicas();
  return validateUnitConversionReplicas(replicas) ? replicas : {};
}
