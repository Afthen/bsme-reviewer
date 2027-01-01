export type MeleSubjectId =
  | "prc-mathematics-economics-basic-sciences"
  | "prc-machine-design-materials-shop-practice"
  | "prc-power-plant-engineering";

export interface MeleExamItem {
  readonly id: string;
  readonly subject: MeleSubjectId;
  readonly topicId?: string;
  readonly prompt: string;
  readonly choices: readonly string[];
  readonly correctIndex: number;
}

export interface MeleExamForm {
  readonly seed: string;
  readonly items: readonly MeleExamItem[];
  readonly counts: Readonly<Record<MeleSubjectId, number>>;
}

export interface MeleExamBuildOptions {
  readonly totalItems?: number;
  readonly seed?: string | number;
  readonly weights?: Readonly<Record<MeleSubjectId, number>>;
}

const SUBJECTS: readonly MeleSubjectId[] = [
  "prc-mathematics-economics-basic-sciences",
  "prc-machine-design-materials-shop-practice",
  "prc-power-plant-engineering"
];

const DEFAULT_WEIGHTS: Readonly<Record<MeleSubjectId, number>> = {
  "prc-mathematics-economics-basic-sciences": 35,
  "prc-machine-design-materials-shop-practice": 30,
  "prc-power-plant-engineering": 35
};

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seedNumber(seed: string | number): number {
  if (typeof seed === "number") return seed >>> 0;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i]!, out[j]!] = [out[j]!, out[i]!];
  }
  return out;
}

export function buildMeleExam(
  bank: Readonly<Record<MeleSubjectId, readonly MeleExamItem[]>>,
  options: MeleExamBuildOptions = {}
): MeleExamForm {
  const totalItems = options.totalItems ?? 30;
  const weights = options.weights ?? DEFAULT_WEIGHTS;
  const seed = String(options.seed ?? "mele-exam");
  const rng = mulberry32(seedNumber(seed));

  const counts = {} as Record<MeleSubjectId, number>;
  let allocated = 0;
  for (let i = 0; i < SUBJECTS.length; i++) {
    const subject = SUBJECTS[i]!;
    const weight = weights[subject] ?? 0;
    const count = i === SUBJECTS.length - 1
      ? totalItems - allocated
      : Math.round((weight / 100) * totalItems);
    counts[subject] = Math.max(0, count);
    allocated += counts[subject];
  }

  const items: MeleExamItem[] = [];
  for (const subject of SUBJECTS) {
    const available = bank[subject] ?? [];
    const selected = shuffle(available, rng).slice(0, counts[subject]);
    items.push(...selected);
  }
  // interleave by subject for exam feel
  const ordered: MeleExamItem[] = [];
  const queues = SUBJECTS.map(subject => items.filter(item => item.subject === subject));
  let remaining = items.length;
  while (remaining > 0) {
    for (const queue of queues) {
      if (queue.length > 0) {
        ordered.push(queue.shift()!);
        remaining--;
      }
    }
  }

  return { seed, items: ordered, counts };
}