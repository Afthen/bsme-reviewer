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

import type { MasteryImportResult } from "../mastery/types.js";

export interface MasteryTransferServices {
  readonly exportMasteryJSON: () => string;
  readonly parseMasteryPayload: (json: string) => MasteryImportResult;
  readonly importMasteryJSON: (json: string) => { success: true } | { success: false; reason: string };
  readonly onImported: () => Promise<void>;
}

type StatusTone = "info" | "success" | "error";

function announce(status: HTMLElement, message: string, tone: StatusTone = "info"): void {
  status.textContent = message;
  status.dataset.state = tone;
}

function previewSummary(fileName: string, payload: MasteryImportResult): string {
  if (!payload.success) return payload.reason;
  const formulaCount = payload.version === 4
    ? Object.keys(payload.newState).length
    : Object.values(payload.masteryReplicas).reduce(
      (sum, shard) => sum + Object.keys(shard.records || {}).length,
      0
    );
  const mcqCount = payload.version === 4
    ? Object.keys(payload.mcqMastery || {}).length
    : Object.values(payload.mcqReplicas).reduce(
      (sum, shard) => sum + Object.keys(shard.questions || {}).length,
      0
    );
  const factorFlagCount = payload.version === 4
    ? 0
    : Object.values(payload.unitConversionFlags.flags).filter(flag => flag.active).length;
  return `${fileName} · ${formulaCount} formula mastery records · ${mcqCount} MCQ records · ${factorFlagCount} flagged conversion factors. Your current progress will be kept and merged with this file.`;
}

function isButton(element: HTMLElement | null): element is HTMLButtonElement {
  return element?.tagName === "BUTTON";
}

function isFileInput(element: HTMLElement | null): element is HTMLInputElement {
  return element?.tagName === "INPUT";
}

function isDialog(element: HTMLElement | null): element is HTMLDialogElement {
  return element?.tagName === "DIALOG";
}

/** Owns portable mastery backup UI while delegating validation and merging to the mastery domain. */
export function initMasteryTransfer(services: MasteryTransferServices): void {
  const exportButton = document.getElementById("btn-export");
  const importButton = document.getElementById("btn-import");
  const fileInput = document.getElementById("mastery-file-input");
  const dialog = document.getElementById("mastery-import-dialog");
  const summary = document.getElementById("mastery-import-summary");
  const mergeButton = document.getElementById("btn-confirm-mastery-merge");
  const cancelButton = document.getElementById("btn-cancel-mastery-merge");
  const status = document.getElementById("mastery-transfer-status");
  if (
    !isButton(exportButton) ||
    !isButton(importButton) ||
    !isFileInput(fileInput) ||
    !isDialog(dialog) ||
    !summary ||
    !isButton(mergeButton) ||
    !isButton(cancelButton) ||
    !status
  ) return;

  let pendingPayload: string | null = null;
  const resetPendingImport = (): void => {
    pendingPayload = null;
    mergeButton.disabled = true;
    fileInput.value = "";
  };
  const closeImportDialog = (): void => {
    if (dialog.open) dialog.close();
    resetPendingImport();
  };

  exportButton.addEventListener("click", () => {
    try {
      const blob = new Blob([services.exportMasteryJSON()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bsme-mastery-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce(status, "Mastery data exported. Keep the JSON file somewhere safe to transfer it to another device.", "success");
    } catch (error) {
      announce(status, `Export failed: ${error instanceof Error ? error.message : String(error)}`, "error");
    }
  });

  importButton.addEventListener("click", () => fileInput.click());
  cancelButton.addEventListener("click", closeImportDialog);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeImportDialog();
  });
  dialog.addEventListener("close", resetPendingImport);

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      announce(status, "This file is larger than the 10 MB import limit.", "error");
      fileInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      announce(status, "The selected file could not be read. Try exporting it again.", "error");
      fileInput.value = "";
    };
    reader.onload = () => {
      const payload = typeof reader.result === "string" ? reader.result : "";
      if (!payload) {
        announce(status, "The selected file is empty or unreadable.", "error");
        fileInput.value = "";
        return;
      }
      try {
        const parsed = services.parseMasteryPayload(payload);
        if (!parsed.success) {
          announce(status, `This file could not be imported: ${parsed.reason}`, "error");
          fileInput.value = "";
          return;
        }
        pendingPayload = payload;
        summary.textContent = previewSummary(file.name, parsed);
        dialog.showModal();
        mergeButton.focus();
      } catch (error) {
        announce(status, `This file could not be imported: ${error instanceof Error ? error.message : String(error)}`, "error");
        fileInput.value = "";
      }
    };
    reader.readAsText(file);
  });

  mergeButton.addEventListener("click", () => {
    if (!pendingPayload) return;
    mergeButton.disabled = true;
    try {
      const result = services.importMasteryJSON(pendingPayload);
      if (!result.success) {
        announce(status, `Import failed: ${result.reason}`, "error");
        closeImportDialog();
        return;
      }
      closeImportDialog();
      announce(status, "Progress merged. Existing local progress was preserved; repeated imports of the same file will not add it again.", "success");
      void services.onImported().catch(error => {
        announce(
          status,
          `Progress was merged, but the workspace could not refresh: ${error instanceof Error ? error.message : String(error)}`,
          "error"
        );
      });
    } catch (error) {
      announce(status, `Import failed: ${error instanceof Error ? error.message : String(error)}`, "error");
      closeImportDialog();
    }
  });
}
