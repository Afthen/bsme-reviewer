/**
 * Demo seed for `npm run see -- <screen>`.
 *
 * Writes synthetic learner data in the app's own localStorage format so every
 * named screen renders real content. The seed lives only in the throwaway
 * headless browser context created by scripts/see.ts; it never reads or writes
 * a real learner profile.
 *
 * The app has no learner streak model, so no streak data is seeded.
 */
import { LESSON_SEEN_STORAGE_KEY } from "@core/study/lesson_storage.js";
import { SELECTED_MCQS_KEY, SELECTED_TOPICS_KEY } from "@core/study/selection_storage.js";
import {
  DEFAULT_STUDY_ACTIVITY_TYPES,
  STUDY_ACTIVITY_STORAGE_KEY,
  STUDY_LAUNCH_MODE_STORAGE_KEY,
  STUDY_SESSION_SETTINGS_STORAGE_KEY
} from "@core/study/study_preferences.js";
import {
  STORAGE_KEY_MASTERY_DEVICE,
  STORAGE_KEY_MASTERY_REPLICAS,
  STORAGE_KEY_MASTERY_VECTOR,
  STORAGE_KEY_MCQ_REPLICAS
} from "@mastery/storage.js";
import { MCQ_MANIFEST, loadMcqSet } from "@mcq/index.js";
import { TOPIC_EQUATION_MANIFEST } from "@topics/index.js";

export const DEMO_DEVICE_ID = "device-see-demo-01";
export const DEMO_SCREENS = ["home", "study", "curriculum", "topic", "problem", "mcq", "session-end", "lessons", "atlas", "mastery", "mock-exam", "data"] as const;

const DAY_MS = 86400000;
const DEMO_WORK_CLOCK = 500;

type DemoMasteryBand = "mastered" | "developing" | "weak";

const BAND_RANK: Readonly<Record<DemoMasteryBand, number>> = Object.freeze({
  mastered: 2,
  developing: 1,
  weak: 0
});
const BAND_SUCCESS_RATIO: Readonly<Record<DemoMasteryBand, number>> = Object.freeze({
  mastered: 0.95,
  developing: 0.55,
  weak: 0.3
});
const BAND_DAYS_AGO: Readonly<Record<DemoMasteryBand, number>> = Object.freeze({
  mastered: 6,
  developing: 4,
  weak: 2
});

/** Selected topics span the three PRC MELE subjects and mixed mastery bands. */
const DEMO_TOPIC_BANDS: readonly { readonly topicId: string; readonly band: DemoMasteryBand }[] = Object.freeze([
  { topicId: "engineering_economics_cash_flow_equivalence", band: "mastered" },
  { topicId: "mathematics_measurement_uncertainty", band: "mastered" },
  { topicId: "shafting_rigidity_deflection", band: "mastered" },
  { topicId: "springs_helical_coil", band: "mastered" },
  { topicId: "powerplant_design_rankine_cycle", band: "mastered" },
  { topicId: "hvac_cooling_tower", band: "mastered" },
  { topicId: "shafting_asme_design", band: "developing" },
  { topicId: "stress_torsion", band: "developing" },
  { topicId: "powerplant_design_diesel_cycle", band: "developing" },
  { topicId: "powerplant_design_boiler", band: "weak" }
]);

/** MCQ exam banks with a MELE subject tag; one per subject. */
const DEMO_MCQ_SET_IDS = Object.freeze([
  "mcq_machine_design_basics_01",
  "authored_algebra_exponents_radicals_and_logarithms",
  "mcq_pipe_cns_01_psychrometrics"
]);

const MCQ_ATTEMPT_PATTERNS: readonly (readonly boolean[])[] = Object.freeze([
  [true, true, true, false, true, true],
  [true, false, true, true],
  [true, true, true, true, true]
]);

interface DemoMasteryRecord {
  readonly successes: number;
  readonly failures: number;
  readonly attempts: number;
  readonly partialAttempts: number;
  readonly lastWorkVector: Record<string, number>;
  readonly lastReviewedAt: number;
  readonly lastReviewTimestamp: number;
}

interface DemoMcqEvent {
  readonly id: string;
  readonly deviceId: string;
  readonly revision: number;
  readonly causal: Record<string, number>;
  readonly externalEventId: string;
  readonly success: boolean;
  readonly timestamp: number;
}

interface DemoMcqQuestionRecord {
  readonly seenBase: number;
  readonly events: DemoMcqEvent[];
}

function masteryKeyFor(equation: Readonly<Record<string, unknown>>): string | null {
  if (equation.mastery === false) return null;
  const masteryId = equation.masteryId;
  if (typeof masteryId === "string" && masteryId) return masteryId;
  const id = equation.id;
  return typeof id === "string" && id ? id : null;
}

function complexityFor(equation: Readonly<Record<string, unknown>>): number {
  const complexity = equation.complexity;
  return typeof complexity === "number" && Number.isFinite(complexity) && complexity > 0 ? complexity : 1;
}

function buildEquationKeyBands(): Map<string, DemoMasteryBand> {
  const bands = new Map<string, DemoMasteryBand>();
  for (const { topicId, band } of DEMO_TOPIC_BANDS) {
    const topic = TOPIC_EQUATION_MANIFEST.find(entry => entry.id === topicId);
    for (const equation of topic?.equations ?? []) {
      const key = masteryKeyFor(equation);
      if (!key) continue;
      const existing = bands.get(key);
      if (!existing || BAND_RANK[band] > BAND_RANK[existing]) bands.set(key, band);
    }
  }
  return bands;
}

function buildEquationComplexities(): Map<string, number> {
  const complexities = new Map<string, number>();
  for (const topic of TOPIC_EQUATION_MANIFEST) {
    for (const equation of topic.equations) {
      const key = masteryKeyFor(equation);
      if (!key) continue;
      complexities.set(key, Math.max(complexities.get(key) ?? 0, complexityFor(equation)));
    }
  }
  return complexities;
}

function buildMasteryRecords(now: number): Record<string, DemoMasteryRecord> {
  const bands = buildEquationKeyBands();
  const complexities = buildEquationComplexities();
  const records: Record<string, DemoMasteryRecord> = {};
  for (const [key, band] of bands) {
    const complexity = complexities.get(key) ?? 1;
    const attempts = Math.max(Math.ceil(complexity) + 4, 8);
    const successes = Math.max(1, Math.round(attempts * BAND_SUCCESS_RATIO[band]));
    const failures = attempts - successes;
    const reviewedAt = now - BAND_DAYS_AGO[band] * DAY_MS;
    records[key] = {
      successes,
      failures,
      attempts,
      partialAttempts: 0,
      lastWorkVector: { [DEMO_DEVICE_ID]: DEMO_WORK_CLOCK },
      lastReviewedAt: reviewedAt,
      lastReviewTimestamp: reviewedAt
    };
  }
  return records;
}

async function buildMcqReplicas(now: number): Promise<{
  selectedIds: string[];
  revision: number;
  questions: Record<string, DemoMcqQuestionRecord>;
}> {
  const selectedIds: string[] = [];
  const questions: Record<string, DemoMcqQuestionRecord> = {};
  let revision = 0;
  for (const setId of DEMO_MCQ_SET_IDS) {
    if (!MCQ_MANIFEST.some(entry => entry.id === setId)) continue;
    const set = await loadMcqSet(setId);
    if (!set || !Array.isArray(set.questions)) continue;
    selectedIds.push(setId);
    const seededQuestions = set.questions.slice(0, MCQ_ATTEMPT_PATTERNS.length);
    for (let index = 0; index < seededQuestions.length; index++) {
      const question = seededQuestions[index];
      if (!question) continue;
      const pattern = MCQ_ATTEMPT_PATTERNS[index] ?? [true, true, true];
      const record: DemoMcqQuestionRecord = {
        seenBase: 0,
        events: pattern.map((success, attemptIndex) => {
          const priorRevision = revision;
          revision += 1;
          return {
            id: `${DEMO_DEVICE_ID}:${revision}`,
            deviceId: DEMO_DEVICE_ID,
            revision,
            causal: { [DEMO_DEVICE_ID]: priorRevision },
            externalEventId: `${DEMO_DEVICE_ID}:${revision}`,
            success,
            timestamp: now - (pattern.length - attemptIndex) * DAY_MS
          };
        })
      };
      questions[`${setId}::${String(question.id)}`] = record;
    }
  }
  return { selectedIds, revision, questions };
}

export interface DemoSeedOptions {
  readonly now?: number;
}

/** Build every localStorage entry for one screenshot run. */
export async function buildDemoSeed({ now = Date.now() }: DemoSeedOptions = {}): Promise<Record<string, string>> {
  const topicIds = DEMO_TOPIC_BANDS.map(entry => entry.topicId);
  const masteryRecords = buildMasteryRecords(now);
  const mcq = await buildMcqReplicas(now);
  const lessonSeen = Object.fromEntries(
    topicIds.map((topicId, index) => [topicId, { seenAt: now - (index + 1) * DAY_MS }])
  );
  return {
    [SELECTED_TOPICS_KEY]: JSON.stringify(topicIds),
    [SELECTED_MCQS_KEY]: JSON.stringify(mcq.selectedIds),
    [STUDY_SESSION_SETTINGS_STORAGE_KEY]: JSON.stringify({ questionCount: 10, testTimerSeconds: 0 }),
    [STUDY_ACTIVITY_STORAGE_KEY]: JSON.stringify(DEFAULT_STUDY_ACTIVITY_TYPES),
    [STUDY_LAUNCH_MODE_STORAGE_KEY]: "study",
    [LESSON_SEEN_STORAGE_KEY]: JSON.stringify(lessonSeen),
    [STORAGE_KEY_MASTERY_DEVICE]: DEMO_DEVICE_ID,
    [STORAGE_KEY_MASTERY_VECTOR]: JSON.stringify({ [DEMO_DEVICE_ID]: DEMO_WORK_CLOCK }),
    [STORAGE_KEY_MASTERY_REPLICAS]: JSON.stringify({
      [DEMO_DEVICE_ID]: {
        revision: Object.keys(masteryRecords).length,
        records: masteryRecords
      }
    }),
    [STORAGE_KEY_MCQ_REPLICAS]: JSON.stringify({
      [DEMO_DEVICE_ID]: {
        revision: mcq.revision,
        questions: mcq.questions
      }
    })
  };
}

export interface SeeTapTarget {
  readonly hidden?: boolean;
  readonly display?: string;
  readonly visibility?: string;
  readonly width?: number;
  readonly height?: number;
}

export function filterVisibleTapTargets<T extends SeeTapTarget>(targets: readonly T[]): T[] {
  return targets.filter(target =>
    target.hidden !== true &&
    target.display !== "none" &&
    target.visibility !== "hidden" &&
    (target.width ?? 0) > 0 &&
    (target.height ?? 0) > 0
  );
}


export interface SeeControl {
  readonly label: string;
  readonly enabled?: boolean;
  readonly hasHandler?: boolean;
  readonly navigationTarget?: string | null;
  readonly clickable?: boolean;
}

export interface SeeControlProblem {
  readonly kind: "duplicate" | "inert";
  readonly label: string;
}

export function findControlProblems(controls: readonly SeeControl[]): SeeControlProblem[] {
  const problems: SeeControlProblem[] = [];
  const seen = new Set<string>();

  const addProblem = (kind: SeeControlProblem["kind"], label: string) => {
    const key = kind + ":" + label;
    if (seen.has(key)) return;
    seen.add(key);
    problems.push({ kind, label });
  };

  for (const control of controls) {
    if (control.enabled === false || control.clickable === false) continue;
    const clickable = control.clickable !== false;
    const label = (control.label ?? "").trim();
    if (clickable && control.hasHandler !== true && !control.navigationTarget) {
      addProblem("inert", label || "(unlabeled)");
    }
  }

  const byLabel = new Map<string, number>();
  for (const control of controls) {
    if (control.enabled === false || control.clickable === false) continue;
    const label = (control.label ?? "").trim();
    if (!label) continue;
    byLabel.set(label, (byLabel.get(label) ?? 0) + 1);
  }
  for (const [label, count] of byLabel) {
    if (count > 1) addProblem("duplicate", label);
  }

  const byTarget = new Map<string, string[]>();
  for (const control of controls) {
    if (control.enabled === false || control.clickable === false) continue;
    const target = control.navigationTarget?.trim();
    if (!target) continue;
    const labels = byTarget.get(target) ?? [];
    labels.push((control.label ?? "").trim() || "(unlabeled)");
    byTarget.set(target, labels);
  }
  for (const labels of byTarget.values()) {
    if (labels.length > 1) {
      addProblem("duplicate", labels.join(", "));
    }
  }

  return problems;
}

export interface SeeDumpEntry {
  readonly region: string;
  readonly role: string;
  readonly name: string;
  readonly bbox: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly fontSize: number;
  readonly headingLevel?: number | null;
  readonly disabled?: boolean;
  readonly inert?: boolean;
  readonly href?: string | null;
}

const REGION_ORDER: readonly string[] = ["header", "nav", "main", "aside", "footer", "other"];

export function formatSeeDump(entries: readonly SeeDumpEntry[]): string {
  const groups = new Map<string, SeeDumpEntry[]>();
  for (const entry of entries) {
    const region = REGION_ORDER.includes(entry.region) ? entry.region : "other";
    const list = groups.get(region) ?? [];
    list.push(entry);
    groups.set(region, list);
  }
  const lines: string[] = [];
  for (const region of REGION_ORDER) {
    const list = groups.get(region);
    if (!list || list.length === 0) continue;
    list.sort((a, b) => (a.bbox.y - b.bbox.y) || (a.bbox.x - b.bbox.x));
    lines.push(`## ${region}`);
    for (const entry of list) {
      const parts: string[] = [];
      parts.push(`${entry.role}`);
      if (entry.headingLevel) parts.push(`h${entry.headingLevel}`);
      const name = (entry.name ?? "").replace(/\\s+/g, " ").trim();
      parts.push(`"${name}"`);
      parts.push(`@${Math.round(entry.bbox.x)},${Math.round(entry.bbox.y)} ${Math.round(entry.bbox.width)}x${Math.round(entry.bbox.height)}`);
      parts.push(`fs=${Math.round(entry.fontSize)}`);
      if (entry.disabled) parts.push("disabled");
      if (entry.inert) parts.push("inert");
      if (entry.href) parts.push(`href=${entry.href}`);
      lines.push(parts.join(" "));
    }
  }
  return lines.join("\\n");
}
