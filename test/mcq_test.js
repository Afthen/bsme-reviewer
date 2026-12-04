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
  getSetsReviewSummary, selectBatch
} from "../src/mcq/engine.js";
import { readMcqMasteryStore, writeMcqMasteryStore } from "../src/mastery/storage.js";
import { parseZipArchive } from "../src/mcq/zip_reader.js";
import { renderMcqStudyView } from "../src/ui/mcq_study_view.js";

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



  // Control Engineering banks are source-audited and retain page-level provenance.
  const controlBanks = [
    {
      id: "mcq_control_engineering_foundations_01",
      path: "src/mcq/control_engineering/foundations/set.json",
      category: "Foundations & Process Control", minQuestions: 134, pageCount: 47,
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
    for (const figure of raw.source.diagramPages) {
      const figurePath = new URL(figure.asset, new URL(`../src/mcq/control_engineering/${expected.id.endsWith("foundations_01") ? "foundations" : expected.id.endsWith("plc_01") ? "plc" : "block_diagrams"}/`, import.meta.url));
      assert.ok(fs.existsSync(figurePath), `Missing source-derived diagram asset: ${figure.asset}`);
      assert.equal(figure.kind, "vector redraw");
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
      assert.ok(typeof question.explanation === "string" && question.explanation.trim(),
        `Question ${question.id} in ${expected.id} lacks an explanation`);
      assert.ok(Array.isArray(question.sourcePage) && question.sourcePage.length > 0,
        `Question ${question.id} in ${expected.id} lacks source page attribution`);
      if (question.image) {
        const image = typeof question.image === "string" ? { src: question.image, alt: question.imageAlt || "" } : question.image;
        assert.ok(typeof image.src === "string" && image.src.startsWith("./assets/"));
        assert.ok(typeof image.alt === "string" && image.alt.trim(),
          `Question ${question.id} in ${expected.id} has a diagram without accessible alt text`);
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
    const diagramQuestion = set.questions.find(question => question.image);
    assert.ok(diagramQuestion, `No diagram-backed question in ${expected.id}`);
    const projected = buildSessionItems([{
      setId: set.id, setTitle: set.title, subject: set.subject, category: set.category,
      baseUrl: set.baseUrl, item: diagramQuestion
    }])[0];
    assert.deepEqual(projected.sourcePage, diagramQuestion.sourcePage);
    assert.ok(projected.explanation);
    assert.ok(projected.imageSrc);
    assert.ok(projected.imageAlt);
    loadedControlBanks.set(expected.id, set);
  }

  // Authored explanations and page references survive session projection and
  // participate in the source fingerprint used to reject stale restorations.
  const foundationSet = loadedControlBanks.get("mcq_control_engineering_foundations_01");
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

  // Study explanations remain hidden before commitment and appear after an
  // answer, with the question bank and PDF page citation rendered as text.
  const previousDocument = globalThis.document;
  class FakeMcqElement {
    constructor(tag) {
      this.tagName = tag;
      this.children = [];
      this.listeners = {};
      this.attributes = {};
      this.classList = { add() {}, remove() {}, toggle() {} };
      this.disabled = false;
      this._textContent = "";
      this._innerHTML = "";
    }
    set innerHTML(value) {
      this._innerHTML = String(value);
      if (value === "") this.children = [];
    }
    get innerHTML() { return this._innerHTML; }
    set textContent(value) { this._textContent = String(value); this.children = []; }
    get textContent() {
      return this._textContent + this.children.map(child => child.textContent).join("");
    }
    append(...nodes) { this.children.push(...nodes); }
    appendChild(node) { this.children.push(node); return node; }
    addEventListener(type, callback) { this.listeners[type] = callback; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
  }
  globalThis.document = {
    createElement: tag => new FakeMcqElement(tag),
    getElementById: () => null
  };
  try {
    const viewItem = {
      q: "Which loop returns output to the input?",
      options: ["Feedback", "Open loop", "Feed-forward only", "No loop"],
      answer: "A",
      seen: 0,
      setTitle: "Study View Test Bank",
      explanation: "Feedback returns a measured output to the input for comparison.",
      sourcePage: [6]
    };
    const renderStudyQuestion = answers => {
      const stage = new FakeMcqElement("main");
      renderMcqStudyView(stage, {
        sessionItems: [viewItem],
        currentIndex: 0,
        answers,
        timedOutItems: new Set(),
        isPaused: false,
        letters: ["A", "B", "C", "D"],
        getQuestionMastery: () => 0,
        renderQuestionMedia: () => null,
        onSelectOption() {},
        onPrevious() {},
        onNext() {}
      });
      return stage;
    };
    const flatten = node => [node, ...node.children.flatMap(flatten)];
    const unansweredView = flatten(renderStudyQuestion({}));
    assert.equal(unansweredView.some(node => node.className === "mcq-answer-explanation"), false);
    const answeredView = flatten(renderStudyQuestion({ 0: "A" }));
    const feedback = answeredView.find(node => node.className === "mcq-answer-explanation");
    assert.ok(feedback, "the explanation is revealed after answer commitment");
    assert.match(feedback.textContent, /Feedback returns a measured output/);
    assert.match(feedback.textContent, /Study View Test Bank/);
    assert.match(feedback.textContent, /PDF page 6/);

    const incorrectView = flatten(renderStudyQuestion({ 0: "B" }));
    const incorrectFeedback = incorrectView.find(node => node.className === "mcq-answer-explanation");
    assert.ok(incorrectFeedback, "the explanation also appears after an incorrect committed answer");
    assert.match(incorrectFeedback.textContent, /PDF page 6/);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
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
}
