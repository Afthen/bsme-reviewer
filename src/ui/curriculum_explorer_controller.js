function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** Fail closed before passing fetched JSON to the curriculum renderer. */
export function isCurriculumCatalog(value) {
    if (!isRecord(value))
        return false;
    const curriculum = value.curriculum;
    const crosswalk = value.contentCrosswalk;
    const licensure = value.licensure;
    if (!isRecord(curriculum) || !isRecord(curriculum.meslCurriculum))
        return false;
    if (!isRecord(crosswalk) || !isRecord(licensure) || !isRecord(curriculum.creditUnitSummary))
        return false;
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
    services;
    catalogPromise = null;
    constructor(services) {
        this.services = services;
    }
    async open() {
        const root = this.services.getRoot();
        if (!root)
            return;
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
                onOpenTopics: this.services.onOpenTopics,
                onPracticeTopics: this.services.onPracticeTopics
            });
        }
        catch (error) {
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
