import { loadLessonSeen, markLessonSeen, LESSON_SEEN_STORAGE_KEY } from "./lesson_storage.js";
export interface LessonRelation { readonly symbol: string; readonly formula: string; readonly meaning: string; }
export interface LessonWorkedStep { readonly step: string; readonly content: string; }
export interface LessonPart { readonly kind: "key-idea" | "relations" | "worked-example" | "when-to-use" | "check-question"; readonly heading: string; readonly body: readonly string[]; readonly relations?: readonly LessonRelation[]; readonly steps?: readonly LessonWorkedStep[]; }
export interface Lesson { readonly topicId: string; readonly title: string; readonly parts: readonly LessonPart[]; }
export function isLessonSeen(seen: Set<string>, topicId: string): boolean { return seen.has(topicId); }
export function lessonTopicPending(selectedTopicIds: readonly string[], seen: Set<string>, lessonTopicIds: readonly string[]): string | null {
	const lessonSet = new Set(lessonTopicIds);
	for (const id of selectedTopicIds) { if (lessonSet.has(id) && !seen.has(id)) return id; }
	return null;
}
export function loadLessonSeenSet(storage: Pick<Storage, "getItem"> = globalThis.localStorage): Set<string> { return loadLessonSeen(storage); }
export function markLessonSeenTopic(storage: Pick<Storage, "getItem" | "setItem"> = globalThis.localStorage, topicId: string): void { markLessonSeen(storage, topicId); }
export { LESSON_SEEN_STORAGE_KEY };
