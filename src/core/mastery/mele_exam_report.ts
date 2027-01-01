import type { MeleExamItem, MeleSubjectId } from "./mele_exam.js";
import type { MeleExamSessionState } from "./mele_exam_session.js";

export interface MeleSubjectScore {
  readonly subject: MeleSubjectId;
  readonly correct: number;
  readonly total: number;
  readonly percent: number;
  readonly weightedContribution: number;
}

export interface MeleExamReport {
  readonly subjects: readonly MeleSubjectScore[];
  readonly totalCorrect: number;
  readonly totalItems: number;
  readonly percent: number;
  readonly weightedScore: number;
  readonly weakestTopics: readonly string[];
  readonly predictedReadiness?: number;
  readonly readinessDelta?: number;
}

const WEIGHTS: Record<MeleSubjectId, number> = {
  "prc-mathematics-economics-basic-sciences": 35,
  "prc-machine-design-materials-shop-practice": 30,
  "prc-power-plant-engineering": 35
};

export function scoreMeleExam(session: MeleExamSessionState): MeleExamReport {
  const bySubject = new Map<MeleSubjectId, { correct: number; total: number; topics: Map<string, { correct: number; total: number }> }>();
  for (const subject of Object.keys(WEIGHTS) as MeleSubjectId[]) {
    bySubject.set(subject, { correct: 0, total: 0, topics: new Map() });
  }
  let totalCorrect = 0;
  for (const item of session.form.items) {
    const entry = bySubject.get(item.subject)!;
    entry.total += 1;
    const answer = session.answers[item.id];
    const correct = answer === item.correctIndex;
    if (correct) {
      entry.correct += 1;
      totalCorrect += 1;
    }
    if (item.topicId) {
      const topic = entry.topics.get(item.topicId) ?? { correct: 0, total: 0 };
      topic.total += 1;
      if (correct) topic.correct += 1;
      entry.topics.set(item.topicId, topic);
    }
  }

  const subjects: MeleSubjectScore[] = [...bySubject.entries()].map(([subject, entry]) => {
    const percent = entry.total === 0 ? 0 : entry.correct / entry.total;
    return {
      subject,
      correct: entry.correct,
      total: entry.total,
      percent,
      weightedContribution: (WEIGHTS[subject] / 100) * percent
    };
  });

  const weightedScore = subjects.reduce((sum, subject) => sum + subject.weightedContribution, 0);

  const topicScores = [...bySubject.values()].flatMap(entry =>
    [...entry.topics.entries()].map(([topicId, topic]) => ({
      topicId,
      accuracy: topic.total === 0 ? 0 : topic.correct / topic.total
    }))
  );
  const weakestTopics = topicScores
    .sort((left, right) => left.accuracy - right.accuracy || left.topicId.localeCompare(right.topicId))
    .slice(0, 3)
    .map(item => item.topicId);

  const predictedReadiness = session.predictedReadiness;
  return {
    subjects,
    totalCorrect,
    totalItems: session.form.items.length,
    percent: session.form.items.length === 0 ? 0 : totalCorrect / session.form.items.length,
    weightedScore,
    weakestTopics,
    ...(predictedReadiness !== undefined
      ? { predictedReadiness, readinessDelta: weightedScore - predictedReadiness }
      : {})
  };
}