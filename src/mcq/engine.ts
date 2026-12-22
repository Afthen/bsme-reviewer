/**
 * src/mcq/engine.js
 * MCQ session builder, adaptive choice layout classifier, and phi-based mastery tracking.
 */

import {
  phi, fib, MASTERY_PRIOR_MEAN, MASTERY_PRIOR_STRENGTH
} from "../mastery/constants.js";
import { readMcqMasteryStore, appendMcqMasteryAttempt } from "../mastery/storage.js";
import { generateProblem } from "../core/problem_gen.js";
import { fmtSigFig } from "../core/dimensions.js";
import type { GeneratedProblem } from "../core/problem_types.js";

import type {
  McqManifestEntry,
  McqManifestReviewSummary,
  McqMasteryRecord,
  McqOptionGridClass,
  McqPackedQuestion,
  McqQuestion,
  McqQuestionProjection,
  McqSessionItem,
  McqSet,
  McqSetReviewSummary
} from "./mcq_types.js";

interface OptionEntry {
  text: string;
  isCorrect: boolean;
  originalIndex: number;
}

interface McqManifestSummaryAccumulator extends McqManifestReviewSummary {
  _practiced: number;
  _masterySum: number;
}



const LETTERS = ["A", "B", "C", "D", "E", "F"];
const MCQ_WINDOW = fib(5); // 5-attempt window

export function normalizeText(str: unknown): string {
  return String(str ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function getAnswerText(item: McqQuestion | null | undefined): string {
  if (!item) return "";
  const opts = item.options || [];
  const rawAns = String(item.answer || item.correctAnswer || "").trim();
  if (!rawAns) return opts[0] !== undefined ? String(opts[0]).trim() : "";

  const normAns = normalizeText(rawAns);
  for (const opt of opts) {
    if (normalizeText(opt) === normAns) return String(opt).trim();
  }

  const letterMatch = rawAns.match(/\b([A-Za-z])\b/);
  if (letterMatch) {
    const letter = letterMatch[1];
    if (!letter) return rawAns;
    const idx = letter.toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < opts.length) return String(opts[idx]).trim();
  }

  const numMatch = rawAns.match(/\b(\d+)\b/);
  if (numMatch) {
    const digits = numMatch[1];
    if (!digits) return rawAns;
    const n = parseInt(digits, 10);
    if (n >= 0 && n < opts.length) return String(opts[n]).trim();
    if (n >= 1 && n <= opts.length) return String(opts[n - 1]).trim();
  }

  return rawAns;
}

function resolveCorrectIndex(item: Partial<McqQuestion> | null | undefined, opts: readonly string[]): number {
  const rawAns = String(item?.answer || item?.correctAnswer || "").trim();
  if (!rawAns) return 0;

  const normAns = normalizeText(rawAns);
  const byText = opts.findIndex(o => normalizeText(o) === normAns);
  if (byText !== -1) return byText;

  const letterMatch = rawAns.match(/\b([A-Za-z])\b/);
  if (letterMatch) {
    const letter = letterMatch[1];
    if (!letter) return 0;
    const idx = letter.toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < opts.length) return idx;
  }

  const numMatch = rawAns.match(/\b(\d+)\b/);
  if (numMatch) {
    const digits = numMatch[1];
    if (!digits) return 0;
    const n = parseInt(digits, 10);
    if (n >= 0 && n < opts.length) return n;
    if (n >= 1 && n <= opts.length) return n - 1;
  }

  return 0;
}

function applyShufflePartition(entries: OptionEntry[], shuffleGroups: unknown): OptionEntry[] {
  const n = entries.length;
  const groups: number[][] = Array.isArray(shuffleGroups)
    ? (shuffleGroups as unknown[]).map(group => [...new Set(Array.isArray(group) ? group as number[] : [])].filter(i => Number.isInteger(i) && i >= 0 && i < n))
    : [entries.map((_, i) => i)];

  const inAnyGroup = new Set<number>();
  const groupOf = new Map<number, number>();
  groups.forEach((g, gIdx) => {
    g.forEach(i => {
      if (!inAnyGroup.has(i)) {
        inAnyGroup.add(i);
        groupOf.set(i, gIdx);
      }
    });
  });

  if (n <= 4) {
    const result = [...entries];
    for (const g of groups) {
      if (g.length <= 1) continue;
      const shuffled = shuffleArray(g.map(i => entries[i]).filter((entry): entry is OptionEntry => Boolean(entry)));
      g.forEach((slotIdx, k) => {
        const replacement = shuffled[k];
        if (replacement) result[slotIdx] = replacement;
      });
    }
    return result;
  }

  // Pool > 4: keep pinned items in relative order, sample remaining slots from groups
  const targetLen = 4;
  const pinnedIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!inAnyGroup.has(i)) pinnedIndices.push(i);
  }

  const availableSlots = Math.max(0, targetLen - pinnedIndices.length);
  const groupSamples: Array<{ correctEntry: OptionEntry | undefined; distractors: OptionEntry[] }> = groups.map(g => {
    const pool = g.map(i => entries[i]).filter((entry): entry is OptionEntry => Boolean(entry));
    const correctEntry = pool.find(e => e.isCorrect);
    const seen = new Set(correctEntry ? [normalizeText(correctEntry.text)] : []);
    const distractors: OptionEntry[] = [];
    for (const e of pool) {
      const norm = normalizeText(e.text);
      if (!e.isCorrect && !seen.has(norm)) {
        seen.add(norm);
        distractors.push(e);
      }
    }
    return { correctEntry, distractors };
  });

  // Allocate slots across groups
  let remaining = availableSlots;
  const quotas = groups.map(() => 0);
  groups.forEach((g, idx) => {
    if (remaining <= 0) return;
    const sample = groupSamples[idx];
    if (sample?.correctEntry) {
      quotas[idx] = 1;
      remaining--;
    }
  });
  let gCursor = 0;
  let guard = 0;
  while (remaining > 0 && groups.length > 0 && guard < 100) {
    const idx = gCursor % groups.length;
    const sample = groupSamples[idx];
    if (!sample) { gCursor++; guard++; continue; }
    const cap = (sample.correctEntry ? 1 : 0) + sample.distractors.length;
    const quota = quotas[idx] ?? 0;
    if (quota < cap) {
      quotas[idx] = quota + 1;
      remaining--;
    }
    gCursor++;
    guard++;
  }

  const sampledByGroup: OptionEntry[][] = groups.map((_, idx) => {
    const q = quotas[idx] ?? 0;
    const sample = groupSamples[idx];
    if (!sample) return [];
    const { correctEntry, distractors } = sample;
    const chosen: OptionEntry[] = [];
    if (correctEntry && q > 0) chosen.push(correctEntry);
    const need = Math.max(0, q - chosen.length);
    chosen.push(...shuffleArray(distractors).slice(0, need));
    return shuffleArray(chosen);
  });

  const groupHeads = groups.map(() => 0);
  const finalEntries: OptionEntry[] = [];
  for (let i = 0; i < n && finalEntries.length < targetLen; i++) {
    if (!inAnyGroup.has(i)) {
      const pinned = entries[i];
      if (pinned) finalEntries.push(pinned);
    } else {
      const gIdx = groupOf.get(i);
      const list = gIdx === undefined ? [] : (sampledByGroup[gIdx] ?? []);
      if (gIdx !== undefined) {
        const groupHead = groupHeads[gIdx] ?? 0;
        const nextEntry = list[groupHead];
        if (nextEntry) {
          finalEntries.push(nextEntry);
          groupHeads[gIdx] = groupHead + 1;
        }
      }
    }
  }
  return finalEntries;
}

export function shuffleArray<T extends {}>(arr: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const current = copy[i];
    const target = copy[j];
    if (current === undefined || target === undefined) continue;
    copy[i] = target;
    copy[j] = current;
  }
  return copy;
}

function getMcqKey(setId: string, qId: string): string {
  return `${setId}::${qId}`;
}

export function getQuestionRecord(setId: string, qId: string): McqMasteryRecord {
  const store = readMcqMasteryStore();
  return store[getMcqKey(setId, qId)] || { attempts: [], seen: 0 };
}

function questionMasteryFromRecord(record: Partial<McqMasteryRecord> | null | undefined): number {
  const history = Array.isArray(record?.attempts) ? record.attempts : [];
  if (history.length === 0) return 0;

  const attempts = history.slice(-MCQ_WINDOW);
  let weightSum = 0;
  let successWeight = 0;
  for (let i = 0; i < attempts.length; i++) {
    const weight = phi(-(attempts.length - 1 - i));
    weightSum += weight;
    if (attempts[i]) successWeight += weight;
  }

  const observedMastery = weightSum > 0 ? successWeight / weightSum : MASTERY_PRIOR_MEAN;
  const confidence = history.length / (history.length + MASTERY_PRIOR_STRENGTH);
  return MASTERY_PRIOR_MEAN + confidence * (observedMastery - MASTERY_PRIOR_MEAN);
}

export function getQuestionMastery(setId: string, qId: string): number {
  return questionMasteryFromRecord(getQuestionRecord(setId, qId));
}

export function recordQuestionAttempt(setId: string, qId: string, success: boolean): void {
  appendMcqMasteryAttempt(setId, qId, success);
}

/**
 * Summarize multiple banks from one mastery-store snapshot. Bulk callers must
 * not reparse the full localStorage projection once per question or statistic.
 */
export function getSetsReviewSummary(setObjects: readonly McqSet[] = []): McqSetReviewSummary[] {
  if (!Array.isArray(setObjects) || setObjects.length === 0) return [];
  const store = readMcqMasteryStore();
  return setObjects.map(setObj => {
    const questions = setObj?.questions || [];
    let seen = 0;
    let weak = 0;
    let practiced = 0;
    let masterySum = 0;

    for (const question of questions) {
      const record = store[getMcqKey(setObj.id, question.id)];
      const mastery = questionMasteryFromRecord(record);

      if (record && record.seen > 0) {
        seen++;
        if (mastery < phi(-1)) weak++;
      }
      if (Array.isArray(record?.attempts) && record.attempts.length > 0) {
        practiced++;
        masterySum += mastery;
      }
    }

    return {
      id: setObj?.id,
      total: questions.length,
      seen,
      weak,
      mastery: practiced > 0 ? masterySum / practiced : 0
    };
  });
}

export function getSetMastery(setObj: McqSet): number {
  return getSetsReviewSummary([setObj])[0]?.mastery ?? 0;
}

/**
 * Build a bank-level projection directly from the MCQ ledger and manifest
 * denominators. This avoids loading every bank's question payload merely to
 * display progress in the curriculum tree.
 */
export function getMcqManifestReviewSummary(manifests: readonly McqManifestEntry[] = []): McqManifestReviewSummary[] {
  if (!Array.isArray(manifests) || manifests.length === 0) return [];
  const summaries = new Map<string, McqManifestSummaryAccumulator>();
  for (const manifest of manifests) {
    const total = Number.isSafeInteger(manifest?.count) ? Math.max(0, manifest.count) : 0;
    summaries.set(manifest.id, {
      id: manifest.id,
      total,
      seen: 0,
      weak: 0,
      mastery: 0,
      _practiced: 0,
      _masterySum: 0
    });
  }

  const store = readMcqMasteryStore();
  for (const [key, record] of Object.entries(store)) {
    const separator = key.indexOf("::");
    if (separator <= 0) continue;
    const summary = summaries.get(key.slice(0, separator));
    if (!summary) continue;
    const mastery = questionMasteryFromRecord(record);
    if ((record?.seen ?? 0) > 0) summary.seen++;
    if (Array.isArray(record?.attempts) && record.attempts.length > 0) {
      summary._practiced++;
      summary._masterySum += mastery;
      if (mastery < phi(-1)) summary.weak++;
    }
  }

  return [...summaries.values()].map(({ _practiced, _masterySum, ...summary }) => ({
    ...summary,
    mastery: _practiced > 0 ? _masterySum / _practiced : 0
  }));
}


export function getSetStats(setObj: McqSet): Pick<McqSetReviewSummary, "total" | "seen" | "weak"> {
  const summary = getSetsReviewSummary([setObj])[0];
  return summary
    ? { total: summary.total, seen: summary.seen, weak: summary.weak }
    : { total: 0, seen: 0, weak: 0 };
}

export function resolveQuestionImage(item: McqQuestion, setBaseUrl: string | null = null): string | null {
  const raw = typeof item?.image === "string" ? item.image : item?.image?.src;
  if (!raw) return null;
  if (/^(https?:|data:image\/|blob:)/i.test(raw)) return raw;
  if (setBaseUrl) return new URL(raw.replace(/^\.\//, ""), setBaseUrl).href;
  return raw;
}

/**
 * Classifies option layout to minimize vertical height per item:
 *   "cols-4" (1x4) | "cols-2" (2x2) | "cols-1" (4x1)
 */
export function classifyOptionsGrid(options: readonly string[] = []): McqOptionGridClass {
  if (options.length !== 4) return "cols-1";
  const maxLen = Math.max(
    ...options.map(opt =>
      String(opt)
        .replace(/\$+/g, "")
        .replace(/\\text\{([^}]*)\}/g, "$1")
        .replace(/\\[a-zA-Z]+/g, "x")
        .trim().length
    )
  );
  if (maxLen <= 16) return "cols-4";
  if (maxLen <= 42) return "cols-2";
  return "cols-1";
}

export function selectBatch(sets: readonly McqSet[] = [], size = 25, { random = Math.random }: { random?: () => number } = {}): McqPackedQuestion[] {
  const store = readMcqMasteryStore();
  const pool: McqPackedQuestion[] = [];
  for (const setObj of sets) {
    for (const q of setObj.questions || []) {
      const rec = store[getMcqKey(setObj.id, q.id)] || { attempts: [], seen: 0 };
      const mastery = questionMasteryFromRecord(rec);
      pool.push({
        setId: setObj.id,
        setTitle: setObj.title,
        baseUrl: setObj.baseUrl || null,
        item: q,
        seen: rec.seen || 0,
        mastery
      });
    }
  }

  const fresh = shuffleArray(pool.filter(p => p.seen === 0), random);
  const seen = pool.filter(p => p.seen > 0)
    .map(item => ({ item, tieBreak: random() }))
    .sort((a, b) => (a.item.mastery - b.item.mastery) || (a.tieBreak - b.tieBreak))
    .map(entry => entry.item);

  const ordered = [...fresh, ...seen];
  const limit = size > 0 ? Math.min(size, ordered.length) : ordered.length;
  return ordered.slice(0, limit);
}

function stableSerialize(value: unknown): string {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map(key => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(",")}}`;
}

function fingerprintHash(value: string): string {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193) >>> 0;
    second = Math.imul(second ^ code, 0x85ebca6b) >>> 0;
  }
  return `${first.toString(16).padStart(8, "0")}${second.toString(16).padStart(8, "0")}`;
}

/**
 * Non-cryptographic change detector for the source fields that affect MCQ
 * display and grading. It is an integrity fingerprint, not an authentication token.
 */
export function getQuestionSourceFingerprint(entry: McqPackedQuestion): string {
  const item = entry?.item || {};
  const rawOptions = (item.options || []).map(option => String(option).trim());
  const source = {
    setId: entry?.setId ?? null,
    questionId: item.id ?? null,
    question: item.q ?? null,
    options: rawOptions,
    correctOptionIndex: resolveCorrectIndex(item, rawOptions),
    shuffle: item.shuffle ?? null,
    image: item.image ?? null,
    imageAlt: item.imageAlt ?? null,
    diagramId: item.diagramId ?? null,
    diagramAlt: item.diagramAlt ?? null,
    diagramFingerprint: item.diagram ? fingerprintHash(stableSerialize(item.diagram)) : null,
    ...(item.explanation !== undefined ? { explanation: item.explanation } : {}),
    ...(item.sourcePage !== undefined ? { sourcePage: item.sourcePage } : {}),
    baseUrl: entry?.baseUrl ?? null
  };
  return `mcq-v1-${fingerprintHash(stableSerialize(source))}`;
}

export class McqSourceChangedError extends Error {
  readonly code: "MCQ_SOURCE_CHANGED" = "MCQ_SOURCE_CHANGED";

  constructor(message = "The MCQ source no longer matches the saved study snapshot.") {
    super(message);
    this.name = "McqSourceChangedError";
  }
}

function buildSessionItem(entry: McqPackedQuestion, displayedOptionIndices: readonly number[] | null = null): McqSessionItem {
  const item = entry.item;
  const imageSrc = resolveQuestionImage(item, entry.baseUrl);
  const imageAlt = typeof item.image === "object" ? (item.image?.alt || "") : (item.imageAlt || "");
  const diagram = item.diagram ?? null;
  const diagramId = item.diagramId ?? null;
  const diagramAlt = item.diagramAlt ?? imageAlt ?? null;

  const rawOpts = (item.options || []).map(option => String(option).trim());
  const correctOrigIdx = resolveCorrectIndex(item, rawOpts);
  const entries = rawOpts.map((text, index) => ({
    text,
    isCorrect: index === correctOrigIdx,
    originalIndex: index
  }));
  const fingerprint = getQuestionSourceFingerprint(entry);
  let finalEntries;

  if (displayedOptionIndices === null) {
    finalEntries = applyShufflePartition(entries, item.shuffle);
  } else {
    if (!Array.isArray(displayedOptionIndices) || displayedOptionIndices.length === 0 ||
        displayedOptionIndices.some(index => !Number.isSafeInteger(index) || index < 0 || index >= entries.length) ||
        new Set(displayedOptionIndices).size !== displayedOptionIndices.length ||
        (correctOrigIdx >= 0 && !displayedOptionIndices.includes(correctOrigIdx))) {
      throw new TypeError("Invalid saved MCQ displayed-option projection.");
    }
    finalEntries = displayedOptionIndices.map(index => {
      const selected = entries[index];
      if (!selected) throw new TypeError("Invalid saved MCQ displayed-option projection.");
      return selected;
    });
  }

  const correctIdx = finalEntries.findIndex(option => option.isCorrect);
  const options = finalEntries.map(option => option.text);
  return {
    ...entry,
    q: item.q,
    imageSrc,
    imageAlt,
    diagramId,
    diagramAlt,
    diagram,
    explanation: item.explanation ?? null,
    sourcePage: item.sourcePage?.slice() ?? null,
    options,
    answer: LETTERS[correctIdx >= 0 ? correctIdx : 0] || "A",
    gridClass: classifyOptionsGrid(options),
    displayedOptionIndices: finalEntries.map(option => option.originalIndex),
    sourceFingerprint: fingerprint
  };
}

export function buildSessionItems(packedList: readonly McqPackedQuestion[] = []): McqSessionItem[] {
  return packedList.map(entry => buildSessionItem(entry));
}

/**
 * Rebuild a saved MCQ block from current bank records without reshuffling.
 * Saved projections contain only question identity, option indices, and a
 * source fingerprint; question content continues to come from the bank.
 */
export function restoreSessionItems(packedList: readonly McqPackedQuestion[] = [], savedProjections: readonly McqQuestionProjection[] = []): McqSessionItem[] {
  if (!Array.isArray(packedList) || !Array.isArray(savedProjections) ||
      packedList.length !== savedProjections.length) {
    throw new TypeError("Saved MCQ projections do not match the materialized question list.");
  }

  const projectionByKey = new Map<string, McqQuestionProjection>();
  for (const projection of savedProjections) {
    if (!projection || projection.setId === undefined || projection.questionId === undefined ||
        typeof projection.sourceFingerprint !== "string" ||
        !Array.isArray(projection.displayedOptionIndices)) {
      throw new TypeError("Invalid saved MCQ question projection.");
    }
    const key = getMcqKey(projection.setId, projection.questionId);
    if (projectionByKey.has(key)) throw new TypeError("Duplicate saved MCQ question projection.");
    projectionByKey.set(key, projection);
  }

  return packedList.map(entry => {
    const key = getMcqKey(entry?.setId, entry?.item?.id);
    const projection = projectionByKey.get(key);
    if (!projection) throw new McqSourceChangedError("A saved MCQ question is missing from the restored bank.");
    if (getQuestionSourceFingerprint(entry) !== projection.sourceFingerprint) {
      throw new McqSourceChangedError();
    }
    return buildSessionItem(entry, projection.displayedOptionIndices);
  });
}



export type NumericalMcqTopic = Parameters<typeof generateProblem>[0];
export type NumericalMcqMastery = Parameters<typeof generateProblem>[1];
export type NumericalMcqGenerationOptions = Parameters<typeof generateProblem>[2];

function numericalOptionValue(value: number): string {
  return fmtSigFig(value, 5, false);
}

function numericalQuestionFingerprint(problem: GeneratedProblem, target: number): string {
  const source = JSON.stringify([
    problem.topicId,
    problem.goalVar,
    problem.statement,
    target,
    problem.givens.map(key => [key, problem.system[key]])
  ]);
  let hash = 0x811c9dc5;
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Project a physically validated generated problem into the ordinary MCQ
 * question contract. The generator remains the only numerical oracle; MCQ
 * scoring and persistence continue to use their existing independent ledger.
 */
export function createNumericalMcq(problem: GeneratedProblem): McqQuestion {
  if (!problem || typeof problem !== "object" || !problem.goalVar) {
    throw new TypeError("A generated problem with a goal variable is required.");
  }
  const target = problem.system[problem.goalVar];
  if (typeof target !== "number" || !Number.isFinite(target)) {
    throw new RangeError("The generated problem target must be a finite numeric value.");
  }
  const metadata = problem.varsDb[problem.goalVar];
  if (!metadata) throw new RangeError("The generated problem target has no variable metadata.");

  const activeUnit = problem.system._u?.[problem.goalVar] || metadata.unit;
  const unit = typeof activeUnit === "string" && activeUnit !== "dimless" && activeUnit !== "ratio"
    ? activeUnit
    : "";
  const suffix = unit ? " " + unit : "";
  const format = (value: number): string => numericalOptionValue(value) + suffix;
  const correct = format(target);
  const candidates = target === 0
    ? [-1, 1, 2, -2, 5, -5]
    : [0.5, 2, 0.1, 10, 1.5, 0.75, -1, 1.25, 0.8].map(multiplier => target * multiplier);
  const distractors: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate) || candidate === target) continue;
    const option = format(candidate);
    if (option !== correct && !distractors.includes(option)) distractors.push(option);
    if (distractors.length === 3) break;
  }
  if (distractors.length !== 3) {
    throw new RangeError("Unable to construct three distinct numerical distractors for the generated target.");
  }

  const derivation = problem.solution.map((step, index) => {
    const formula = step.equationTex || step.formula || step.baseFormula || step.principle;
    return formula ? `${index + 1}. ${formula}` : "";
  }).filter(Boolean);
  const explanation = [
    `Generated solution for ${metadata.name || problem.goalVar}:`,
    ...derivation,
    `Therefore, the correct value is ${correct}.`
  ].join("\n");

  return Object.freeze({
    id: `generated-${problem.topicId}-${problem.goalVar}-${numericalQuestionFingerprint(problem, target)}`,
    q: problem.statement,
    options: [correct, ...distractors],
    answer: correct,
    explanation
  });
}

/** Generate a numerical MCQ by projecting the canonical engineering problem generator. */
export function generateNumericalMcq(
  topic: NumericalMcqTopic,
  getMastery: NumericalMcqMastery = () => 0,
  options: NumericalMcqGenerationOptions = {}
): McqQuestion {
  return createNumericalMcq(generateProblem(topic, getMastery, options));
}
