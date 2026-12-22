/**
 * test/mcq_test.js
 * Invariant & integration tests for MCQ mode, ZIP unpacking, image paths, and adaptive grid.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { deflateRawSync } from "node:zlib";
import { MCQ_MANIFEST, loadMcqSet } from "../src/mcq/index.js";
import {
  buildSessionItems, restoreSessionItems, McqSourceChangedError, classifyOptionsGrid, getQuestionMastery,
  recordQuestionAttempt, getSetMastery, getSetStats,
  getSetsReviewSummary, getMcqManifestReviewSummary, selectBatch
} from "../src/mcq/engine.js";
import { readMcqMasteryStore, writeMcqMasteryStore } from "../src/mastery/storage.js";
import { parseZipArchive } from "../src/mcq/zip_reader.js";
import { listCustomManifests, loadCustomSet, deleteCustomSet } from "../src/mcq/custom_store.js";
import { MATH_DELIMITERS, typesetMath } from "../src/ui/math_typesetting.js";
import { createControlEngineeringDiagramView } from "../src/mcq/control_engineering/spatial_diagram.js";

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



async function withFakeIndexedDb(records, run) {
  const original = globalThis.indexedDB;
  const hadOwnProperty = Object.hasOwn(globalThis, "indexedDB");
  const data = new Map(records.map(record => [record.id, record]));
  const database = {
    objectStoreNames: { contains: () => true },
    transaction() {
      const transaction = {
        objectStore() {
          return {
            getAll() {
              const request = {};
              queueMicrotask(() => {
                request.result = [...data.values()];
                request.onsuccess?.();
              });
              return request;
            },
            get(id) {
              const request = {};
              queueMicrotask(() => {
                request.result = data.get(id);
                request.onsuccess?.();
              });
              return request;
            },
            delete(id) {
              data.delete(id);
              queueMicrotask(() => transaction.oncomplete?.());
            }
          };
        }
      };
      return transaction;
    }
  };
  globalThis.indexedDB = {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.result = database;
        request.onsuccess?.();
      });
      return request;
    }
  };
  try {
    await run(data);
  } finally {
    if (hadOwnProperty) globalThis.indexedDB = original;
    else delete globalThis.indexedDB;
  }
}

async function runCustomStoreTests() {
  const original = globalThis.indexedDB;
  const hadOwnProperty = Object.hasOwn(globalThis, "indexedDB");
  globalThis.indexedDB = undefined;
  try {
    assert.deepEqual(await listCustomManifests(), []);
    assert.equal(await loadCustomSet("missing"), null);
    await deleteCustomSet("missing");
  } finally {
    if (hadOwnProperty) globalThis.indexedDB = original;
    else delete globalThis.indexedDB;
  }

  const records = [
    {
      id: "custom-set",
      title: "Custom Set",
      subject: "Thermodynamics",
      category: "Cycles",
      count: 12,
      isCustom: true,
      questions: [{ id: "q1" }]
    },
    {
      id: 42,
      title: null,
      subject: 7,
      category: null,
      count: Number.NaN,
      isCustom: 0
    }
  ];
  await withFakeIndexedDb(records, async data => {
    assert.deepEqual(await listCustomManifests(), [
      {
        id: "custom-set",
        title: "Custom Set",
        subject: "Thermodynamics",
        category: "Cycles",
        count: 12,
        isCustom: true
      },
      {
        id: "",
        title: "",
        count: 0,
        isCustom: false
      }
    ]);
    assert.deepEqual(await loadCustomSet("custom-set"), records[0]);
    await deleteCustomSet("custom-set");
    assert.equal(data.has("custom-set"), false);
  });
}

export async function runMcqTests() {
  {
    const element = {};
    let received = null;
    assert.equal(typesetMath(null, () => {}), false);
    assert.equal(typesetMath(element, (target, options) => { received = { target, options }; }), true);
    assert.equal(received.target, element);
    assert.deepEqual(received.options.delimiters, [
      { left: "$$", right: "$$", display: true },
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false },
      { left: "$", right: "$", display: false }
    ]);
    assert.equal(received.options.throwOnError, false);
    assert.ok(MATH_DELIMITERS[0].left.length > MATH_DELIMITERS[3].left.length,
      "Display delimiters must precede inline prefixes");
  }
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



  // Control Engineering banks are source-audited and retain page-level provenance.
  const controlBanks = [
    {
      id: "mcq_control_engineering_foundations_01",
      path: "src/mcq/control_engineering/foundations/set.json",
      category: "Foundations & Process Control", minQuestions: 174, pageCount: 47,
      requiredPages: Array.from({ length: 45 }, (_, index) => index + 2)
    },
    {
      id: "mcq_control_engineering_plc_01",
      path: "src/mcq/control_engineering/plc/set.json",
      category: "Programmable Logic Controllers", minQuestions: 96, pageCount: 30,
      requiredPages: Array.from({ length: 28 }, (_, index) => index + 2)
    },
    {
      id: "mcq_control_engineering_block_diagrams_01",
      path: "src/mcq/control_engineering/block_diagrams/set.json",
      category: "Block Diagrams & Transfer Functions", minQuestions: 50, pageCount: 17,
      requiredPages: Array.from({ length: 15 }, (_, index) => index + 3)
    }
  ];
  const controlManifest = new Map(MCQ_MANIFEST.map(entry => [entry.id, entry]));
  const loadedControlBanks = new Map();
  for (const expected of controlBanks) {
    const meta = controlManifest.get(expected.id);
    assert.ok(meta, `Missing Control Engineering bank manifest entry: ${expected.id}`);
    assert.equal(meta.subject, "Control Engineering");
    assert.equal(meta.category, expected.category);
    const set = await loadMcqSet(expected.id);
    assert.ok(set && Array.isArray(set.questions));
    assert.ok(set.questions.length >= expected.minQuestions,
      `Control Engineering coverage unexpectedly incomplete in ${expected.id}`);
    const raw = JSON.parse(fs.readFileSync(expected.path, "utf8"));
    assert.equal(raw.source?.pageCount, expected.pageCount);
    assert.ok(raw.source?.title && raw.source?.file && raw.source?.coverage);
    assert.equal(raw.id, expected.id);
    assert.equal(raw.subject, "Control Engineering");
    for (const page of expected.requiredPages || []) {
      assert.ok(set.questions.some(question => question.sourcePage?.includes(page)),
        `Missing source-page coverage for PDF page ${page} in ${expected.id}`);
    }
    assert.deepEqual(raw.source.instructionalPages, expected.requiredPages,
      `Instructional-page contract differs for ${expected.id}`);
    assert.ok(Array.isArray(raw.source.diagramPages) && raw.source.diagramPages.length > 0,
      `Missing source diagram inventory for ${expected.id}`);
    const bankDirectory = expected.path.split("/").at(-2);
    const diagramModels = new Map();
    for (const figure of raw.source.diagramPages) {
      assert.equal(figure.kind, "recursive spatial model");
      assert.ok(typeof figure.id === "string" && figure.id.trim());
      assert.equal(figure.model, `diagrams/${figure.id}.json`);
      const modelPath = new URL(figure.model, new URL(`../src/mcq/control_engineering/${bankDirectory}/`, import.meta.url));
      assert.ok(fs.existsSync(modelPath), `Missing recursive diagram model: ${figure.model}`);
      const model = JSON.parse(fs.readFileSync(modelPath, "utf8"));
      assert.equal(model.id, figure.id);
      assert.ok(model.source.pages.includes(figure.page));
      diagramModels.set(figure.id, model);
    }
    const questionIds = new Set();
    const normalizedQuestions = new Set();
    for (const question of set.questions) {
      assert.ok(Number.isSafeInteger(question.id), `Non-integer question id in ${expected.id}`);
      assert.ok(!questionIds.has(question.id), `Duplicate question id ${question.id} in ${expected.id}`);
      questionIds.add(question.id);
      assert.ok(question.q && Array.isArray(question.options) && question.options.length === 4,
        `Question ${question.id} in ${expected.id} must have four options`);
      assert.ok(question.options.includes(question.answer),
        `Question ${question.id} in ${expected.id} has an answer outside its options`);
      for (const [field, value] of Object.entries({
        question: question.q,
        answer: question.answer,
        explanation: question.explanation,
        ...Object.fromEntries(question.options.map((option, index) => [`option ${index + 1}`, option]))
      })) {
        assert.doesNotMatch(value, /\\\\(?:[A-Za-z]+|[,;:!])/,
          `Question ${question.id} in ${expected.id} has malformed double-escaped TeX in ${field}`);
      }
      assert.ok(typeof question.explanation === "string" && question.explanation.trim(),
        `Question ${question.id} in ${expected.id} lacks an explanation`);
      if (question.provenance === "supplemental_principles") {
        assert.deepEqual(question.sourcePage, [], `Supplemental question ${question.id} must not claim a PDF page`);
      } else {
        assert.ok(Array.isArray(question.sourcePage) && question.sourcePage.length > 0,
          `Question ${question.id} in ${expected.id} lacks source page attribution`);
      }
      if (question.diagramId) {
        assert.ok(!question.image, `Question ${question.id} still depends on a static SVG asset`);
        assert.ok(typeof question.diagramAlt === "string" && question.diagramAlt.trim(),
          `Question ${question.id} in ${expected.id} lacks an accessible diagram description`);
        const model = diagramModels.get(question.diagramId);
        assert.ok(model, `Question ${question.id} references missing diagram model ${question.diagramId}`);
        assert.ok(model.source.questionIds.includes(question.id),
          `Diagram model ${question.diagramId} omits referencing question ${question.id}`);
        assert.ok(model.source.pages.some(page => question.sourcePage.includes(page)),
          `Question ${question.id} omits its diagram's source PDF page`);
      }
      for (const page of question.sourcePage) {
        assert.ok(Number.isSafeInteger(page) && page >= 1 && page <= expected.pageCount,
          `Question ${question.id} in ${expected.id} has invalid source PDF page ${page}`);
      }
      const normalized = question.q.replace(/\s+/g, " ").trim().toLowerCase();
      assert.ok(!normalizedQuestions.has(normalized),
        `Duplicate question wording in ${expected.id}: ${question.q}`);
      normalizedQuestions.add(normalized);
    }
    assert.equal(diagramModels.size, raw.source.diagramPages.length);
    for (const [diagramId, model] of diagramModels) {
      const references = set.questions.filter(question => question.diagramId === diagramId)
        .map(question => question.id).sort((a, b) => a - b);
      assert.deepEqual(references, [...model.source.questionIds].sort((a, b) => a - b),
        `Diagram model ${diagramId} has an incomplete question-reference inventory`);
      const view = createControlEngineeringDiagramView(model);
      assert.equal(view.layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
      assert.equal(view.layout.routes.length, view.projection.edges.length);
      assert.ok(view.projection.nodes.length > 0);
      assert.ok(view.description && view.title);
    }
    const diagramQuestion = set.questions.find(question => question.diagramId);
    assert.ok(diagramQuestion, `No diagram-backed question in ${expected.id}`);
    const projected = buildSessionItems([{
      setId: set.id, setTitle: set.title, subject: set.subject, category: set.category,
      baseUrl: set.baseUrl, item: diagramQuestion
    }])[0];
    assert.deepEqual(projected.sourcePage, diagramQuestion.sourcePage);
    assert.ok(projected.explanation);
    assert.equal(projected.diagramId, diagramQuestion.diagramId);
    assert.ok(projected.diagram);
    assert.equal(projected.diagramAlt, diagramQuestion.diagramAlt);
    loadedControlBanks.set(expected.id, set);
  }

  // Authored explanations and page references survive session projection and
  // participate in the source fingerprint used to reject stale restorations.
  const foundationSet = loadedControlBanks.get("mcq_control_engineering_foundations_01");

  const supplementalFoundations = foundationSet.questions.filter(question => question.provenance === "supplemental_principles");
  assert.equal(supplementalFoundations.length, 40, "Foundations bank must retain its separately attributed principles expansion");
  assert.deepEqual(supplementalFoundations.map(question => question.id), Array.from({ length: 40 }, (_, index) => index + 135));
  assert.ok(supplementalFoundations.every(question => Array.isArray(question.sourcePage) && question.sourcePage.length === 0));
  assert.ok(foundationSet.questions.filter(question => question.id <= 134).every(question => !question.provenance),
    "Existing lecture-grounded questions must retain their original provenance classification");
  const provenanceQuestion = foundationSet.questions[0];
  const provenanceEntry = {
    setId: foundationSet.id,
    setTitle: foundationSet.title,
    baseUrl: foundationSet.baseUrl,
    item: provenanceQuestion
  };
  const [projectedQuestion] = buildSessionItems([provenanceEntry]);
  assert.equal(projectedQuestion.explanation, provenanceQuestion.explanation);
  assert.deepEqual(projectedQuestion.sourcePage, provenanceQuestion.sourcePage);
  const savedQuestionProjection = [{
    setId: foundationSet.id,
    questionId: provenanceQuestion.id,
    displayedOptionIndices: projectedQuestion.displayedOptionIndices,
    sourceFingerprint: projectedQuestion.sourceFingerprint
  }];
  assert.equal(
    restoreSessionItems([provenanceEntry], savedQuestionProjection)[0].explanation,
    provenanceQuestion.explanation
  );
  assert.throws(() => restoreSessionItems([{
    ...provenanceEntry,
    item: { ...provenanceQuestion, explanation: `${provenanceQuestion.explanation} Changed.` }
  }], savedQuestionProjection), McqSourceChangedError);
  assert.throws(() => restoreSessionItems([{
    ...provenanceEntry,
    item: { ...provenanceQuestion, sourcePage: [...provenanceQuestion.sourcePage, 46] }
  }], savedQuestionProjection), McqSourceChangedError);

  const diagramQuestion = foundationSet.questions.find(question => question.diagramId);
  assert.ok(diagramQuestion?.diagram);
  const diagramEntry = { ...provenanceEntry, item: diagramQuestion };
  const [projectedDiagram] = buildSessionItems([diagramEntry]);
  const savedDiagramProjection = [{
    setId: foundationSet.id,
    questionId: diagramQuestion.id,
    displayedOptionIndices: projectedDiagram.displayedOptionIndices,
    sourceFingerprint: projectedDiagram.sourceFingerprint
  }];
  assert.equal(projectedDiagram.diagramId, diagramQuestion.diagramId);
  assert.throws(() => restoreSessionItems([{
    ...diagramEntry,
    item: {
      ...diagramQuestion,
      diagram: { ...diagramQuestion.diagram, description: diagramQuestion.diagram.description + " Changed." }
    }
  }], savedDiagramProjection), McqSourceChangedError);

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
    const manifestSummaries = getMcqManifestReviewSummary([
      { id: setId, count: 5 },
      { id: "unassessed-bank", count: 3 }
    ]);
    assert.deepEqual(manifestSummaries, [
      { id: setId, total: 5, seen: 1, weak: 1, mastery: oneCorrect },
      { id: "unassessed-bank", total: 3, seen: 0, weak: 0, mastery: 0 }
    ], "Bank progress is projected for every manifest, not only selected banks.");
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

    const seeded = seed => {
      let state = seed >>> 0;
      return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
    };
    const laneBanks = [
      { id: "__quota_bank_a__", questions: [{ id: 1 }, { id: 2 }] },
      { id: "__quota_bank_b__", questions: [{ id: 1 }, { id: 3 }] }
    ];
    const firstPlanSelection = selectBatch(laneBanks, 4, { random: seeded(7123) });
    const secondPlanSelection = selectBatch(laneBanks, 4, { random: seeded(7123) });
    assert.deepEqual(firstPlanSelection, secondPlanSelection,
      "the same seed and bank scope must produce the same MCQ lane order");
    assert.equal(new Set(firstPlanSelection.map(entry => `${entry.setId}::${entry.item.id}`)).size, 4,
      "identical question IDs in different banks remain distinct identities");

    recordQuestionAttempt(setId, 1, false);
    assert.ok(getQuestionMastery(setId, 1) < oneCorrect, "A wrong response should lower the estimate");
  } finally {
    const current = readMcqMasteryStore();
    keys.forEach(key => delete current[key]);
    Object.assign(current, previous);
    writeMcqMasteryStore(current);
  }

  // Algebra / Advanced Algebra supplemental bank: source integrity, coverage,
  // provenance, and independent numerical answer fixtures.
  const algebraPath = new URL("../src/mcq/mathematics/algebra/set.json", import.meta.url);
  const algebraBank = JSON.parse(fs.readFileSync(algebraPath, "utf8"));
  assert.equal(algebraBank.id, "mcq_mathematics_algebra_01");
  assert.equal(algebraBank.subject, "Mathematics");
  assert.equal(algebraBank.category, "Algebra");
  assert.equal(algebraBank.questions.length, 96);
  assert.equal(new Set(algebraBank.questions.map(question => question.id)).size, 96,
    "Algebra question IDs must be unique");
  const algebraSections = new Map();
  const algebraWording = new Set();
  for (const question of algebraBank.questions) {
    assert.ok(Number.isSafeInteger(question.id) && question.id > 0);
    assert.ok(typeof question.section === "string" && question.section.trim());
    algebraSections.set(question.section, (algebraSections.get(question.section) || 0) + 1);
    assert.ok(typeof question.q === "string" && question.q.trim());
    assert.equal(question.options.length, 4, `Question ${question.id} must have four options`);
    assert.equal(new Set(question.options).size, 4, `Question ${question.id} has duplicate options`);
    assert.equal(question.options.filter(option => option === question.answer).length, 1,
      `Question ${question.id} must have exactly one keyed correct option`);
    assert.ok(typeof question.explanation === "string" && question.explanation.trim(),
      `Question ${question.id} needs a worked explanation`);
    assert.equal(question.provenance, "supplemental_principles");
    assert.deepEqual(question.sourcePage, [],
      `Question ${question.id} must not claim a textbook PDF page`);
    const normalized = question.q.replace(/\s+/g, " ").trim().toLowerCase();
    assert.ok(!algebraWording.has(normalized), `Duplicate algebra question wording: ${question.q}`);
    algebraWording.add(normalized);
  }
  assert.equal(algebraSections.size, 12, "Algebra coverage must retain all 12 declared sections");
  assert.ok([...algebraSections.values()].every(count => count === 8),
    "Each algebra foundation section must contain eight questions");
  assert.ok(algebraBank.source?.references?.some(reference =>
    reference.url === "https://openstax.org/details/books/college-algebra-2e"));
  assert.ok(algebraBank.source?.references?.some(reference =>
    reference.url === "https://openstax.org/details/books/algebra-and-trigonometry-2e"));
  assert.match(algebraBank.source.coverage, /independently authored/i);
  assert.match(algebraBank.source.coverage, /not copied/i);

  // Independent spot oracles span the section families and guard against
  // accidental answer-key drift in representative arithmetic/algebra items.
  const algebraById = new Map(algebraBank.questions.map(question => [question.id, question]));
  const algebraAnswerOracles = new Map([
    [1, "0"], [2, "31"], [8, "2/3"], [9, "20 L"],
    [10, "₱680"], [12, "25%"], [17, "5.6 × 10⁻⁴"],
    [19, "6 × 10⁷"], [27, "12x"], [33, "4x² − 5x − 1"],
    [41, "(x + 3)(x + 4)"], [49, "x + 3"],
    [57, "5"], [59, "x < −3"], [65, "x = 6, y = 3"],
    [73, "x = 2 or x = 3"], [81, "7"],
    [89, "−1"], [90, "7 − 3i"], [91, "5"], [96, "80"]
  ]);
  for (const [questionId, expectedAnswer] of algebraAnswerOracles) {
    assert.equal(algebraById.get(questionId)?.answer, expectedAnswer,
      `Independent answer oracle failed for Algebra question ${questionId}`);
  }

  await runCustomStoreTests();
}
