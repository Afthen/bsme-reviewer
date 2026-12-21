import type { McqMasteryRecord, McqMasteryStore } from "../mcq/mcq_types.js";

export const STORAGE_KEY_MCQ_MASTERY: string;
export function readMcqMasteryStore(): McqMasteryStore;
export function writeMcqMasteryStore(store: McqMasteryStore): void;
export function appendMcqMasteryAttempt(
  setId: string,
  questionId: string,
  success: boolean
): McqMasteryRecord;
