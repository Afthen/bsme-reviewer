import type { MasteryImportResult } from "@mastery/types.js";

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

function isImage(element: HTMLElement | null): element is HTMLImageElement {
  return element?.tagName === "IMG";
}
function isCanvas(element: HTMLElement | null): element is HTMLCanvasElement {
  return element?.tagName === "CANVAS";
}
function isVideo(element: HTMLElement | null): element is HTMLVideoElement {
  return element?.tagName === "VIDEO";
}
function isInput(element: HTMLElement | null): element is HTMLInputElement {
  return element?.tagName === "INPUT";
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
  const showQrButton = document.getElementById("btn-show-qr");
  const scanQrButton = document.getElementById("btn-scan-qr");
  const qrImage = document.getElementById("qr-image");
  const qrVideo = document.getElementById("qr-video");
  const qrCanvas = document.getElementById("qr-canvas");
  const codeInput = document.getElementById("transfer-code-input");
  const importCodeButton = document.getElementById("btn-import-code");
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
      announce(status, "Progress merged. Existing local progress was preserved; repeated imports of the same data will not add it again.", "success");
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

  // Optional device-to-device transfer without a file manager: show a QR code
  // on the source device and scan it with the camera on the destination.
  // Falls back to the paste field / file import if the camera is unavailable.
  const runCodeImport = (code: string): void => {
    if (!code.trim()) {
      announce(status, "Paste a transfer code first.", "error");
      return;
    }
    let payload: string;
    const trimmed = code.trim();
    // Accept either a raw JSON payload (e.g. from a QR scan) or a base64 code.
    if (trimmed.startsWith("{")) {
      payload = trimmed;
    } else {
      try {
        payload = atob(trimmed);
      } catch {
        announce(status, "This transfer code could not be read.", "error");
        return;
      }
    }
    try {
      const parsed = services.parseMasteryPayload(payload);
      if (!parsed.success) {
        announce(status, `This transfer code could not be imported: ${parsed.reason}`, "error");
        return;
      }
      pendingPayload = payload;
      const dialog = document.getElementById("mastery-import-dialog");
      const summary = document.getElementById("mastery-import-summary");
      if (isDialog(dialog) && summary) {
        summary.textContent = previewSummary("transfer code", parsed);
        dialog.showModal();
        mergeButton.focus();
      } else {
        const result = services.importMasteryJSON(payload);
        if (!result.success) {
          announce(status, `Import failed: ${result.reason}`, "error");
          return;
        }
        announce(status, "Progress merged. Existing local progress was preserved; repeated imports of the same data will not add it again.", "success");
        void services.onImported().catch(() => {});
      }
    } catch (error) {
      announce(status, `This transfer code could not be imported: ${error instanceof Error ? error.message : String(error)}`, "error");
    }
  };

  if (isButton(importCodeButton)) {
    importCodeButton.addEventListener("click", () => {
      const code = isInput(codeInput) ? codeInput.value : "";
      runCodeImport(code);
    });
  }
  if (isInput(codeInput)) {
    codeInput.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        runCodeImport(codeInput.value);
      }
    });
  }

  // Show QR on source device (possibly a numbered sequence for large payloads).
  const nextQrButton = document.getElementById("btn-next-qr");
  if (isButton(showQrButton)) {
    showQrButton.addEventListener("click", async () => {
      try {
        const mod = await import("@ui/mastery/qr_transfer.js");
        const encoded = await mod.encodePayloadFrames(services.exportMasteryJSON());
        if (!encoded.ok) {
          announce(status, `${encoded.reason} Use JSON file export instead.`, "error");
          return;
        }
        const frames = encoded.frames;
        if (isVideo(qrVideo)) qrVideo.style.display = "none";
        if (isImage(qrImage)) qrImage.style.display = "none";
        let list = document.getElementById("qr-code-list");
        if (!list) {
          list = document.createElement("div");
          list.id = "qr-code-list";
          list.style.maxHeight = "320px";
          list.style.overflow = "auto";
          list.style.display = "flex";
          list.style.flexDirection = "column";
          list.style.gap = "8px";
          if (isImage(qrImage) && qrImage.parentNode) qrImage.parentNode.insertBefore(list, qrImage.nextSibling);
          else if (qrImage?.parentNode) qrImage.parentNode.appendChild(list);
        }
        list.textContent = "";
        for (let i = 0; i < frames.length; i++) {
          const item = document.createElement("div");
          const label = document.createElement("p");
          label.textContent = `QR code ${i + 1} of ${frames.length}`;
          const img = document.createElement("img");
          const { renderQrDataUrl } = mod;
          img.src = renderQrDataUrl(frames[i]!).dataUrl;
          img.alt = `Transfer QR code ${i + 1} of ${frames.length}`;
          item.appendChild(label);
          item.appendChild(img);
          list.appendChild(item);
        }
        if (isButton(nextQrButton)) nextQrButton.style.display = "none";
        announce(status, `${frames.length} QR code(s) ready. Scan them in any order.`, "success");
      } catch (error) {
        announce(status, `QR failed: ${error instanceof Error ? error.message : String(error)}`, "error");
      }
    });
  }

  // Scan QR with camera on destination device, collecting a numbered sequence.
  if (isButton(scanQrButton)) {
    scanQrButton.addEventListener("click", async () => {
      if (!isVideo(qrVideo) || !isCanvas(qrCanvas)) return;
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        announce(status, "Camera not available. Use file import or paste a code.", "error");
        return;
      }
      const collected: string[] = [];
      let expectedTotal = 0;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        qrVideo.srcObject = stream;
        qrVideo.style.display = "block";
        if (isImage(qrImage)) qrImage.style.display = "none";
        const mod = await import("@ui/mastery/qr_transfer.js");
        const tick = async (): Promise<void> => {
          const code = await mod.scanQrFromCamera(qrVideo, qrCanvas);
          if (code) {
            const frame = mod.parseFrame(code);
            if (frame && !collected.some(f => mod.parseFrame(f)?.index === frame.index)) {
              collected.push(code);
              expectedTotal = frame.total;
              announce(status, `Scanned ${collected.length} of ${expectedTotal} code(s).`, "success");
              if (collected.length >= expectedTotal && expectedTotal > 0) {
                stream.getTracks().forEach(track => track.stop());
                qrVideo.style.display = "none";
                const decoded = await mod.decodeFrames(collected);
                if (!decoded.ok) {
                  announce(status, `QR import failed: ${decoded.reason}`, "error");
                  return;
                }
                runCodeImport(decoded.json);
                return;
              }
            }
          }
          if (qrVideo.style.display !== "none") {
            window.setTimeout(() => { void tick(); }, 250);
          }
        };
        void tick();
      } catch (error) {
        announce(status, "Camera access denied. Use file import or paste a code.", "error");
      }
    });
  }
}
