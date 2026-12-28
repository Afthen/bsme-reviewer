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
// validateStudySessionState in src/core/study_session.ts.
const persistedStudySession = extract(state => {
  try {
    return state.window.localStorage.getItem("bsme.studySession.v1") ?? "";
  } catch {
    return "";
  }
});

function hasCoherentPersistedStudySession(raw: string): boolean {
  if (!raw) return true;
  try {
    const snapshot = JSON.parse(raw);
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return false;
    const { queue, cursor, outcomes, status, endReason, presentedActivityId } = snapshot;
    const timedOutActivityId = snapshot.timedOutActivityId ?? null;
    if (!Array.isArray(queue) || !Number.isSafeInteger(cursor) ||
        cursor < 0 || cursor > queue.length || !Array.isArray(outcomes) ||
        outcomes.length !== cursor ||
        !["active", "paused", "ended"].includes(status)) return false;
    if (status === "active" && cursor >= queue.length) return false;
    if (status === "ended" &&
        !["completed", "finished-early", "test-timeout"].includes(endReason)) return false;
    if (status !== "ended" && endReason !== null) return false;
    if (presentedActivityId != null &&
        presentedActivityId !== queue[cursor]?.activityId) return false;
    if (endReason === "test-timeout" &&
        timedOutActivityId !== (presentedActivityId || null)) return false;
    if (endReason !== "test-timeout" && timedOutActivityId !== null) return false;
    return outcomes.every((outcome: any, index: number) =>
      outcome && outcome.activityId === queue[index]?.activityId &&
      outcome.type === queue[index]?.type &&
      ["completed", "skipped", "abandoned"].includes(outcome.status)
    );
  } catch {
    return false;
  }
}

export const persistedStudySessionPreservesOutcomePrefix = always(
  () => hasCoherentPersistedStudySession(persistedStudySession.current)
);
