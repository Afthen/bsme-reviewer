import qrcode from "@vendor/qr/qrcode.js";
import jsQR from "@vendor/qr/jsQR.js";

const FRAME_PREFIX = "BSME2";
const CHUNK_SIZE = 1800; // base64 chars per QR; fits in a version-40 QR with margin
const MAX_CHUNKS = 60; // ~108KB compressed; beyond this, refuse and offer file export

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

// ---- compression + framing for large payloads ----

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export async function deflateString(
  input: string,
  onProgress?: (completed: number, total: number) => void
): Promise<string> {
  const data = new TextEncoder().encode(input);
  const total = data.length;
  const cs = new CompressionStream("deflate");
  const writer = cs.writable.getWriter();
  const reader = cs.readable.getReader();
  const outputPromise = (async () => {
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return chunks;
  })();
  const chunkSize = 16384;
  for (let i = 0; i < data.length; i += chunkSize) {
    await writer.write(data.subarray(i, i + chunkSize) as unknown as BufferSource);
    onProgress?.(Math.min(i + chunkSize, total), total);
  }
  await writer.close();
  const chunks = await outputPromise;
  const outTotal = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(outTotal);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  onProgress?.(total, total);
  return toBase64(out);
}

export async function inflateString(b64: string): Promise<string> {
  const bytes = fromBase64(b64);
  const ds = new DecompressionStream("deflate");
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  const outputPromise = (async () => {
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return chunks;
  })();
  await writer.write(bytes as unknown as BufferSource);
  await writer.close();
  const chunks = await outputPromise;
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return new TextDecoder().decode(out);
}

export interface EncodedPayload {
  ok: true;
  frames: string[];
}
export interface EncodeFailure {
  ok: false;
  reason: string;
}

export async function encodePayloadFrames(
  json: string,
  onProgress?: (completed: number, total: number) => void
): Promise<EncodedPayload | EncodeFailure> {
  let b64: string;
  try {
    b64 = await deflateString(json, onProgress);
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
  if (b64.length <= CHUNK_SIZE) {
    return { ok: true, frames: [`${FRAME_PREFIX}:1/1:${b64}`] };
  }
  const total = Math.ceil(b64.length / CHUNK_SIZE);
  if (total > MAX_CHUNKS) {
    return { ok: false, reason: `Payload too large for QR transfer (${total} codes needed; max ${MAX_CHUNKS}). Use JSON file export instead.` };
  }
  const frames: string[] = [];
  for (let i = 0; i < total; i++) {
    frames.push(`${FRAME_PREFIX}:${i + 1}/${total}:${b64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)}`);
  }
  return { ok: true, frames };
}

export function parseFrame(frame: string): { index: number; total: number; chunk: string } | null {
  const m = frame.match(new RegExp(`^${FRAME_PREFIX}:(\\d+)/(\\d+):(.*)$`, "s"));
  if (!m) return null;
  const index = Number(m[1]);
  const total = Number(m[2]);
  if (!Number.isInteger(index) || !Number.isInteger(total) || index < 1 || total < 1 || index > total) return null;
  return { index, total, chunk: m[3]! };
}

export async function decodeFrames(frames: string[]): Promise<{ ok: true; json: string } | { ok: false; reason: string }> {
  if (frames.length === 0) return { ok: false, reason: "No frames received" };
  const parsed = frames.map(parseFrame);
  if (parsed.some(p => !p)) return { ok: false, reason: "Invalid frame" };
  const ps = parsed as { index: number; total: number; chunk: string }[];
  const total = ps[0]!.total;
  if (ps.some(p => p.total !== total)) return { ok: false, reason: "Mismatched frame sets" };
  if (new Set(ps.map(p => p.index)).size !== ps.length) return { ok: false, reason: "Duplicate frame" };
  if (ps.length !== total) return { ok: false, reason: `Missing frames (${ps.length}/${total})` };
  const ordered = [...ps].sort((a, b) => a.index - b.index);
  const b64 = ordered.map(p => p.chunk).join("");
  try {
    const json = await inflateString(b64);
    // validate JSON
    JSON.parse(json);
    return { ok: true, json };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
}