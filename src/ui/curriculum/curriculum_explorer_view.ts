import type { EngineeringKnowledgeGraph, KnowledgeGraphNode, KnowledgeGraphResolution } from "@core/knowledge/knowledge_graph.js";
export type CoverageStatus = "direct" | "related" | "not-in-prc-tos";
export type CurriculumFilter = "all" | "mesl" | "mele-direct" | "mele-related" | "content-available" | "content-planned";

export interface CurriculumModule {
  id: string;
  title: string;
  topics: string[];
  learningOutcomes: string[];
  assessmentPatterns: string[];
  referenceIds?: string[];
  knowledgeTopicIds?: string[];
  candidateKnowledgeTopicIds: string[];
  knowledgeMappingStatus: "candidate" | "unmapped";
  candidateLegacyTopicIds?: string[];
  legacyKnowledgeMappingStatus?: "candidate" | "unmapped";
  candidateOutcomeMappings: Array<{
    outcomeId: string;
    sourceOutcomeIndex: number;
    status: "candidate" | "unmapped";
    candidateKnowledgeTopicIds: string[];
    candidateLegacyTopicIds: string[];
    semanticReview?: {
      status: "sufficient" | "partial" | "incorrect" | "unsupported";
      rationale: string;
      missingCapabilities: string[];
      reviewedAt: string;
      reviewBasis: "typed-model-inspection";
    };
  }>;
}

export interface CurriculumCatalog {
  curriculum: {
    courses: Array<{ id: string; title: string; groupId: string; sourceStatus: string; units: number; prerequisiteIds: string[] }>;
    groups: Array<{ id: string; title: string; programSection: string }>;
    foundationalSupplement: Array<{ id: string; title: string }>;
    integrativeScopes: Array<{ id: string; title: string; notes: string; foundationIds: string[]; courseIds: string[]; professionalPracticeTopicIds: string[] }>;
    meslCurriculum: {
      schemaVersion: number; provenance: string; status: string; notes: string;
      studyReferences: Array<{
        id: string; title: string; authors: string[]; publisher: string;
        resourceType: "open-textbook" | "open-course" | "public-domain-text";
        url: string; scope: string;
        authorityStatus: "recommended-study-resource-not-official-requirement";
      }>;
      sourceRegistry: Array<{
        id: string; title: string; authorityType: string; issuingBody: string;
        approvalDate?: string; edition?: string;
        sourceUrls: Array<{ label: string; url: string; sourceType: string }>;
        accessStatus: string; currentnessStatus: string; notes: string;
      }>;
      foundations: Array<{
        id: string; title: string; modules: CurriculumModule[];
        referenceCoverageStatus?: "provisional" | "partial" | "unmapped";
        referenceCoverageNote?: string;
      }>;
      courses: Array<{ id: string; title: string; relatedCatalogCourseIds: string[]; relatedProfessionalPracticeTopicIds?: string[]; modules: CurriculumModule[] }>;
      professionalPracticeTopics: Array<{ id: string; title: string; sourceId: string; relatedSourceIds?: string[]; authorityType: string; modules: CurriculumModule[] }>;
    };
    electiveOptions: Array<{ id: string; title: string; options: string[] }>;
    programChoices: string[];
    creditUnitSummary: { totalMinimumUnits: number; technicalUnits: number; nontechnicalUnits: number; groupUnits: Array<{ groupId: string; units: number }> };
  };
  curriculumToLicensure: Array<{ courseId: string; status: CoverageStatus; prcGroupIds: string[]; competencyIds: string[]; notes: string }>;
  contentCrosswalk: {
    generatedProblemTopics: Array<{ contentId: string; title: string; primaryCourseId: string; classification: string; prcGroupIds: string[] }>;
    multipleChoiceBanks: Array<{ contentId: string; title: string; primaryCourseId: string; classification: string; prcGroupIds: string[] }>;
  };
  licensure: {
    examinationGroups: Array<{ id: string; title: string; weightPercent: number; competencies: Array<{ id: string; title: string; weightPercentWithinGroup?: number }> }>;
    professionalPracticeTopics: Array<{ id: string; title: string }>;
  };
}

export interface CourseModel {
  id: string;
  title: string;
  groupId: string;
  groupTitle: string;
  units: number;
  prerequisiteIds: string[];
  prerequisiteTitles: string[];
  topicItems: CurriculumCatalog["contentCrosswalk"]["generatedProblemTopics"];
  mcqItems: CurriculumCatalog["contentCrosswalk"]["multipleChoiceBanks"];
  prcStatus: CoverageStatus;
  prcGroupTitles: string[];
  prcNotes: string;
  mesl: boolean;
  hasContent: boolean;
  searchText: string;
  sourceStatus: string;
}

export interface ExplorerModel {
  totalUnits: number;
  technicalUnits: number;
  nontechnicalUnits: number;
  sampleCourseCount: number;
  generatedProblemTopicCount: number;
  mcqBankCount: number;
  externalSupplementalBankCount: number;
  foundationCount: number;
  directPrcCourseCount: number;
  relatedPrcCourseCount: number;
  courses: CourseModel[];
  groups: Array<{ id: string; title: string; units: number; courses: CourseModel[] }>;
  foundations: Array<{ id: string; title: string }>;
  meslScope: CurriculumCatalog["curriculum"]["integrativeScopes"][number] | null;
  meslFoundations: CurriculumCatalog["curriculum"]["meslCurriculum"]["foundations"];
  meslCourses: CurriculumCatalog["curriculum"]["meslCurriculum"]["courses"];
  meslPracticeTopics: CurriculumCatalog["curriculum"]["meslCurriculum"]["professionalPracticeTopics"];
  meslStudyReferences: CurriculumCatalog["curriculum"]["meslCurriculum"]["studyReferences"];
  prcGroups: Array<{
    id: string; title: string; weightPercent: number;
    competencies: Array<{ id: string; title: string; weightPercentWithinGroup?: number }>;
    directCourseCount: number; relatedCourseCount: number; topicCount: number; mcqBankCount: number;
  }>;
  electiveOptions: Array<{ id: string; title: string; options: string[] }>;
  programChoices: string[];
}

const REPOSITORY_BANK = "repository-mcq-bank";
const EXTERNAL_BANK = "external-supplemental-bank";
const CHED_SAMPLE_PREFIX = "ched-sample-";

export function buildCurriculumExplorerModel(catalog: CurriculumCatalog): ExplorerModel {
  const groupMap = new Map(catalog.curriculum.groups.map(group => [group.id, group]));
  const unitMap = new Map(catalog.curriculum.creditUnitSummary.groupUnits.map(group => [group.groupId, group.units]));
  const prcMap = new Map(catalog.licensure.examinationGroups.map(group => [group.id, group]));
  const mappingMap = new Map(catalog.curriculumToLicensure.map(mapping => [mapping.courseId, mapping]));
  const mesl = catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative") ?? null;
  const meslCurriculum = catalog.curriculum.meslCurriculum;
  const meslIds = new Set(meslCurriculum.courses.flatMap(course => course.relatedCatalogCourseIds));
  const titles = new Map(catalog.curriculum.courses.map(course => [course.id, course.title]));
  const topicsByCourse = new Map<string, typeof catalog.contentCrosswalk.generatedProblemTopics>();
  const banksByCourse = new Map<string, typeof catalog.contentCrosswalk.multipleChoiceBanks>();
  for (const item of catalog.contentCrosswalk.generatedProblemTopics) {
    const list = topicsByCourse.get(item.primaryCourseId) ?? [];
    list.push(item);
    topicsByCourse.set(item.primaryCourseId, list);
  }
  const banks = catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === REPOSITORY_BANK);
  const external = catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === EXTERNAL_BANK);
  for (const item of banks) {
    const list = banksByCourse.get(item.primaryCourseId) ?? [];
    list.push(item);
    banksByCourse.set(item.primaryCourseId, list);
  }
  const courses: CourseModel[] = catalog.curriculum.courses
    .filter(course => groupMap.get(course.groupId)?.programSection !== "supplemental")
    .map(course => {
      const group = groupMap.get(course.groupId);
      const mapping = mappingMap.get(course.id);
      const topicItems = topicsByCourse.get(course.id) ?? [];
      const mcqItems = banksByCourse.get(course.id) ?? [];
      const prcGroupTitles = (mapping?.prcGroupIds ?? []).map(id => prcMap.get(id)?.title).filter((value): value is string => value !== undefined);
      const groupTitle = group?.title ?? course.groupId;
      const prcNotes = mapping?.notes ?? "No course-level PRC mapping is recorded.";
      const hasContent = topicItems.length + mcqItems.length > 0;
      const searchText = [course.title, groupTitle, ...topicItems.map(item => item.title), ...mcqItems.map(item => item.title), ...prcGroupTitles, prcNotes].join(" ").toLowerCase();
      return {
        ...course,
        groupTitle,
        topicItems,
        mcqItems,
        prcStatus: mapping?.status ?? "not-in-prc-tos",
        prcGroupTitles,
        prcNotes,
        mesl: meslIds.has(course.id),
        hasContent,
        searchText,
        prerequisiteTitles: course.prerequisiteIds.map(id => titles.get(id) ?? id)
      };
    });
  const coursesById = new Map(courses.map(course => [course.id, course]));
  const groups = catalog.curriculum.groups.filter(group => group.programSection !== "supplemental").map(group => ({
    id: group.id,
    title: group.title,
    units: unitMap.get(group.id) ?? 0,
    courses: courses.filter(course => course.groupId === group.id)
  }));
  const prcGroups = catalog.licensure.examinationGroups.map(group => {
    const mappings = catalog.curriculumToLicensure.filter(mapping => mapping.prcGroupIds.includes(group.id));
    return {
      ...group,
      directCourseCount: mappings.filter(mapping => mapping.status === "direct").length,
      relatedCourseCount: mappings.filter(mapping => mapping.status === "related").length,
      topicCount: catalog.contentCrosswalk.generatedProblemTopics.filter(item => item.prcGroupIds.includes(group.id)).length,
      mcqBankCount: banks.filter(item => item.prcGroupIds.includes(group.id)).length
    };
  });
  const meslFoundations = meslCurriculum.foundations;
  const meslCourses = meslCurriculum.courses;
  const meslPracticeTopics = meslCurriculum.professionalPracticeTopics;
  const officialMappings = catalog.curriculumToLicensure.filter(mapping => coursesById.has(mapping.courseId));
  return {
    totalUnits: catalog.curriculum.creditUnitSummary.totalMinimumUnits,
    technicalUnits: catalog.curriculum.creditUnitSummary.technicalUnits,
    nontechnicalUnits: catalog.curriculum.creditUnitSummary.nontechnicalUnits,
    sampleCourseCount: courses.filter(course => course.sourceStatus.startsWith(CHED_SAMPLE_PREFIX)).length,
    generatedProblemTopicCount: catalog.contentCrosswalk.generatedProblemTopics.length,
    mcqBankCount: banks.length,
    externalSupplementalBankCount: external.length,
    foundationCount: catalog.curriculum.foundationalSupplement.length,
    directPrcCourseCount: officialMappings.filter(mapping => mapping.status === "direct").length,
    relatedPrcCourseCount: officialMappings.filter(mapping => mapping.status === "related").length,
    courses,
    groups,
    foundations: catalog.curriculum.foundationalSupplement,
    meslScope: mesl,
    meslFoundations,
    meslCourses,
    meslPracticeTopics,
    meslStudyReferences: meslCurriculum.studyReferences,
    prcGroups,
    electiveOptions: catalog.curriculum.electiveOptions,
    programChoices: catalog.curriculum.programChoices
  };
}

export function filterCurriculumCourses(courses: CourseModel[], filter: CurriculumFilter, query: string): CourseModel[] {
  const term = query.trim().toLowerCase();
  return courses.filter(course => {
    if (term && !course.searchText.includes(term)) return false;
    if (filter === "mesl") return course.mesl;
    if (filter === "mele-direct") return course.prcStatus === "direct";
    if (filter === "mele-related") return course.prcStatus === "related";
    if (filter === "content-available") return course.hasContent;
    if (filter === "content-planned") return !course.hasContent;
    return true;
  });
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function list(container: HTMLElement, items: string[], empty = "No entries."): void {
  if (!items.length) {
    container.append(el("p", "curriculum-empty-note", empty));
    return;
  }
  const ul = el("ul", "curriculum-detail-list");
  for (const item of items) ul.append(el("li", "", item));
  container.append(ul);
}

function renderMeslCurriculumSection(model: ExplorerModel, options: CurriculumExplorerOptions): HTMLElement {
  const section = el("section", "curriculum-reference-section");
  section.id = "curriculum-mesl-scope";
  section.append(
    el("h2", "curriculum-section-title", model.meslScope?.title ?? "MESL curriculum"),
    el("p", "curriculum-scope-note", model.meslScope?.notes ?? "Owner-supplied study scope; not an official CHED or PRC taxonomy."),
    el("p", "curriculum-scope-note", "Initial authored MESL outline · 10 foundations · 7 course entries · 4 professional-practice areas. Recommended study references are learning resources, not official CHED or PRC requirements. Current development focus: BSME Integrative, beginning with the MESL study scope. MESL is the first focused slice, not the full Integrative syllabus; the complete scope and institution-specific capstone context remain to be confirmed. This MESL outline is not an Integrative syllabus.")
  );
  const grid = el("div", "curriculum-reference-grid");
  const referenceById = new Map(model.meslStudyReferences.map(reference => [reference.id, reference] as const));
  const renderModules = (container: HTMLElement, modules: CurriculumModule[], includeAssessment: boolean): void => {
    for (const module of modules) {
      const moduleRow = el("details", "curriculum-module-row");
      moduleRow.append(el("summary", "curriculum-detail-heading", module.title));
      const moduleBody = el("div", "curriculum-module-details");
      list(moduleBody, module.topics);
      moduleBody.append(el("p", "curriculum-detail-heading", "Learning outcomes"));
      list(moduleBody, module.learningOutcomes);
      if (includeAssessment) {
        moduleBody.append(el("p", "curriculum-detail-heading", "Assessment patterns"));
        list(moduleBody, module.assessmentPatterns);
      }
      const practiceLabel = module.id === "force-equilibrium"
        ? "Practice vector operations"
        : module.id === "identities-applications"
          ? "Practice inclined-member projections"
          : null;
      if (practiceLabel && (module.knowledgeTopicIds?.length || module.candidateKnowledgeTopicIds?.length) && options.onPracticeTopics) {
        const practice = el("button", "btn btn-primary curriculum-practice-module", practiceLabel);
        practice.type = "button";
        practice.addEventListener("click", () => options.onPracticeTopics?.(module.knowledgeTopicIds ?? module.candidateKnowledgeTopicIds ?? []));
        moduleBody.append(practice);
      }
      const studyTopicId = options.onStudyTopic ? studyTopicForModule(module, options.studyTopicIds ?? []) : null;
      if (studyTopicId) {
        const study = el("button", "btn btn-primary curriculum-study-module", "Study");
        study.type = "button";
        study.addEventListener("click", () => options.onStudyTopic?.(studyTopicId));
        moduleBody.append(study);
      }
      const references = (module.referenceIds ?? []).flatMap(id => {
        const reference = referenceById.get(id);
        return reference ? [reference] : [];
      });
      if (references.length) {
        moduleBody.append(el("p", "curriculum-detail-heading", "Recommended study references"));
        const referenceList = el("ul", "curriculum-detail-list");
        for (const reference of references) {
          const item = el("li");
          const anchor = el("a", "curriculum-reference-link", reference.title);
          anchor.href = reference.url;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          item.append(anchor);
          referenceList.append(item);
        }
        moduleBody.append(referenceList);
      }
      moduleRow.append(moduleBody);
      container.append(moduleRow);
    }
  };
  const foundationCard = el("article", "curriculum-reference-card");
  foundationCard.append(el("h3", "", "Mathematical foundations"));
  for (const foundation of model.meslFoundations) {
    const details = el("details", "curriculum-course-row");
    details.dataset.curriculumId = foundation.id;
    details.append(el("summary", "curriculum-course-summary", foundation.title));
    const body = el("div", "curriculum-course-details");
    if (foundation.referenceCoverageNote) body.append(el("p", "curriculum-scope-note", foundation.referenceCoverageNote));
    renderModules(body, foundation.modules, true);
    details.append(body);
    foundationCard.append(details);
  }
  const courseCard = el("article", "curriculum-reference-card");
  courseCard.append(el("h3", "", "Engineering course entries"));
  for (const course of model.meslCourses) {
    const details = el("details", "curriculum-course-row");
    details.dataset.curriculumId = course.id;
    details.append(el("summary", "curriculum-course-summary", course.title));
    const body = el("div", "curriculum-course-details");
    renderModules(body, course.modules, true);
    details.append(body);
    courseCard.append(details);
  }
  const practiceCard = el("article", "curriculum-reference-card");
  practiceCard.append(el("h3", "", "Professional practice"));
  for (const topic of model.meslPracticeTopics) {
    const details = el("details", "curriculum-course-row");
    details.dataset.curriculumId = topic.id;
    details.append(el("summary", "curriculum-course-summary", topic.title));
    const body = el("div", "curriculum-course-details");
    renderModules(body, topic.modules, false);
    body.append(el("p", "curriculum-scope-note", "Source: " + topic.sourceId + " · " + topic.authorityType));
    details.append(body);
    practiceCard.append(details);
  }
  grid.append(foundationCard, courseCard, practiceCard);
  section.append(grid);
  return section;
}

function metric(id: string, label: string, value: string, detail: string): HTMLElement {
  const card = el("article", "curriculum-metric-card");
  card.dataset.metric = id;
  card.append(el("p", "curriculum-metric-label", label), el("p", "curriculum-metric-value", value), el("p", "curriculum-metric-detail", detail));
  return card;
}

function courseRow(course: CourseModel): HTMLDetailsElement {
  const details = el("details", "curriculum-course-row");
  details.dataset.courseId = course.id;
  details.dataset.prcStatus = course.prcStatus;
  const summary = el("summary", "curriculum-course-summary");
  summary.append(el("span", "curriculum-course-title", course.title), el("span", "curriculum-course-units", course.units + " units"));
  const tags = el("span", "curriculum-course-tags");
  tags.append(el("span", course.hasContent ? "curriculum-tag curriculum-tag-available" : "curriculum-tag curriculum-tag-planned", course.hasContent ? (course.topicItems.length + course.mcqItems.length) + " content sets" : "No mapped content yet"));
  const prcLabel = course.prcStatus === "direct" ? "MELE direct" : course.prcStatus === "related" ? "MELE supporting" : "Not in PRC TOS";
  tags.append(el("span", course.prcStatus === "direct" ? "curriculum-tag curriculum-tag-direct" : "curriculum-tag", prcLabel));
  if (course.mesl) tags.append(el("span", "curriculum-tag curriculum-tag-mesl", "MESL"));
  summary.append(tags);
  const body = el("div", "curriculum-course-details");
  body.append(el("p", "curriculum-course-content-count", course.topicItems.length + " generated-problem topics · " + course.mcqItems.length + " BSME MCQ banks"));
  if (course.topicItems.length) {
    body.append(el("p", "curriculum-detail-heading", "Generated problems"));
    list(body, course.topicItems.map(item => item.title));
  }
  if (course.mcqItems.length) {
    body.append(el("p", "curriculum-detail-heading", "Multiple-choice banks"));
    list(body, course.mcqItems.map(item => item.title));
  }
  body.append(el("p", "curriculum-course-prc-note", (course.prcGroupTitles.length ? course.prcGroupTitles.join(" · ") + ". " : "") + course.prcNotes));
  if (course.prerequisiteTitles.length) body.append(el("p", "curriculum-course-prerequisites", "Recommended learning prerequisites: " + course.prerequisiteTitles.join(", ") + "."));
  details.append(summary, body);
  return details;
}

export interface KnowledgeGraphExplorerModel {
  readonly resolution: KnowledgeGraphResolution;
  readonly totalNodes: number;
  readonly totalEdges: number;
  readonly cycleCount: number;
  readonly topologicalCount: number;
  readonly candidateCount: number;
  readonly nodes: readonly KnowledgeGraphNode[];
  readonly edges: readonly { readonly id: string; readonly label: string; readonly evidence: string }[];
}

export function buildKnowledgeGraphExplorerModel(
  graph: EngineeringKnowledgeGraph,
  resolution: KnowledgeGraphResolution,
  query = "",
  limit = 30
): KnowledgeGraphExplorerModel {
  const view = graph.views[resolution];
  const term = query.trim().toLocaleLowerCase("en-US");
  const maximum = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 30;
  const nodeById = new Map(view.nodes.map(node => [node.id, node] as const));
  const nodes = view.nodes.filter(node => !term || node.label.toLocaleLowerCase("en-US").includes(term)).slice(0, maximum);
  const edges = view.edges.flatMap(edge => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (!source || !target) return [];
    if (term && !source.label.toLocaleLowerCase("en-US").includes(term) &&
        !target.label.toLocaleLowerCase("en-US").includes(term)) return [];
    return [{
      id: edge.id,
      label: source.label + " — " + edge.type + " → " + target.label,
      evidence: edge.provenance.citation ?? edge.provenance.description ?? ""
    }];
  }).slice(0, maximum);
  return Object.freeze({
    resolution,
    totalNodes: view.nodes.length,
    totalEdges: view.edges.length,
    cycleCount: view.cyclicNodeIds.length,
    topologicalCount: view.topologicalOrder.length,
    candidateCount: graph.candidateCorrespondences.length,
    nodes: Object.freeze(nodes),
    edges: Object.freeze(edges)
  });
}

const KNOWLEDGE_GRAPH_RESOLUTIONS: readonly (readonly [KnowledgeGraphResolution, string])[] = Object.freeze([
  ["quantity", "Quantities"],
  ["relation", "Relations"],
  ["concept", "Concepts"],
  ["model", "Models"],
  ["topic", "Topics"],
  ["subject", "Subjects"]
]);

function renderKnowledgeGraphSection(): HTMLElement {
  const section = el("section", "curriculum-reference-section curriculum-knowledge-graph");
  section.id = "curriculum-knowledge-graph";
  section.append(
    el("h2", "curriculum-section-title", "Discovered engineering knowledge"),
    el("p", "curriculum-knowledge-graph-description", "Explore relationships derived from the topic corpus and typed MESL course knowledge, with provenance preserved. The graph is loaded only when requested.")
  );

  const loadButton = el("button", "btn curriculum-knowledge-graph-load", "Discover relationships");
  loadButton.type = "button";
  const status = el("p", "curriculum-knowledge-graph-status", "Not loaded");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const controls = el("div", "curriculum-knowledge-graph-controls");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Knowledge graph resolution");
  const searchLabel = el("label", "curriculum-filter-label", "Filter graph");
  searchLabel.htmlFor = "curriculum-knowledge-graph-search";
  searchLabel.hidden = true;
  const search = el("input", "curriculum-search-input curriculum-knowledge-graph-search");
  search.id = "curriculum-knowledge-graph-search";
  search.type = "search";
  search.placeholder = "Find a quantity, relation, concept, model, topic, or subject";
  search.autocomplete = "off";
  search.hidden = true;
  controls.hidden = true;

  const content = el("div", "curriculum-knowledge-graph-content");
  content.id = "curriculum-knowledge-graph-content";
  content.setAttribute("role", "region");
  content.setAttribute("aria-label", "Knowledge graph results");
  content.hidden = true;
  let graph: EngineeringKnowledgeGraph | null = null;
  let activeResolution: KnowledgeGraphResolution = "quantity";

  const renderLoadedGraph = (): void => {
    if (!graph) return;
    controls.replaceChildren();
    for (const [resolution, label] of KNOWLEDGE_GRAPH_RESOLUTIONS) {
      const tab = el("button", "btn btn-secondary curriculum-knowledge-graph-tab", label);
      tab.type = "button";
      tab.dataset.knowledgeGraphResolution = resolution;
      tab.setAttribute("aria-pressed", String(activeResolution === resolution));
      tab.addEventListener("click", () => {
        activeResolution = resolution;
        renderLoadedGraph();
      });
      controls.append(tab);
    }

    const model = buildKnowledgeGraphExplorerModel(graph, activeResolution, search.value);
    const summary = el("p", "curriculum-knowledge-graph-summary",
      model.totalNodes + " nodes · " + model.totalEdges + " edges · " +
      model.cycleCount + " cyclic nodes · " + model.candidateCount + " correspondence candidates");
    const cycleMessage = activeResolution === "subject"
      ? "Subject links are classification metadata, not mathematical prerequisites."
      : activeResolution === "concept"
        ? "Concept links use explicit engineeringConceptId metadata only; missing concept IDs are not inferred from names or dimensions."
      : activeResolution === "topic"
        ? "Topic membership groups model scopes; it is not a mathematical dependency."
      : model.cycleCount > 0
        ? "Cycles are present in this resolution; no topological ordering is claimed."
        : "No dependency cycles detected in this resolution.";
    const cycleNote = el("p", "curriculum-knowledge-graph-status", cycleMessage);
    const grid = el("div", "curriculum-knowledge-graph-grid");
    const nodePanel = el("section", "curriculum-knowledge-graph-column");
    nodePanel.append(el("h3", "curriculum-detail-heading", "Nodes"));
    const nodeList = el("ul", "curriculum-knowledge-graph-list");
    for (const node of model.nodes) nodeList.append(el("li", "", node.label + " · " + node.type));
    if (model.nodes.length === 0) nodeList.append(el("li", "curriculum-empty-note", "No matching nodes."));
    nodePanel.append(nodeList);

    const edgePanel = el("section", "curriculum-knowledge-graph-column");
    edgePanel.append(el("h3", "curriculum-detail-heading", "Relationships"));
    const edgeList = el("ul", "curriculum-knowledge-graph-list");
    for (const edge of model.edges) {
      const item = el("li", "", edge.label);
      if (edge.evidence) item.title = edge.evidence;
      edgeList.append(item);
    }
    if (model.edges.length === 0) edgeList.append(el("li", "curriculum-empty-note", "No matching relationships."));
    edgePanel.append(edgeList);
    grid.append(nodePanel, edgePanel);
    const limitNote = el("p", "curriculum-knowledge-graph-status",
      "Showing up to 30 matching nodes and relationships. Correspondence candidates remain evidence only; they are not accepted dependencies.");
    content.replaceChildren(summary, cycleNote, grid, limitNote);
  };

  search.addEventListener("input", renderLoadedGraph);
  loadButton.addEventListener("click", () => {
    loadButton.disabled = true;
    status.textContent = "Loading canonical topic models and discovering relationships…";
    void import("@curriculum/knowledge_graph.js")
      .then(module => module.loadCurriculumKnowledgeGraph())
      .then(value => {
      graph = value;
      loadButton.hidden = true;
      searchLabel.hidden = false;
      search.hidden = false;
      controls.hidden = false;
      content.hidden = false;
      status.textContent = "Knowledge graph loaded from " + value.diagnostics.modelCount + " canonical models.";
      renderLoadedGraph();
    }).catch(error => {
      status.textContent = "Knowledge graph unavailable. Retry to load it again.";
      loadButton.disabled = false;
      console.error("Could not load the engineering knowledge graph:", error);
    });
  });

  section.append(loadButton, status, controls, searchLabel, search, content);
  return section;
}

export interface CurriculumExplorerOptions {
  onBack?: () => void;
  onOpenTopics?: () => void;
  onPracticeTopics?: (topicIds: readonly string[]) => void;
  onStudyTopic?: (topicId: string) => void;
  studyTopicIds?: readonly string[];
}

export function studyTopicForModule(module: CurriculumModule, studyTopicIds: readonly string[] = []): string | null {
  const wanted = new Set(studyTopicIds);
  const topicIds = [...(module.knowledgeTopicIds ?? []), ...(module.candidateKnowledgeTopicIds ?? [])];
  return topicIds.find(topicId => wanted.has(topicId)) ?? null;
}

export function renderCurriculumExplorerView(root: HTMLElement, catalog: CurriculumCatalog, options: CurriculumExplorerOptions = {}): ExplorerModel {
  const model = buildCurriculumExplorerModel(catalog);
  root.replaceChildren();
  root.classList.add("curriculum-explorer-panel");
  const page = el("div", "curriculum-explorer");
  const header = el("header", "curriculum-explorer-header");
  const heading = el("div", "curriculum-explorer-heading");
  heading.append(el("p", "curriculum-eyebrow", "BSME · PHILIPPINES"), el("h1", "curriculum-page-title", "Curriculum"), el("p", "curriculum-page-description", "Discover engineering concepts, quantities, equations, and topic connections, then explore curriculum and professional requirements."));
  header.append(heading);
  const backButton = el("a", "btn curriculum-back", "Back to study");
  backButton.setAttribute("href", "#view-study");
  if (options.onBack) backButton.addEventListener("click", event => { event.preventDefault(); options.onBack?.(); });
  header.append(backButton);
  if (options.onOpenTopics) {
    const button = el("button", "btn btn-primary curriculum-open-topics", "Select topics");
    button.type = "button";
    button.addEventListener("click", options.onOpenTopics);
    header.append(button);
  }
  page.append(header);
  page.append(renderKnowledgeGraphSection());
  page.append(renderMeslCurriculumSection(model, options));

  const metrics = el("section", "curriculum-metrics");
  metrics.setAttribute("aria-label", "Curriculum summary");
  metrics.append(
    metric("units", "CHED sample curriculum", String(model.totalUnits), model.technicalUnits + " technical · " + model.nontechnicalUnits + " non-technical units"),
    metric("courses", "CHED course entries", String(model.sampleCourseCount), "Required sample curriculum entries"),
    metric("problem-topics", "Generated-problem topics", String(model.generatedProblemTopicCount), "Mapped to academic courses"),
    metric("mcq-banks", "BSME MCQ banks", String(model.mcqBankCount), model.externalSupplementalBankCount + " external CSE banks excluded"),
    metric("foundations", "Supplemental foundations", String(model.foundationCount), "Includes the owner-supplied MESL study scope"),
    metric("mele-mapping", "MELE course mappings", String(model.directPrcCourseCount + model.relatedPrcCourseCount), model.directPrcCourseCount + " direct · " + model.relatedPrcCourseCount + " supporting")
  );
  page.append(metrics);

  const filters = el("section", "curriculum-filters");
  filters.setAttribute("aria-label", "Search and filter curriculum courses");
  const searchLabel = el("label", "curriculum-filter-label", "Search courses and mapped content");
  searchLabel.htmlFor = "curriculum-search";
  const search = el("input", "curriculum-search-input");
  search.id = "curriculum-search";
  search.type = "search";
  search.placeholder = "Search a course, topic, or PRC area";
  search.autocomplete = "off";
  const filterLabel = el("label", "curriculum-filter-label", "Show");
  filterLabel.htmlFor = "curriculum-filter";
  const filter = el("select", "curriculum-filter-select");
  filter.id = "curriculum-filter";
  const filterOptions: Array<[CurriculumFilter, string]> = [["all", "All courses"], ["mesl", "MESL scope"], ["mele-direct", "Direct MELE coverage"], ["mele-related", "Supporting MELE courses"], ["content-available", "Practice content available"], ["content-planned", "Content not yet available"]];
  for (const pair of filterOptions) {
    const option = el("option", "", pair[1]);
    option.value = pair[0];
    filter.append(option);
  }
  const resultCount = el("p", "curriculum-result-count", model.courses.length + " courses");
  resultCount.id = "curriculum-result-count";
  resultCount.setAttribute("role", "status");
  resultCount.setAttribute("aria-live", "polite");
  filters.append(searchLabel, search, filterLabel, filter, resultCount);
  page.append(filters);

  const groupsRoot = el("div", "curriculum-course-groups");
  groupsRoot.id = "curriculum-course-groups";
  for (const group of model.groups) {
    const section = el("section", "curriculum-course-group");
    section.dataset.groupId = group.id;
    const headerNode = el("header", "curriculum-group-header");
    headerNode.append(el("h2", "curriculum-group-title", group.title), el("span", "curriculum-group-units", group.units + " units"));
    const rows = el("div", "curriculum-course-list");
    for (const course of group.courses) rows.append(courseRow(course));
    section.append(headerNode, rows);
    groupsRoot.append(section);
  }
  page.append(groupsRoot);

  const foundations = el("section", "curriculum-reference-section");
  foundations.id = "curriculum-foundations";
  foundations.append(el("h2", "curriculum-section-title", "Supplemental mathematical foundations"), el("p", "curriculum-scope-note", "These foundations broaden the reviewer beyond the named CHED sample courses; they are not additional CHED credit-unit requirements."));
  list(foundations, model.foundations.map(item => item.title));
  page.append(foundations);



  const prc = el("section", "curriculum-reference-section");
  prc.id = "curriculum-prc-groups";
  prc.append(el("h2", "curriculum-section-title", "MELE examination coverage"), el("p", "curriculum-scope-note", "PRC examination weights are shown separately from CHED academic credit units. Direct and supporting course mappings are distinguished."));
  const prcList = el("div", "curriculum-prc-list");
  for (const group of model.prcGroups) {
    const details = el("details", "curriculum-prc-card");
    const summary = el("summary", "curriculum-prc-summary");
    summary.append(el("span", "curriculum-prc-title", group.title), el("span", "curriculum-prc-weight", group.weightPercent + "%"));
    const body = el("div", "curriculum-prc-details");
    body.append(el("p", "", group.directCourseCount + " direct course mappings · " + group.relatedCourseCount + " supporting courses · " + group.topicCount + " generated topics · " + group.mcqBankCount + " BSME MCQ banks"));
    list(body, group.competencies.map(item => item.title + (item.weightPercentWithinGroup === undefined ? "" : " · " + item.weightPercentWithinGroup + "%")));
    details.append(summary, body);
    prcList.append(details);
  }
  prc.append(prcList);
  page.append(prc);

  const electives = el("section", "curriculum-reference-section");
  electives.id = "curriculum-elective-options";
  electives.append(el("h2", "curriculum-section-title", "Suggested ME elective areas"));
  const electiveList = el("div", "curriculum-elective-list");
  for (const cluster of model.electiveOptions) {
    const details = el("details", "curriculum-elective-card");
    details.append(el("summary", "", cluster.title));
    list(details, cluster.options);
    electiveList.append(details);
  }
  electives.append(electiveList);
  page.append(electives);

  const choices = el("section", "curriculum-reference-section");
  choices.append(el("h2", "curriculum-section-title", "HEI curriculum choices"), el("p", "curriculum-scope-note", "These choices are institution-dependent and are not additional universal course requirements."));
  list(choices, model.programChoices);
  page.append(choices);
  page.append(el("p", "curriculum-external-note", model.externalSupplementalBankCount + " Civil Service Exam MCQ banks are retained as external supplemental material and are not counted as BSME or MELE coverage."));
  const textAlternative = el("section", "curriculum-text-alternative");
  textAlternative.setAttribute("aria-label", "Text alternative to topic map");
  textAlternative.append(el("h2", "curriculum-text-alternative-heading", "Topic list"));
  const altList = el("ul", "curriculum-text-alternative-list");
  for (const row of Array.from(page.querySelectorAll(".curriculum-course-row"))) {
    const title = row.querySelector(".curriculum-course-title, summary")?.textContent?.trim() ?? "";
    altList.append(el("li", "curriculum-text-alternative-item", title));
  }
  textAlternative.append(altList);
  page.append(textAlternative);

  root.append(page);

  const update = (): void => {
    const visible = filterCurriculumCourses(model.courses, filter.value as CurriculumFilter, search.value);
    const visibleIds = new Set(visible.map(course => course.id));
    for (const row of root.querySelectorAll<HTMLElement>("[data-course-id]")) row.hidden = !visibleIds.has(row.dataset.courseId ?? "");
    for (const group of root.querySelectorAll<HTMLElement>("[data-group-id]")) group.hidden = group.querySelectorAll("[data-course-id]:not([hidden])").length === 0;
    resultCount.textContent = visible.length + " of " + model.courses.length + " courses";
  };
  search.addEventListener("input", update);
  filter.addEventListener("change", update);
  update();
  return model;
}