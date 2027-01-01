import qrcode from "@vendor/qr/qrcode.js";
import jsQR from "@vendor/qr/jsQR.js";

export interface QrRenderResult {
  dataUrl: string;
  moduleCount: number;
}

export function renderQrDataUrl(payload: string, cellSize = 4, margin = 4): QrRenderResult {
  const qr = qrcode(0, "M");
  qr.addData(payload, "Byte");
  qr.make();
  const count = qr.getModuleCount();
  return {
    dataUrl: qr.createDataURL(cellSize, margin),
    moduleCount: count
  };
}

export function renderQrModules(payload: string): { modules: boolean[][]; count: number } {
  const qr = qrcode(0, "M");
  qr.addData(payload, "Byte");
  qr.make();
  const count = qr.getModuleCount();
  const modules: boolean[][] = [];
  for (let r = 0; r < count; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < count; c++) row.push(qr.isDark(r, c));
    modules.push(row);
  }
  return { modules, count };
}

export function scanQrFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number
): string | null {
  const result = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
  return result ? result.data : null;
}

export async function scanQrFromCamera(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement
): Promise<string | null> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  canvas.width = video.videoWidth || 320;
  canvas.height = video.videoHeight || 240;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return scanQrFromImageData(image.data, canvas.width, canvas.height);
}