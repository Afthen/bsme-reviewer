import test from "node:test";
import assert from "node:assert/strict";
import { lessonTopicPending, isLessonSeen, type Lesson } from "@core/study/lesson_gate.js";
import { loadLessonSeen, markLessonSeen } from "@core/study/lesson_storage.js";
import { dieselCycleLesson } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/lesson.js";
import { measurementUncertaintyLesson } from "@topics/mathematics/engineering_data_analysis/measurement_uncertainty/lesson.js";
import { cantileverEndLoadDeflectionLesson } from "@topics/machine_design/beams/cantilever_end_load_deflection/lesson.js";
import { axialMembersLesson } from "@topics/machine_design/stress/axial_members/lesson.js";
import { torsionLesson } from "@topics/machine_design/stress/torsion/lesson.js";
import { beamBendingShearLesson } from "@topics/machine_design/stress/beam_bending_shear/lesson.js";
import { combinedLoadingLesson } from "@topics/machine_design/stress/combined_loading/lesson.js";

const DIESEL_TOPIC_ID = "powerplant_design_diesel_cycle";
const MATH_TOPIC_ID = "mathematics_measurement_uncertainty";
const CANTILEVER_TOPIC_ID = "mesl-som-cantilever-end-load-deflection";
const OTHER_TOPIC_ID = "powerplant_design_boiler";

function mockStorage(): Storage {
	const store = new Map<string, string>();
	return {
		getItem: (key: string): string | null => store.get(key) ?? null,
		setItem: (key: string, value: string): void => {
			store.set(key, value);
		},
		removeItem: (key: string): void => {
			store.delete(key);
		},
		clear(): void {
			store.clear();
		},
		get length(): number {
			return store.size;
		},
		key(index: number): string | null {
			return [...store.keys()][index] ?? null;
		}
	} as Storage;
}

test("dieselCycleLesson carries the diesel topic id and four parts", () => {
	assert.equal(dieselCycleLesson.topicId, DIESEL_TOPIC_ID);
	assert.equal(dieselCycleLesson.parts.length, 4);
	assert.equal(dieselCycleLesson.parts[0]!.kind, "key-idea");
	assert.equal(dieselCycleLesson.parts[1]!.kind, "relations");
	assert.equal(dieselCycleLesson.parts[2]!.kind, "worked-example");
	assert.equal(dieselCycleLesson.parts[3]!.kind, "when-to-use");
});

test("lessonTopicPending returns the first selected topic whose lesson is not seen", () => {
	assert.equal(lessonTopicPending([DIESEL_TOPIC_ID], new Set<string>(), [DIESEL_TOPIC_ID]), DIESEL_TOPIC_ID);
});

test("lessonTopicPending returns null when the lesson is already seen", () => {
	assert.equal(lessonTopicPending([DIESEL_TOPIC_ID], new Set<string>([DIESEL_TOPIC_ID]), [DIESEL_TOPIC_ID]), null);
});

test("lessonTopicPending returns null when the selected topic has no lesson", () => {
	assert.equal(lessonTopicPending([OTHER_TOPIC_ID], new Set<string>(), [DIESEL_TOPIC_ID]), null);
});

test("isLessonSeen reports membership in the seen set", () => {
	assert.equal(isLessonSeen(new Set<string>([DIESEL_TOPIC_ID]), DIESEL_TOPIC_ID), true);
	assert.equal(isLessonSeen(new Set<string>(), DIESEL_TOPIC_ID), false);
});

test("markLessonSeen writes and loadLessonSeen reads the seen topic", () => {
	const storage = mockStorage();
	markLessonSeen(storage, DIESEL_TOPIC_ID);
	const seen = loadLessonSeen(storage);
	assert.equal(seen.has(DIESEL_TOPIC_ID), true);
	assert.equal(seen.has(OTHER_TOPIC_ID), false);
});

test("markLessonSeen preserves previously seen topics", () => {
	const storage = mockStorage();
	markLessonSeen(storage, OTHER_TOPIC_ID);
	markLessonSeen(storage, DIESEL_TOPIC_ID);
	const seen = loadLessonSeen(storage);
	assert.equal(seen.has(DIESEL_TOPIC_ID), true);
	assert.equal(seen.has(OTHER_TOPIC_ID), true);
});

test("loadLessonSeen returns an empty set for empty or invalid storage", () => {
	const empty = mockStorage();
	assert.equal(loadLessonSeen(empty).size, 0);
	const broken = { getItem: () => { throw new Error("storage failure"); } } as Pick<Storage, "getItem">;
	assert.equal(loadLessonSeen(broken).size, 0);
});

test("Lesson type is a discriminated shape with required fields", () => {
	const lesson: Lesson = {
		topicId: DIESEL_TOPIC_ID,
		title: "T",
		parts: Object.freeze([Object.freeze({ kind: "key-idea", heading: "H", body: Object.freeze(["b"]) })])
	};
	assert.equal(lesson.topicId, DIESEL_TOPIC_ID);
	assert.equal(lesson.parts.length, 1);
});

test("measurementUncertaintyLesson carries the math topic id and four parts", () => {
	assert.equal(measurementUncertaintyLesson.topicId, MATH_TOPIC_ID);
	assert.equal(measurementUncertaintyLesson.parts.length, 4);
	assert.equal(measurementUncertaintyLesson.parts[0]!.kind, "key-idea");
	assert.equal(measurementUncertaintyLesson.parts[1]!.kind, "relations");
	assert.equal(measurementUncertaintyLesson.parts[2]!.kind, "worked-example");
	assert.equal(measurementUncertaintyLesson.parts[3]!.kind, "check-question");
});

test("lessonTopicPending returns the math topic when its lesson is not seen", () => {
	assert.equal(
		lessonTopicPending([MATH_TOPIC_ID], new Set<string>(), [MATH_TOPIC_ID]),
		MATH_TOPIC_ID
	);
});

test("lessonTopicPending returns null when the math lesson is already seen", () => {
	assert.equal(
		lessonTopicPending([MATH_TOPIC_ID], new Set<string>([MATH_TOPIC_ID]), [MATH_TOPIC_ID]),
		null
	);
});

test("lessonTopicPending checks math and diesel lesson topics independently", () => {
	assert.equal(
		lessonTopicPending([MATH_TOPIC_ID], new Set<string>(), [MATH_TOPIC_ID, DIESEL_TOPIC_ID]),
		MATH_TOPIC_ID
	);
	assert.equal(
		lessonTopicPending([DIESEL_TOPIC_ID], new Set<string>([MATH_TOPIC_ID]), [MATH_TOPIC_ID, DIESEL_TOPIC_ID]),
		DIESEL_TOPIC_ID
	);
});

test("cantileverEndLoadDeflectionLesson carries the cantilever topic id and four parts", () => {
	assert.equal(cantileverEndLoadDeflectionLesson.topicId, CANTILEVER_TOPIC_ID);
	assert.equal(cantileverEndLoadDeflectionLesson.parts.length, 4);
	assert.equal(cantileverEndLoadDeflectionLesson.parts[0]!.kind, "key-idea");
	assert.equal(cantileverEndLoadDeflectionLesson.parts[1]!.kind, "relations");
	assert.equal(cantileverEndLoadDeflectionLesson.parts[2]!.kind, "worked-example");
	assert.equal(cantileverEndLoadDeflectionLesson.parts[3]!.kind, "check-question");
	assert.equal(cantileverEndLoadDeflectionLesson.parts[2]!.interactive?.label, "End load P");
	assert.equal(cantileverEndLoadDeflectionLesson.parts[3]!.checks?.length, 3);
	assert.equal(cantileverEndLoadDeflectionLesson.reading?.length, 1);
});

test("cantilever interactive value updates the tip deflection result", () => {
	const interactive = cantileverEndLoadDeflectionLesson.parts[2]!.interactive!;
	assert.ok(Math.abs(interactive.calculate(1000) - 8.333333333333334) < 1e-9);
	assert.ok(Math.abs(interactive.calculate(2000) - 16.666666666666668) < 1e-9);
});

test("cantilever deflection oracle matches independent calculation", () => {
	const P = 1000.0;
	const L = 2.0;
	const E = 200e9;
	const I = 1.6e-6;
	const expected = (P * Math.pow(L, 3)) / (3 * E * I);
	assert.ok(Math.abs(expected - 0.008333333333333333) < 1e-12);
	const worked = cantileverEndLoadDeflectionLesson.parts[2]!;
	assert.ok(worked.steps?.some((step) => /delta = P \* L\^3 \/ \(3 \* E \* I\)/.test(step.content)));
});

test("lessonTopicPending treats cantilever independently of diesel and math", () => {
	assert.equal(
		lessonTopicPending([CANTILEVER_TOPIC_ID], new Set<string>(), [
			DIESEL_TOPIC_ID,
			MATH_TOPIC_ID,
			CANTILEVER_TOPIC_ID
		]),
		CANTILEVER_TOPIC_ID
	);
	assert.equal(
		lessonTopicPending([CANTILEVER_TOPIC_ID], new Set<string>([CANTILEVER_TOPIC_ID]), [
			DIESEL_TOPIC_ID,
			MATH_TOPIC_ID,
			CANTILEVER_TOPIC_ID
		]),
		null
	);
});

test("axialMembersLesson carries the axial stress topic id and four parts", () => {
	assert.equal(axialMembersLesson.topicId, "stress_axial_members");
	assert.equal(axialMembersLesson.parts.length, 4);
	assert.equal(axialMembersLesson.parts[0]!.kind, "key-idea");
	assert.equal(axialMembersLesson.parts[1]!.kind, "relations");
	assert.equal(axialMembersLesson.parts[2]!.kind, "worked-example");
	assert.equal(axialMembersLesson.parts[3]!.kind, "check-question");
});

test("torsionLesson carries the torsion topic id and four parts", () => {
	assert.equal(torsionLesson.topicId, "stress_torsion");
	assert.equal(torsionLesson.parts.length, 4);
	assert.equal(torsionLesson.parts[0]!.kind, "key-idea");
	assert.equal(torsionLesson.parts[1]!.kind, "relations");
	assert.equal(torsionLesson.parts[2]!.kind, "worked-example");
	assert.equal(torsionLesson.parts[3]!.kind, "check-question");
});

test("beamBendingShearLesson carries the beam bending topic id and four parts", () => {
	assert.equal(beamBendingShearLesson.topicId, "stress_beam_bending_shear");
	assert.equal(beamBendingShearLesson.parts.length, 4);
	assert.equal(beamBendingShearLesson.parts[0]!.kind, "key-idea");
	assert.equal(beamBendingShearLesson.parts[1]!.kind, "relations");
	assert.equal(beamBendingShearLesson.parts[2]!.kind, "worked-example");
	assert.equal(beamBendingShearLesson.parts[3]!.kind, "check-question");
});

test("combinedLoadingLesson carries the combined loading topic id and four parts", () => {
	assert.equal(combinedLoadingLesson.topicId, "stress_combined_loading");
	assert.equal(combinedLoadingLesson.parts.length, 4);
	assert.equal(combinedLoadingLesson.parts[0]!.kind, "key-idea");
	assert.equal(combinedLoadingLesson.parts[1]!.kind, "relations");
	assert.equal(combinedLoadingLesson.parts[2]!.kind, "worked-example");
	assert.equal(combinedLoadingLesson.parts[3]!.kind, "check-question");
});
