/**
 * test/mcq_test.js
 * Invariant & integration tests for MCQ mode, ZIP unpacking, image paths, and adaptive grid.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { deflateRawSync } from "node:zlib";
import { MCQ_MANIFEST, loadMcqSet } from "@mcq/index.js";
import {
  buildSessionItems, restoreSessionItems, McqSourceChangedError, classifyOptionsGrid, getQuestionMastery,
  getAnswerText, normalizeText, recordQuestionAttempt, getSetMastery, getSetStats,
  getSetsReviewSummary, getMcqManifestReviewSummary, selectBatch
} from "@mcq/engine.js";
import { readMcqMasteryStore, writeMcqMasteryStore, writeMcqMasteryReplicas } from "@mastery/storage.js";
import { parseZipArchive } from "@mcq/zip_reader.js";
import { listCustomManifests, loadCustomSet, deleteCustomSet } from "@mcq/custom_store.js";
import { MATH_DELIMITERS, typesetMath } from "@ui/math_typesetting.js";
import { createControlEngineeringDiagramView } from "@mcq/control_engineering/spatial_diagram.js";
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
      baseUrl: "https://example.invalid/assets/",
      questions: [
        { id: "q1", q: "What is \\(1+1\\)?", options: ["2", "3"], answer: "2", image: "https://example.invalid/track" },
        { id: "q2", q: "Choose the second option.", options: ["A", "B"], answer: 0, correctAnswer: "B" }
      ]
    },
    {
      id: "broken-set",
      title: "Broken legacy set",
      count: 1,
      isCustom: true,
      questions: [{ id: "q1", q: { html: "<script>bad</script>" }, options: ["A", "B"], answer: "A" }]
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
        count: 2,
        isCustom: true
      },
      {
        id: "broken-set",
        title: "Broken legacy set",
        count: 1,
        isCustom: true
      }
    ]);
    const loaded = await loadCustomSet("custom-set");
    assert.deepEqual(loaded, {
      id: "custom-set",
      title: "Custom Set",
      subject: "Thermodynamics",
      category: "Cycles",
      count: 2,
      isCustom: true,
      questions: [
        { id: "q1", q: "What is \\(1+1\\)?", options: ["2", "3"], answer: "2" },
        { id: "q2", q: "Choose the second option.", options: ["A", "B"], answer: "B" }
      ]
    });
    assert.equal(await loadCustomSet("broken-set"), null);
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


  // PIPE-CNS is the largest legacy MELE-facing bank family. Record its actual
  // structural and metadata coverage instead of inferring quality from bank counts.
  const pipeBanks = MCQ_MANIFEST.filter(entry => entry.subject === "PIPE-CNS");
  assert.equal(pipeBanks.length, 46, "PIPE-CNS registry bank count changed; review the MELE inventory");
  const pipeAudit = {
    bankCount: 0,
    questionCount: 0,
    missingExplanation: 0,
    missingSourcePage: 0,
    missingCompetencyMapping: 0,
    missingDifficulty: 0,
    missingCognitiveLevel: 0,
    duplicateStemCount: 0,
    duplicateStems: []
  };
  const pipeStems = new Map();
  for (const meta of pipeBanks) {
    const set = await loadMcqSet(meta.id);
    assert.ok(set && Array.isArray(set.questions), `PIPE-CNS bank failed to load: ${meta.id}`);
    assert.equal(set.questions.length, meta.count, `PIPE-CNS manifest count mismatch: ${meta.id}`);
    const questionIds = new Set();
    for (const question of set.questions) {
      assert.ok(typeof question.q === "string" && question.q.trim(), `Missing prompt in ${meta.id}`);
      assert.ok(Array.isArray(question.options) && question.options.length >= 2, `Missing options in ${meta.id}`);
      assert.ok(question.options.every(option => typeof option === "string" && option.trim()),
        `Invalid option in ${meta.id}`);
      assert.ok(question.id !== undefined && question.id !== null, `Missing question ID in ${meta.id}`);
      const questionId = String(question.id);
      assert.ok(!questionIds.has(questionId), `Duplicate question ID ${questionId} in ${meta.id}`);
      questionIds.add(questionId);
      const rawAnswer = question.answer ?? question.correctAnswer;
      assert.ok(rawAnswer !== undefined && rawAnswer !== null && String(rawAnswer).trim(),
        `Missing answer key in ${meta.id} question ${questionId}`);
      const answer = getAnswerText(question);
      assert.ok(question.options.some(option => normalizeText(option) === normalizeText(answer)),
        `Answer key does not resolve to an option in ${meta.id} question ${questionId}`);
      const normalizedOptions = question.options.map(normalizeText);
      assert.equal(new Set(normalizedOptions).size, normalizedOptions.length,
        `Duplicate answer options in ${meta.id} question ${questionId}`);

      if (!(typeof question.explanation === "string" && question.explanation.trim())) pipeAudit.missingExplanation += 1;
      if (!Array.isArray(question.sourcePage) || question.sourcePage.length === 0) pipeAudit.missingSourcePage += 1;
      if (!(question.prcCompetencyId || question.tosCompetencyId || question.competencyId)) pipeAudit.missingCompetencyMapping += 1;
      if (!(question.difficulty || question.difficultyLevel)) pipeAudit.missingDifficulty += 1;
      if (!(question.cognitiveLevel || question.cognitiveProcess)) pipeAudit.missingCognitiveLevel += 1;

      const stem = normalizeText(question.q);
      if (pipeStems.has(stem)) {
        pipeAudit.duplicateStemCount += 1;
        pipeAudit.duplicateStems.push({
          first: pipeStems.get(stem),
          duplicate: { bankId: meta.id, questionId }
        });
      } else {
        pipeStems.set(stem, { bankId: meta.id, questionId });
      }
    }
    pipeAudit.bankCount += 1;
    pipeAudit.questionCount += set.questions.length;
  }
  assert.equal(pipeAudit.questionCount, 1238, "PIPE-CNS question inventory changed; review the MELE baseline");
  console.log("PIPE-CNS legacy bank audit:", JSON.stringify(pipeAudit));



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
      id: 1,
      q: "Which option is correct?",
      options: ["Correct", "Distractor 1", "Distractor 2", "Distractor 3", "Distractor 4", "Distractor 5"],
      answer: "A"
    }
  };
  const [builtProjectionItem] = buildSessionItems([projectionSource]);
  const savedProjection = {
    setId: projectionSource.setId,
    questionId: String(projectionSource.item.id),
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
  writeMcqMasteryReplicas({});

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

  await runCustomStoreTests();
}
