import { MELE_TOPIC_SUBJECTS } from "@curriculum/mesl/mele_topic_subject_map.js";

export type MeleSubjectId =
  | "prc-mathematics-economics-basic-sciences"
  | "prc-machine-design-materials-shop-practice"
  | "prc-power-plant-engineering";

export const MELE_SUBJECT_WEIGHTS: Readonly<Record<MeleSubjectId, number>> = Object.freeze({
  "prc-mathematics-economics-basic-sciences": 35,
  "prc-machine-design-materials-shop-practice": 30,
  "prc-power-plant-engineering": 35
});

export interface MeleTopicState {
  readonly id: string;
  readonly title: string;
  readonly mastery: number;
  readonly hasEvidence?: boolean;
}

export interface MeleSubjectReadiness {
  readonly id: MeleSubjectId;
  readonly topicCount: number;
  readonly topicsWithEvidence: number;
  readonly averageMastery: number;
  readonly coverage: number;
  readonly weightedContribution: number;
}

export interface MeleReadinessReport {
  readonly subjects: readonly MeleSubjectReadiness[];
  readonly readiness: number;
  readonly nextTopics: readonly string[];
}

const SUBJECT_ORDER: readonly MeleSubjectId[] = [
  "prc-mathematics-economics-basic-sciences",
  "prc-machine-design-materials-shop-practice",
  "prc-power-plant-engineering"
];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function subjectForTopic(topicId: string): MeleSubjectId | null {
  return MELE_TOPIC_SUBJECTS[topicId] ?? null;
}

export function computeMeleReadiness(topics: readonly MeleTopicState[]): MeleReadinessReport {
  const bySubject = new Map<MeleSubjectId, MeleTopicState[]>();
  for (const subject of SUBJECT_ORDER) bySubject.set(subject, []);
  for (const topic of topics) {
    const subject = subjectForTopic(topic.id);
    if (subject) bySubject.get(subject)!.push(topic);
  }

  const subjects: MeleSubjectReadiness[] = SUBJECT_ORDER.map(subject => {
    const subjectTopics = bySubject.get(subject)!;
    const topicCount = subjectTopics.length;
    const topicsWithEvidence = subjectTopics.filter(topic => topic.hasEvidence === true).length;
    const averageMastery = topicCount === 0
      ? 0
      : subjectTopics.reduce((sum, topic) => sum + clamp01(topic.mastery), 0) / topicCount;
    const coverage = topicCount === 0 ? 0 : topicsWithEvidence / topicCount;
    const weightedContribution = (MELE_SUBJECT_WEIGHTS[subject] / 100) * averageMastery * coverage;
    return {
      id: subject,
      topicCount,
      topicsWithEvidence,
      averageMastery,
      coverage,
      weightedContribution
    };
  });

  const readiness = subjects.reduce((sum, subject) => sum + subject.weightedContribution, 0);

  const gains = topics
    .map(topic => {
      const subject = subjectForTopic(topic.id);
      if (!subject) return null;
      const subjectReport = subjects.find(item => item.id === subject)!;
      const topicCount = subjectReport.topicCount || 1;
      const gain = (MELE_SUBJECT_WEIGHTS[subject] / 100) * ((1 - clamp01(topic.mastery)) / topicCount);
      return { id: topic.id, gain };
    })
    .filter((item): item is { id: string; gain: number } => item !== null)
    .sort((left, right) => right.gain - left.gain || left.id.localeCompare(right.id));

  const nextTopics = gains.slice(0, 3).map(item => item.id);

  return { subjects, readiness: clamp01(readiness), nextTopics };
}