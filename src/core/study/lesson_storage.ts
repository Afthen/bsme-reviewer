export const LESSON_SEEN_STORAGE_KEY = "bsme.lessonSeen.v1";
type LessonSeenPayload = { [topicId: string]: { seenAt: number } };
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function loadLessonSeen(storage: Pick<Storage, "getItem">): Set<string> {
	try {
		const raw = storage.getItem(LESSON_SEEN_STORAGE_KEY);
		if (raw === null || raw.length === 0) return new Set<string>();
		const parsed: unknown = JSON.parse(raw);
		if (!isRecord(parsed)) return new Set<string>();
		return new Set<string>(Object.keys(parsed));
	} catch {
		return new Set<string>();
	}
}
export function markLessonSeen(storage: Pick<Storage, "getItem" | "setItem">, topicId: string): void {
	try {
		let payload: LessonSeenPayload = {};
		const raw = storage.getItem(LESSON_SEEN_STORAGE_KEY);
		if (raw !== null && raw.length > 0) {
			const parsed: unknown = JSON.parse(raw);
			if (isRecord(parsed)) payload = parsed as LessonSeenPayload;
		}
		payload[topicId] = { seenAt: Date.now() };
		storage.setItem(LESSON_SEEN_STORAGE_KEY, JSON.stringify(payload));
	} catch {
		// Persistence is best-effort; a missing write must not block the learner.
	}
}
