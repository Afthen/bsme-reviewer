export type MeLawsBlueprintSectionId = "engineering-economics-me-law-code-ethics";

export interface MeLawsBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: MeLawsBlueprintSectionId;
  readonly itemCount: number;
}

export const ME_LAWS_BANK_ID = "mcq_me_laws_ethics_codes_standards_01";

export const ME_LAWS_BLUEPRINT_SUBTOPICS: readonly MeLawsBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "me-laws-contract-law", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 10 }),
  Object.freeze({ id: "me-laws-me-law-ra8495", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 10 }),
  Object.freeze({ id: "me-laws-code-of-ethics", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 10 }),
  Object.freeze({ id: "me-laws-standards-safety-codes", parentSectionId: "engineering-economics-me-law-code-ethics", itemCount: 10 })
]);

export const ME_LAWS_BLUEPRINT_WEIGHT = ME_LAWS_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
