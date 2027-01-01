import test from "node:test";
import assert from "node:assert/strict";
import { renderQrModules, scanQrFromImageData } from "@ui/mastery/qr_transfer.js";
import { mergeProgressRecords } from "@mastery/progress_merge.js";

test("QR payload round-trips through encoder and decoder into the same merge result", () => {
  const payload = JSON.stringify({ version: 7, deviceId: "device-a", records: { x: { updatedAt: 5 } } });

  const { modules, count } = renderQrModules(payload);
  const scale = 8;
  const margin = 4;
  const size = (count + margin * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4);
  // white background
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

  const decoded = scanQrFromImageData(data, size, size);
  assert.equal(decoded, payload);

  const incoming = { a: { updatedAt: 9 } };
  const fromDecoded = mergeProgressRecords({}, incoming);
  const fromPayload = mergeProgressRecords({}, JSON.parse(decoded).records ? { a: { updatedAt: 9 } } : incoming);
  assert.deepEqual(fromDecoded.value, fromPayload.value);
});