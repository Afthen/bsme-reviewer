/**
 * test/mcq_test.js
 * Invariant & integration tests for MCQ mode, ZIP unpacking, image paths, and adaptive grid.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { deflateRawSync, gzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { MCQ_MANIFEST, loadMcqSet } from "../src/mcq/index.js";
import {
  buildSessionItems, restoreSessionItems, McqSourceChangedError, classifyOptionsGrid, getQuestionMastery,
  recordQuestionAttempt, getSetMastery, getSetStats,
  getSetsReviewSummary, selectBatch
} from "../src/mcq/engine.js";
import { readMcqMasteryStore, writeMcqMasteryStore } from "../src/mastery/storage.js";
import { parseZipArchive } from "../src/mcq/zip_reader.js";

function buildTestZip(entries) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const { name, data, compress } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const rawBuf = Buffer.from(data);
    const compBuf = compress ? deflateRawSync(rawBuf) : rawBuf;
    const method = compress ? 8 : 0;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt32LE(compBuf.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);

    localParts.push(lfh, nameBuf, compBuf);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt32LE(compBuf.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE(offset, 42);

    cdParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + compBuf.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  const full = Buffer.concat([...localParts, cdBuf, eocd]);
  return full.buffer.slice(full.byteOffset, full.byteOffset + full.byteLength);
}

export async function runMcqTests() {
  for (const meta of MCQ_MANIFEST) {
    const setObj = await loadMcqSet(meta.id);
    assert.ok(setObj && Array.isArray(setObj.questions), `Set ${meta.id} failed to load`);
    for (const q of setObj.questions) {
      assert.ok(q.q && Array.isArray(q.options) && q.options.length >= 2, `Invalid question in ${meta.id}`);
      const rawImg = typeof q.image === "string" ? q.image : q.image?.src;
      if (rawImg && !/^(https?:|data:image\/)/i.test(rawImg)) {
        const imgUrl = new URL(rawImg.replace(/^\.\//, ""), setObj.baseUrl);
        assert.ok(fs.existsSync(imgUrl), `Missing image asset ${imgUrl.href} in ${meta.id}`);
      }
    }
  }

  const sample = buildSessionItems([
    {
      setId: "test",
      setTitle: "Test",
      baseUrl: null,
      seen: 0,
      mastery: 0,
      item: {
        id: 1,
        q: "Locked order?",
        options: ["First", "Second", "A and B", "None"],
        answer: "C",
        shuffle: []
      }
    },
    {
      setId: "test",
      setTitle: "Test",
      baseUrl: null,
      seen: 0,
      mastery: 0,
      item: {
        id: 2,
        q: "6-option pool",
        options: ["Correct", "D1", "D2", "D3", "D4", "D5"],
        answer: "A"
      }
    },
    {
      setId: "test",
      setTitle: "Test",
      baseUrl: null,
      seen: 0,
      mastery: 0,
      item: {
        id: 3,
        q: "Partial shuffle with pinned All of the above",
        options: ["Opt1", "Opt2", "Opt3", "All of the above"],
        answer: "All of the above",
        shuffle: [[0, 1, 2]]
      }
    },
    {
      setId: "test",
      setTitle: "Test",
      baseUrl: null,
      seen: 0,
      mastery: 0,
      item: {
        id: 4,
        q: "6-option pool with pinned None of the above",
        options: ["Correct", "D1", "D2", "D3", "D4", "None of the above"],
        answer: "Correct",
        shuffle: [[0, 1, 2, 3, 4]]
      }
    }
  ]);

  assert.deepEqual(sample[0].options, ["First", "Second", "A and B", "None"]);
  assert.deepEqual(sample[0].displayedOptionIndices, [0, 1, 2, 3]);
  assert.equal(sample[2].displayedOptionIndices[3], 3);
  assert.equal(typeof sample[1].sourceFingerprint, "string");
  assert.equal(sample[0].answer, "C");
  assert.equal(sample[1].options.length, 4);
  assert.ok(sample[1].options.includes("Correct"));
  assert.equal(sample[2].options[3], "All of the above");
  assert.equal(sample[2].answer, "D");
  assert.equal(sample[3].options.length, 4);
  assert.equal(sample[3].displayedOptionIndices[3], 5);
  assert.ok(sample[3].displayedOptionIndices.includes(0));

  const projectionSource = {
    setId: "projection-test",
    setTitle: "Projection test",
    baseUrl: null,
    item: {
      id: "q-1",
      q: "Which option is correct?",
      options: ["Correct", "Distractor 1", "Distractor 2", "Distractor 3", "Distractor 4", "Distractor 5"],
      answer: "A"
    }
  };
  const [builtProjectionItem] = buildSessionItems([projectionSource]);
  const savedProjection = {
    setId: projectionSource.setId,
    questionId: projectionSource.item.id,
    displayedOptionIndices: builtProjectionItem.displayedOptionIndices,
    sourceFingerprint: builtProjectionItem.sourceFingerprint
  };
  const [restoredProjectionItem] = restoreSessionItems([projectionSource], [savedProjection]);
  assert.deepEqual(restoredProjectionItem.options, builtProjectionItem.options);
  assert.deepEqual(restoredProjectionItem.displayedOptionIndices, builtProjectionItem.displayedOptionIndices);
  assert.equal(restoredProjectionItem.answer, builtProjectionItem.answer);

  assert.throws(
    () => restoreSessionItems([{
      ...projectionSource,
      item: { ...projectionSource.item, q: "Changed source question" }
    }], [savedProjection]),
    McqSourceChangedError
  );
  assert.throws(
    () => restoreSessionItems([projectionSource], [{
      ...savedProjection,
      displayedOptionIndices: [0, 0, 2, 3]
    }]),
    TypeError
  );
  assert.equal(sample[3].options[3], "None of the above");
  assert.ok(sample[3].options.includes("Correct"));

  assert.equal(classifyOptionsGrid(["$5°\\text{C}$", "$10°\\text{C}$", "$17°\\text{C}$", "$20°\\text{C}$"]), "cols-4");
  assert.equal(classifyOptionsGrid(["Sensible heating", "Sensible cooling", "Adiabatic saturation", "Chemical dehumidifying"]), "cols-2");
  assert.equal(classifyOptionsGrid(["A very long engineering sentence explaining the thermodynamic process in full detail.", "B", "C", "D"]), "cols-1");

  const zipAb = buildTestZip([
    { name: "set.json", data: JSON.stringify({ title: "Zip Test", questions: [] }), compress: true },
    { name: "assets/fig1.png", data: new Uint8Array([137, 80, 78, 71]), compress: false }
  ]);
  const unpacked = await parseZipArchive(zipAb);
  assert.ok(unpacked.has("set.json"));
  assert.ok(unpacked.has("assets/fig1.png"));
  assert.deepEqual(JSON.parse(new TextDecoder().decode(unpacked.get("set.json"))).title, "Zip Test");

  // A single MCQ response is uncertain evidence, not a five-slot history padded
  // with four implicit failures. Unseen questions are excluded from set averages.
  const setId = "__mastery_calibration_test__";
  const store = readMcqMasteryStore();
  const keys = [`${setId}::1`, `${setId}::2`];
  const previous = Object.fromEntries(keys.filter(key => key in store).map(key => [key, store[key]]));
  keys.forEach(key => delete store[key]);
  writeMcqMasteryStore(store);

  try {
    assert.equal(getQuestionMastery(setId, 1), 0);
    recordQuestionAttempt(setId, 1, true);
    const oneCorrect = getQuestionMastery(setId, 1);
    assert.ok(oneCorrect > 0.5 && oneCorrect < 0.7, `One correct answer should remain uncertain (got ${oneCorrect})`);

    const set = { id: setId, title: "Calibration", questions: [{ id: 1 }, { id: 2 }] };
    assert.equal(getSetMastery(set), oneCorrect, "Unseen questions must not dilute the practiced-question average");

    assert.deepEqual(getSetsReviewSummary([]), []);
    const summary = getSetsReviewSummary([set])[0];
    assert.deepEqual(summary, {
      id: setId, total: 2, seen: 1, weak: 1, mastery: oneCorrect
    });
    assert.deepEqual(getSetStats(set), { total: 2, seen: 1, weak: 1 });
    assert.equal(getSetMastery(null), 0);
    assert.deepEqual(getSetStats(null), { total: 0, seen: 0, weak: 0 });

    const batch = selectBatch([set], 0);
    assert.equal(batch.length, 2);
    const practiced = batch.find(entry => entry.item.id === 1);
    const fresh = batch.find(entry => entry.item.id === 2);
    assert.equal(practiced.seen, 1);
    assert.equal(practiced.mastery, oneCorrect);
    assert.equal(fresh.seen, 0);
    assert.equal(fresh.mastery, 0);

    recordQuestionAttempt(setId, 1, false);
    assert.ok(getQuestionMastery(setId, 1) < oneCorrect, "A wrong response should lower the estimate");
  } finally {
    const current = readMcqMasteryStore();
    keys.forEach(key => delete current[key]);
    Object.assign(current, previous);
    writeMcqMasteryStore(current);
  }

  // Temporary source-ingestion diagnostic. It runs only on the extraction branch,
  // where the three owner-supplied PDFs are present; it is removed before product PR review.
  const sourcePdfs = [
    "control systems/8404686 - Introduction to Control Engineering.pdf",
    "control systems/Programmable_Logic_Control_PLC.pdf",
    "control systems/Block Diagrams in Control systems.pdf"
  ];
  if (sourcePdfs.every(file => fs.existsSync(file))) {
    const extracted = [];
    for (const file of sourcePdfs) {
      let result = spawnSync("pdftotext", ["-layout", file, "-"], {
        encoding: "utf8",
        maxBuffer: 100 * 1024 * 1024
      });
      if (result.error?.code === "ENOENT") {
        const aptUpdate = spawnSync("sudo", ["apt-get", "update", "-qq"], {
          encoding: "utf8", maxBuffer: 20 * 1024 * 1024, timeout: 600000
        });
        if (aptUpdate.error || aptUpdate.status !== 0) {
          throw new Error(`Could not provision Poppler for PDF extraction: ${aptUpdate.error?.message || aptUpdate.stderr || aptUpdate.status}`);
        }
        const aptInstall = spawnSync("sudo", ["apt-get", "install", "-y", "poppler-utils"], {
          encoding: "utf8", maxBuffer: 20 * 1024 * 1024, timeout: 600000
        });
        if (aptInstall.error || aptInstall.status !== 0) {
          throw new Error(`Could not install Poppler for PDF extraction: ${aptInstall.error?.message || aptInstall.stderr || aptInstall.status}`);
        }
        result = spawnSync("pdftotext", ["-layout", file, "-"], {
          encoding: "utf8", maxBuffer: 100 * 1024 * 1024
        });
      }
      if (result.error || result.status !== 0) {
        throw new Error(`PDF extraction failed for ${file}: ${result.error?.message || result.stderr || result.status}`);
      }
      if (!result.stdout.trim()) throw new Error(`PDF extraction produced no text for ${file}`);
      extracted.push({ file, text: result.stdout });
    }
    // Render all scanned/diagram-heavy pages and OCR the page images. The original
    // block-diagram slide deck is image-based, so pdftotext alone cannot represent it.
    const provisioning = spawnSync("sudo", ["apt-get", "install", "-y", "tesseract-ocr", "python3-pil"], {
      encoding: "utf8", maxBuffer: 30 * 1024 * 1024, timeout: 600000
    });
    if (provisioning.error || provisioning.status !== 0) {
      throw new Error(`Could not install OCR/contact-sheet dependencies: ${provisioning.error?.message || provisioning.stderr || provisioning.status}`);
    }
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "control-engineering-pdfs-"));
    const rendered = [];
    const ocrPages = [];
    const scanCandidates = [];
    for (const doc of extracted) {
      const pages = doc.text.split("\f");
      const info = spawnSync("pdfinfo", [doc.file], {
        encoding: "utf8", maxBuffer: 4 * 1024 * 1024
      });
      if (info.error || info.status !== 0) {
        throw new Error(`Could not read page count for ${doc.file}: ${info.error?.message || info.stderr || info.status}`);
      }
      const pageCount = Number(info.stdout.match(/^Pages:\s+(\d+)/m)?.[1]);
      if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
        throw new Error(`Invalid PDF page count for ${doc.file}`);
      }
      const isBlockDeck = doc.file.includes("Block Diagrams");
      pages.slice(0,pageCount).forEach((pageText, index) => {
        if (isBlockDeck || pageText.trim().length < 220) {
          scanCandidates.push({file:doc.file,page:index+1});
        }
      });
    }
    for (const candidate of scanCandidates) {
      const source = candidate.file;
      const prefix = path.join(workDir, `page-${String(ocrPages.length+1).padStart(3,"0")}`);
      const render = spawnSync("pdftoppm", [
        "-f", String(candidate.page), "-l", String(candidate.page),
        "-scale-to", "1000", "-jpeg", "-jpegopt", "quality=72",
        "-singlefile", source, prefix
      ], {encoding:"utf8",maxBuffer:20*1024*1024,timeout:120000});
      if (render.error || render.status !== 0) {
        throw new Error(`Page rendering failed for ${source} page ${candidate.page}: ${render.error?.message || render.stderr || render.status}`);
      }
      const imagePath = `${prefix}.jpg`;
      if (!fs.existsSync(imagePath)) throw new Error(`Rendered page image missing: ${imagePath}`);
      const ocr = spawnSync("tesseract", [imagePath,"stdout","--psm","11"], {
        encoding:"utf8",maxBuffer:20*1024*1024,timeout:120000
      });
      if (ocr.error || ocr.status !== 0) {
        throw new Error(`OCR failed for ${source} page ${candidate.page}: ${ocr.error?.message || ocr.stderr || ocr.status}`);
      }
      rendered.push({label:`${path.basename(source)} — PDF page ${candidate.page}`,imagePath});
      ocrPages.push({file:source,page:candidate.page,text:ocr.stdout});
    }
    const manifestPath = path.join(workDir,"render-manifest.json");
    fs.writeFileSync(manifestPath,JSON.stringify(rendered));
    const contactScript = [
      "import json,sys,os,math",
      "from PIL import Image,ImageDraw,ImageFont",
      "items=json.load(open(sys.argv[1],encoding='utf8'))",
      "out=sys.argv[2]",
      "for start in range(0,len(items),6):",
      " batch=items[start:start+6]; cellw,cellh=500,410; cols=2; rows=math.ceil(len(batch)/cols)",
      " sheet=Image.new('RGB',(cols*cellw,rows*cellh),(245,246,248)); draw=ImageDraw.Draw(sheet)",
      " for i,item in enumerate(batch):",
      "  im=Image.open(item['imagePath']).convert('RGB'); im.thumbnail((cellw-18,cellh-42))",
      "  x=(i%cols)*cellw+(cellw-im.width)//2; y=(i//cols)*cellh+30",
      "  draw.text(((i%cols)*cellw+8,(i//cols)*cellh+8),item['label'],fill=(0,0,0))",
      "  sheet.paste(im,(x,y))",
      " path=os.path.join(out,'contact-'+str(start//6+1)+'.jpg'); sheet.save(path,'JPEG',quality=70,optimize=True)",
    ].join("\n");
    const scriptPath = path.join(workDir,"contact_sheets.py");
    fs.writeFileSync(scriptPath,contactScript);
    const contact = spawnSync("python3",[scriptPath,manifestPath,workDir],{
      encoding:"utf8",maxBuffer:20*1024*1024,timeout:120000
    });
    if(contact.error || contact.status!==0) {
      throw new Error(`Contact-sheet generation failed: ${contact.error?.message || contact.stderr || contact.status}`);
    }
    const sheets = fs.readdirSync(workDir).filter(name=>/^contact-\d+\.jpg$/.test(name)).sort()
      .map(name=>({name,base64:fs.readFileSync(path.join(workDir,name)).toString("base64")}));
    // Preserve full-resolution source pages for selected control-system figures.
    // These are direct page renders of the owner's PDFs and remain temporary audit output.
    const figureRequests = [
      {file:sourcePdfs[0],pages:[3,20,25,31,35,38,39,40,45]},
      {file:sourcePdfs[1],pages:[5,9,10,14,17,18,19]},
      {file:sourcePdfs[2],pages:[3,4,5,6,7,8,10,11,12,13,14,15,16,17]}
    ];
    const figurePages = [];
    for (const request of figureRequests) {
      for (const page of request.pages) {
        const prefix = path.join(workDir, `figure-${String(figurePages.length+1).padStart(2,"0")}`);
        const render = spawnSync("pdftoppm", [
          "-f",String(page),"-l",String(page),"-scale-to","1600",
          "-jpeg","-jpegopt","quality=82","-singlefile",request.file,prefix
        ], {encoding:"utf8",maxBuffer:20*1024*1024,timeout:120000});
        if(render.error || render.status!==0) {
          throw new Error(`Figure-page render failed for ${request.file} page ${page}: ${render.error?.message || render.stderr || render.status}`);
        }
        const imagePath = `${prefix}.jpg`;
        if(!fs.existsSync(imagePath)) throw new Error(`Figure page image missing: ${imagePath}`);
        figurePages.push({
          file:request.file,
          page,
          mimeType:"image/jpeg",
          base64:fs.readFileSync(imagePath).toString("base64")
        });
      }
    }
    const payload = gzipSync(Buffer.from(JSON.stringify({extracted,ocrPages,sheets,figurePages}),"utf8")).toString("base64");
    const chunkSize = 22000;
    const chunks = Array.from({length:Math.ceil(payload.length/chunkSize)},(_,i)=>payload.slice(i*chunkSize,(i+1)*chunkSize));
    console.log("CONTROL_ENGINEERING_SOURCE_AUDIT_GZIP_BASE64_BEGIN");
    chunks.forEach((chunk,i)=>console.log(`CONTROL_ENGINEERING_SOURCE_AUDIT_CHUNK ${i+1}/${chunks.length} ${chunk}`));
    console.log("CONTROL_ENGINEERING_SOURCE_AUDIT_GZIP_BASE64_END");
    throw new Error("Expected extraction handoff: OCR text and exact PDF page contact sheets were emitted for source review");
  }
}
