import {
  buildSessionItems,
  classifyOptionsGrid,
  getQuestionSourceFingerprint,
  getSetsReviewSummary,
  restoreSessionItems,
  selectBatch,
  McqSourceChangedError
} from "../../src/mcq/engine.js";
import { parseZipArchive } from "../../src/mcq/zip_reader.js";
import { listCustomManifests, loadCustomSet } from "../../src/mcq/custom_store.js";
import { MCQ_MANIFEST, loadMcqSet } from "../../src/mcq/index.js";
import type {
  McqQuestion,
  McqQuestionProjection,
  McqSet,
  McqSessionItem
} from "../../src/mcq/mcq_types.js";

const question: McqQuestion = {
  id: "q1",
  q: "A test question",
  options: ["A", "B", "C", "D"],
  answer: "A"
};
const numericQuestion: McqQuestion = { id: 1, q: "Numeric source identifier", options: ["A", "B"], answer: "A" };
const set: McqSet = {
  id: "set-1",
  title: "Sample",
  questions: [question, numericQuestion]
};
const packed = selectBatch([set], 10);
const sessionItems: McqSessionItem[] = buildSessionItems(packed);
const projections: McqQuestionProjection[] = sessionItems.map(item => ({
  setId: item.setId,
  questionId: String(item.item.id),
  sourceFingerprint: getQuestionSourceFingerprint(item),
  displayedOptionIndices: item.displayedOptionIndices
}));
const restored: McqSessionItem[] = restoreSessionItems(packed, projections);
const grid = classifyOptionsGrid(question.options);
const summaries = getSetsReviewSummary([set]);
const zip = parseZipArchive(new ArrayBuffer(0));
const manifests = listCustomManifests();
const customSet = loadCustomSet("custom");
const knownSet = loadMcqSet(MCQ_MANIFEST[0]?.id ?? "missing");
const changedError = new McqSourceChangedError();
const changedErrorCode: "MCQ_SOURCE_CHANGED" = changedError.code;
void [restored, grid, summaries, zip, manifests, customSet, knownSet, changedError, changedErrorCode];
