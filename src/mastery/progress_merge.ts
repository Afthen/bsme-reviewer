/**
 * Timestamped union merge for study progress records.
 *
 * A progress record is any object carrying an `updatedAt` timestamp (ms since
 * epoch). Merging two record maps keeps the newest record per item, never
 * drops an item present on only one side, keeps both sides stable on a tie,
 * and is idempotent when the same record is imported twice.
 *
 * This mirrors the unit-conversion flag merge rule and is intentionally a
 * pure function so it can be tested without storage or DOM.
 */

export interface ProgressRecord {
  updatedAt: number;
  [key: string]: unknown;
}

export interface ProgressMergeResult {
  success: boolean;
  reason?: string;
  value?: Record<string, ProgressRecord>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function validateProgressRecords(value: unknown): value is Record<string, ProgressRecord> {
  return isRecord(value) && Object.entries(value).every(([id, record]) =>
    id.length > 0 && isRecord(record) && validTimestamp(record.updatedAt)
  );
}

export function mergeProgressRecords(
  current: Record<string, ProgressRecord> = {},
  incoming: Record<string, ProgressRecord> = {}
): ProgressMergeResult {
  if (!validateProgressRecords(current) || !validateProgressRecords(incoming)) {
    return { success: false, reason: "Invalid progress records" };
  }
  const merged: Record<string, ProgressRecord> = { ...current };
  for (const [id, record] of Object.entries(incoming)) {
    const prior = merged[id];
    if (!prior) {
      merged[id] = record;
    } else if (record.updatedAt > prior.updatedAt) {
      merged[id] = record;
    }
    // Equal or older timestamps: keep the existing record (stable, idempotent).
  }
  return { success: true, value: merged };
}

// Aliases for discoverability across naming conventions.
export const mergeStudyData = mergeProgressRecords;
export const unionStudyData = mergeProgressRecords;
export const mergeProgress = mergeProgressRecords;
export const mergeStudyProgress = mergeProgressRecords;