import type { AssessmentQuestion } from "@core/assessment/assessment_types.js";

export interface McqQuestion {
  id: string | number;
  blueprintSubtopicId?: string;
  q: string;
  options: string[];
  answer?: string | number;
  correctAnswer?: string | number;
  explanation?: string | null;
  image?: string | { src?: string; alt?: string } | null;
  imageAlt?: string | null;
  diagramId?: string | null;
  diagramAlt?: string | null;
  diagram?: unknown;
  sourcePage?: number[] | string[] | null;
  shuffle?: unknown;
  assessment?: AssessmentQuestion;
}

export interface McqSet {
  id: string;
  title: string;
  subject?: string;
  category?: string;
  count?: number;
  baseUrl?: string | null;
  questions: McqQuestion[];
  isCustom?: boolean;
  isGenerated?: boolean;
}

export interface McqManifestEntry {
  id: string;
  title: string;
  subject: string;
  category: string;
  count: number;
}

export interface CustomMcqManifest extends Omit<McqManifestEntry, "subject" | "category"> {
  subject?: string;
  category?: string;
  isCustom: boolean;
}

export interface McqMasteryRecord {
  attempts: boolean[];
  seen: number;
}

export type McqMasteryStore = Record<string, McqMasteryRecord>;

export interface McqPackedQuestion {
  setId: string;
  setTitle: string;
  baseUrl: string | null;
  item: McqQuestion;
  seen: number;
  mastery: number;
}

export interface McqQuestionProjection {
  setId: string;
  questionId: string;
  sourceFingerprint: string;
  displayedOptionIndices: number[];
}

export type McqOptionGridClass = "cols-4" | "cols-2" | "cols-1";

export interface McqSessionItem extends McqPackedQuestion {
  q: string;
  imageSrc: string | null;
  imageAlt: string;
  diagramId: string | null;
  diagramAlt: string | null;
  diagram: unknown;
  explanation: string | null;
  sourcePage: number[] | string[] | null;
  options: string[];
  answer: string;
  gridClass: McqOptionGridClass;
  displayedOptionIndices: number[];
  sourceFingerprint: string;
}

export interface McqSetReviewSummary {
  id: string;
  total: number;
  seen: number;
  weak: number;
  mastery: number;
}

export interface McqManifestReviewSummary extends McqSetReviewSummary {}
