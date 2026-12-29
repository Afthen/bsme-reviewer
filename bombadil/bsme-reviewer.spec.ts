import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";

// Keep Bombadil's general browser diagnostics and semantic action generators.
// The test runs in an isolated, disposable browser context against the real
// static application served from the exact PR checkout.
export * from "@antithesishq/bombadil/browser/defaults";

const documentTitle = extract(state => state.document.title ?? "");
const hasMainLandmark = extract(
  state => state.document.querySelector("main") !== null
);
const hasWorkspaceNavigation = extract(
  state => state.document.querySelector('nav[aria-label="Workspace navigation"]') !== null
);

export const retainsApplicationTitle = always(
  () => documentTitle.current === "Engineering Reviewer & Graph Solver"
);

export const retainsMainLandmark = always(
  () => hasMainLandmark.current
);

export const retainsWorkspaceNavigation = always(
  () => hasWorkspaceNavigation.current
);


// This independent projection checks the persisted Study-session contract:
// outcomes must be exactly the completed queue prefix, and the exposed or
// timed-out activity must remain the current queue item. Keep the key and
// field semantics aligned with STUDY_SESSION_STORAGE_KEY and
// validateStudySessionState in src/core/study/study_session.ts.
const persistedStudySession = extract(state => {
  try {
    return state.window.localStorage.getItem("bsme.studySession.v1") ?? "";
  } catch {
    return "";
  }
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasCoherentPersistedStudySession(raw: string): boolean {
  if (!raw) return true;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return false;
    const queue = parsed.queue;
    const cursor = parsed.cursor;
    const outcomes = parsed.outcomes;
    const status = parsed.status;
    const endReason = parsed.endReason;
    const presentedActivityId = parsed.presentedActivityId;
    const timedOutActivityId = parsed.timedOutActivityId ?? null;
    if (!Array.isArray(queue) || typeof cursor !== "number" ||
        !Number.isSafeInteger(cursor) || cursor < 0 || cursor > queue.length ||
        !Array.isArray(outcomes) || outcomes.length !== cursor ||
        typeof status !== "string" ||
        !["active", "paused", "ended"].includes(status)) return false;
    if (status !== "ended" && cursor >= queue.length) return false;
    if (status === "ended" &&
        (typeof endReason !== "string" ||
          !["completed", "finished-early", "test-timeout"].includes(endReason))) return false;
    if (status !== "ended" && endReason !== null) return false;
    if (endReason === "completed" && cursor !== queue.length) return false;
    if ((endReason === "finished-early" || endReason === "test-timeout") &&
        cursor >= queue.length) return false;
    const current = queue[cursor];
    const currentActivityId = isRecord(current) ? current.activityId : undefined;
    if (presentedActivityId != null && presentedActivityId !== currentActivityId) return false;
    if (endReason === "test-timeout" &&
        timedOutActivityId !== (presentedActivityId || null)) return false;
    if (endReason !== "test-timeout" && timedOutActivityId !== null) return false;
    return outcomes.every((outcome: unknown, index: number) => {
      if (!isRecord(outcome)) return false;
      const queued = queue[index];
      if (!isRecord(queued)) return false;
      return outcome.activityId === queued.activityId &&
        outcome.type === queued.type &&
        typeof outcome.status === "string" &&
        ["completed", "skipped", "abandoned"].includes(outcome.status);
    });
  } catch {
    return false;
  }
}

export const persistedStudySessionPreservesOutcomePrefix = always(
  () => hasCoherentPersistedStudySession(persistedStudySession.current)
);
