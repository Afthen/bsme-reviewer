export type MeLawsBlueprintSectionId = "engineering-economics-me-law-code-ethics";

export interface MeLawsBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: MeLawsBlueprintSectionId;
  readonly itemCount: number;
}

export const ME_LAWS_BANK_ID = "mcq_me_laws_ethics_codes_standards_01";

export const ME_LAWS_BLUEPRINT_SUBTOPICS: readonly MeLawsBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "math-engineering-economics-me-law-code-ethics-2", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 1 }),
  Object.freeze({ id: "math-engineering-economics-me-law-code-ethics-3", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 1 }),
  Object.freeze({ id: "math-engineering-economics-me-law-code-ethics-4", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 1 }),
  Object.freeze({ id: "math-engineering-economics-me-law-code-ethics-5", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 1 })
]);

export const ME_LAWS_BLUEPRINT_WEIGHT = ME_LAWS_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
