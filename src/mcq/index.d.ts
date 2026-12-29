import type { McqManifestEntry, McqSet } from "@mcq/mcq_types.js";

export const MCQ_MANIFEST: readonly McqManifestEntry[];
export function hasMcqSet(id: string): boolean;
export function loadMcqSet(id: string): Promise<McqSet | null>;
export function loadMcqSets(ids?: readonly string[]): Promise<McqSet[]>;
