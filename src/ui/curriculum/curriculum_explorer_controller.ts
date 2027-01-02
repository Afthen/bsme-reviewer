import type {
  CurriculumCatalog,
  CurriculumExplorerOptions
} from "./curriculum_explorer_view.js";

export interface CurriculumExplorerControllerServices {
  readonly getRoot: () => HTMLElement | null;
  readonly setSidebarNavSelection: (selection: "curriculum" | "topics") => void;
  readonly setActivePanel: (panel: string) => void;
  readonly fetchCatalog: () => Promise<CurriculumCatalog>;
  readonly render: (
    root: HTMLElement,
    catalog: CurriculumCatalog,
    options: CurriculumExplorerOptions
  ) => unknown;
  readonly onOpenTopics: () => void;
  readonly onPracticeTopics: (topicIds: readonly string[]) => void;
  readonly onStudyTopic?: (topicId: string) => void;
  readonly studyTopicIds?: readonly string[];
  readonly onBack?: () => void;
  readonly logError: (error: unknown) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Fail closed before passing fetched JSON to the curriculum renderer. */
export function isCurriculumCatalog(value: unknown): value is CurriculumCatalog {
  if (!isRecord(value)) return false;
  const curriculum = value.curriculum;
  const crosswalk = value.contentCrosswalk;
  const licensure = value.licensure;
  if (!isRecord(curriculum) || !isRecord(curriculum.meslCurriculum)) return false;
  if (!isRecord(crosswalk) || !isRecord(licensure) || !isRecord(curriculum.creditUnitSummary)) return false;
  const mesl = curriculum.meslCurriculum;
  return [
    curriculum.courses,
    curriculum.groups,
    curriculum.foundationalSupplement,
    curriculum.integrativeScopes,
    mesl.foundations,
    mesl.courses,
    mesl.professionalPracticeTopics,
    mesl.studyReferences,
    curriculum.electiveOptions,
    curriculum.programChoices,
    crosswalk.generatedProblemTopics,
    crosswalk.multipleChoiceBanks,
    value.curriculumToLicensure,
    licensure.examinationGroups,
    licensure.professionalPracticeTopics,
    curriculum.creditUnitSummary.groupUnits
  ].every(Array.isArray);
}

/** Owns Curriculum catalog loading, cache recovery, loading UI, and retry rendering. */
export class CurriculumExplorerController {
  private catalogPromise: Promise<CurriculumCatalog> | null = null;

  constructor(private readonly services: CurriculumExplorerControllerServices) {}

  async open(): Promise<void> {
    const root = this.services.getRoot();
    if (!root) return;
    this.services.setSidebarNavSelection("curriculum");
    this.services.setActivePanel("view-curriculum");
    root.replaceChildren();

    const document = root.ownerDocument;
    const loading = document.createElement("p");
    loading.className = "curriculum-loading";
    loading.textContent = "Loading curriculum...";
    root.append(loading);

    try {
      if (!this.catalogPromise) {
        this.catalogPromise = this.services.fetchCatalog().catch(error => {
          this.catalogPromise = null;
          throw error;
        });
      }
      const catalog = await this.catalogPromise;
      this.services.render(root, catalog, {
        ...(this.services.onBack ? { onBack: this.services.onBack } : {}),
        onOpenTopics: this.services.onOpenTopics,
        onPracticeTopics: this.services.onPracticeTopics,
        ...(this.services.onStudyTopic ? { onStudyTopic: this.services.onStudyTopic } : {}),
        ...(this.services.studyTopicIds ? { studyTopicIds: this.services.studyTopicIds } : {})
      });
    } catch (error) {
      root.replaceChildren();
      const panel = document.createElement("div");
      panel.className = "article-container";
      const title = document.createElement("h1");
      title.textContent = "Curriculum unavailable";
      const message = document.createElement("p");
      message.textContent = "The curriculum catalog could not be loaded. Check your connection and retry.";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn btn-primary";
      retry.textContent = "Retry";
      retry.addEventListener("click", () => {
        this.catalogPromise = null;
        void this.open();
      });
      panel.append(title, message, retry);
      root.append(panel);
      this.services.logError(error);
    }
  }
}
