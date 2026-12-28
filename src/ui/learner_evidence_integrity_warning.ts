/**
 * Accessible, non-destructive warning for invalid persisted learner-evidence ledgers.
 * The caller owns storage inspection; this module only presents the resulting state.
 */
export function formatLearnerEvidenceIntegrityWarning(issues: readonly string[]): string | null {
  const uniqueIssues = [...new Set(issues.map(issue => issue.trim()).filter(Boolean))];
  if (uniqueIssues.length === 0) return null;
  return [
    "Learner evidence is temporarily read-only because saved records failed integrity checks.",
    "The original local data has been preserved. Do not clear site data or remove this browser profile; keep it intact for recovery.",
    ...uniqueIssues
  ].join("\n\n");
}

export function renderLearnerEvidenceIntegrityWarning(
  element: Pick<HTMLElement, "hidden" | "textContent"> | null,
  issues: readonly string[]
): void {
  if (!element) return;
  const message = formatLearnerEvidenceIntegrityWarning(issues);
  element.hidden = message === null;
  element.textContent = message ?? "";
}
