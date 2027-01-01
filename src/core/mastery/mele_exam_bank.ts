import { MCQ_MANIFEST, loadMcqSet } from "@mcq/index.js";
import { MELE_MCQ_SUBJECT_TAGS } from "@mcq/mele_mcq_subject_tags.js";
import type { MeleExamItem, MeleSubjectId } from "./mele_exam.js";

export async function loadMeleExamBank(): Promise<Record<MeleSubjectId, MeleExamItem[]>> {
  const bank: Record<MeleSubjectId, MeleExamItem[]> = {
    "prc-mathematics-economics-basic-sciences": [],
    "prc-machine-design-materials-shop-practice": [],
    "prc-power-plant-engineering": []
  };
  for (const entry of MCQ_MANIFEST) {
    const tag = MELE_MCQ_SUBJECT_TAGS[entry.id];
    if (!tag) continue;
    const set = await loadMcqSet(entry.id);
    if (!set) continue;
    for (const question of set.questions ?? []) {
      const options = question.options ?? [];
      const correctIndex = options.indexOf(String(question.answer ?? ""));
      if (correctIndex < 0) continue;
      bank[tag.subject].push({
        id: `${entry.id}:${question.id}`,
        subject: tag.subject,
        topicId: tag.topicId,
        prompt: String(question.q ?? ""),
        choices: options,
        correctIndex
      });
    }
  }
  return bank;
}