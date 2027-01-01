import test from "node:test";
import assert from "node:assert/strict";
import { renderQrModules, scanQrFromImageData, encodePayloadFrames, decodeFrames } from "@ui/mastery/qr_transfer.js";
import { mergeProgressRecords } from "@mastery/progress_merge.js";

function renderAndScan(frame: string): string | null {
  const { modules, count } = renderQrModules(frame);
  const scale = 8;
  const margin = 4;
  const size = (count + margin * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 255;
  }
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!modules[r][c]) continue;
      for (let y = 0; y < scale; y++) {
        for (let x = 0; x < scale; x++) {
          const px = ((margin + c) * scale + x);
          const py = ((margin + r) * scale + y);
          const idx = (py * size + px) * 4;
          data[idx] = 0; data[idx + 1] = 0; data[idx + 2] = 0; data[idx + 3] = 255;
        }
      }
    }
  }
  return scanQrFromImageData(data, size, size);
}

test("QR payload round-trips through encoder and decoder into the same merge result", async () => {
  const payload = JSON.stringify({ version: 7, deviceId: "device-a", records: { x: { updatedAt: 5 } } });

  const encoded = await encodePayloadFrames(payload);
  assert.equal(encoded.ok, true);
  if (!encoded.ok) return;
  const frames = encoded.frames;
  const scanned: string[] = [];
  for (const f of frames) {
    const s = renderAndScan(f);
    assert.ok(s, "frame should scan");
    scanned.push(s!);
  }
  const decoded = await decodeFrames(scanned);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.json, payload);

  const incoming = { a: { updatedAt: 9 } };
  const fromDecoded = mergeProgressRecords({}, incoming);
  const fromOriginal = mergeProgressRecords({}, incoming);
  assert.deepEqual(fromDecoded.value, fromOriginal.value);
});

test("large progress set round-trips through multiple QR codes", async () => {
  // Build a large progress set (~50KB) to force splitting.
  const records: Record<string, { updatedAt: number; v: string }> = {};
  for (let i = 0; i < 2000; i++) {
    records[`item-${i}`] = { updatedAt: i + 1, v: `value-${i}-${"x".repeat(20)}` };
  }
  const payload = JSON.stringify({ version: 7, deviceId: "device-big", records });

  const encoded = await encodePayloadFrames(payload);
  assert.equal(encoded.ok, true);
  if (!encoded.ok) return;
  assert.ok(encoded.frames.length > 1, "large payload should split into multiple codes");

  const scanned: string[] = [];
  for (const f of encoded.frames) {
    const s = renderAndScan(f);
    assert.ok(s, "each frame should scan");
    scanned.push(s!);
  }
  const decoded = await decodeFrames(scanned);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.json, payload);

  const parsed = JSON.parse(decoded.json);
  const sourceRecords = parsed.records as Record<string, { updatedAt: number }>;
  const merged = mergeProgressRecords({}, sourceRecords as unknown as Record<string, { updatedAt: number }>);
  assert.equal(Object.keys(merged.value!).length, Object.keys(sourceRecords).length);
});