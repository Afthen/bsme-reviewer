import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildCurriculumExplorerModel, buildKnowledgeGraphExplorerModel, filterCurriculumCourses } from "../src/ui/curriculum/curriculum_explorer_view.js";
import { loadCurriculumKnowledgeGraph } from "../src/curriculum/knowledge_graph.js";
const catalog = JSON.parse(readFileSync(new URL("../src/curriculum/catalog.json", import.meta.url), "utf8"));
const model = buildCurriculumExplorerModel(catalog);
test("explorer summary reconciles CHED units and separates supplemental content", () => {
    assert.equal(model.totalUnits, 172);
    assert.equal(model.technicalUnits, 122);
    assert.equal(model.nontechnicalUnits, 50);
    assert.equal(model.sampleCourseCount, 67);
    assert.equal(model.courses.length, 67);
    assert.equal(model.foundationCount, catalog.curriculum.foundationalSupplement.length);
    assert.equal(model.generatedProblemTopicCount, catalog.contentCrosswalk.generatedProblemTopics.length);
    assert.equal(model.mcqBankCount, catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === "repository-mcq-bank").length);
    assert.equal(model.externalSupplementalBankCount, catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === "external-supplemental-bank").length);
    assert.equal(model.groups.reduce((sum, group) => sum + group.courses.length, 0), model.courses.length);
    assert.equal(model.groups.reduce((sum, group) => sum + group.units, 0), model.totalUnits);
    assert.equal(model.courses.some(course => course.mcqItems.some(item => item.classification === "external-supplemental-bank")), false);
});
test("every course has one valid and explicitly classified PRC mapping", () => {
    const courseIds = catalog.curriculum.courses.map(course => course.id).sort();
    const mappingIds = catalog.curriculumToLicensure.map(mapping => mapping.courseId).sort();
    assert.deepEqual(mappingIds, courseIds);
    assert.equal(new Set(mappingIds).size, mappingIds.length);
    const groups = new Map(catalog.licensure.examinationGroups.map(group => [group.id, new Set(group.competencies.map(item => item.id))]));
    for (const mapping of catalog.curriculumToLicensure) {
        for (const groupId of mapping.prcGroupIds)
            assert.ok(groups.has(groupId), "unknown PRC group " + groupId);
        for (const competencyId of mapping.competencyIds) {
            assert.ok(mapping.prcGroupIds.some(groupId => groups.get(groupId)?.has(competencyId)), "unknown competency " + mapping.courseId + ":" + competencyId);
        }
        if (mapping.status === "direct") {
            assert.ok(mapping.prcGroupIds.length > 0);
            assert.ok(mapping.competencyIds.length > 0);
        }
        else if (mapping.status === "related") {
            assert.ok(mapping.prcGroupIds.length > 0);
            assert.ok(mapping.competencyIds.length > 0);
            assert.ok(mapping.notes.length > 0);
        }
        else {
            assert.deepEqual(mapping.prcGroupIds, []);
            assert.deepEqual(mapping.competencyIds, []);
        }
    }
    assert.equal(model.directPrcCourseCount, catalog.curriculumToLicensure.filter(mapping => mapping.status === "direct" && model.courses.some(course => course.id === mapping.courseId)).length);
    assert.equal(model.relatedPrcCourseCount, catalog.curriculumToLicensure.filter(mapping => mapping.status === "related" && model.courses.some(course => course.id === mapping.courseId)).length);
});
test("MESL, MELE, content, and search filters return the intended course sets", () => {
    const mesl = catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative");
    assert.ok(mesl);
    assert.deepEqual(filterCurriculumCourses(model.courses, "mesl", "").map(course => course.id).sort(), [...new Set(catalog.curriculum.meslCurriculum.courses.flatMap(course => course.relatedCatalogCourseIds))].sort());
    assert.ok(filterCurriculumCourses(model.courses, "mele-direct", "").every(course => course.prcStatus === "direct"));
    assert.ok(filterCurriculumCourses(model.courses, "mele-related", "").every(course => course.prcStatus === "related"));
    assert.ok(filterCurriculumCourses(model.courses, "content-available", "").every(course => course.hasContent));
    assert.ok(filterCurriculumCourses(model.courses, "content-planned", "").every(course => !course.hasContent));
    const thermodynamics = filterCurriculumCourses(model.courses, "all", "thermodynamics");
    assert.ok(thermodynamics.some(course => course.id === "thermodynamics-1"));
    assert.ok(thermodynamics.some(course => course.id === "thermodynamics-2"));
});
test("MESL Statics force-equilibrium exposes stable vector assessment topic identities", () => {
    const module = model.meslCourses.find(course => course.id === "mesl-statics")
        ?.modules.find(item => item.id === "force-equilibrium");
    assert.deepEqual(module?.knowledgeTopicIds, [
        "mesl-statics-vector-dot-product",
        "mesl-statics-vector-cross-product"
    ]);
});
test("MESL practice actions are limited to the implemented vector and inclined-member assessment slices", () => {
    const statics = model.meslCourses.find(course => course.id === "mesl-statics")
        ?.modules.find(item => item.id === "force-equilibrium");
    const trigonometry = model.meslFoundations.find(group => group.id === "plane-trigonometry")
        ?.modules.find(item => item.id === "identities-applications");
    assert.deepEqual(statics?.knowledgeTopicIds, [
        "mesl-statics-vector-dot-product",
        "mesl-statics-vector-cross-product"
    ]);
    assert.ok(trigonometry?.candidateKnowledgeTopicIds?.includes("mesl-trig-inclined-member-vertical-projection"));
    assert.ok(trigonometry?.candidateKnowledgeTopicIds?.includes("mesl-trig-inclined-member-horizontal-projection"));
});
test("MESL plane and spherical trigonometry candidate outcome links retain semantic-review findings", () => {
    const find = (groupId, moduleId, outcomeIndex) => model.meslFoundations
        .find(group => group.id === groupId)?.modules.find(module => module.id === moduleId)
        ?.candidateOutcomeMappings.find(mapping => mapping.sourceOutcomeIndex === outcomeIndex);
    const reviewed = [
        find("plane-trigonometry", "angles-triangles", 0),
        find("plane-trigonometry", "angles-triangles", 1),
        find("plane-trigonometry", "identities-applications", 0),
        find("plane-trigonometry", "identities-applications", 1),
        find("spherical-trigonometry", "spherical-geometry", 0),
        find("spherical-trigonometry", "spherical-geometry", 1),
        find("spherical-trigonometry", "spherical-relations", 0),
        find("spherical-trigonometry", "spherical-relations", 1),
        find("algebra", "algebraic-operations", 0),
        find("algebra", "algebraic-operations", 1),
        find("algebra", "equations-polynomials", 0),
        find("algebra", "equations-polynomials", 1),
        find("advanced-algebra", "functions-polynomials", 0),
        find("advanced-algebra", "functions-polynomials", 1),
        find("advanced-algebra", "exponential-complex", 0),
        find("advanced-algebra", "exponential-complex", 1),
        find("plane-solid-geometry", "plane-geometry", 0),
        find("plane-solid-geometry", "plane-geometry", 1),
        find("plane-solid-geometry", "measurement-spatial", 0),
        find("plane-solid-geometry", "measurement-spatial", 1),
        find("analytic-geometry", "coordinates-lines", 0),
        find("analytic-geometry", "coordinates-lines", 1),
        find("analytic-geometry", "conics-3d", 0),
        find("analytic-geometry", "conics-3d", 1),
        find("statistics-probability", "descriptive-data", 0),
        find("statistics-probability", "descriptive-data", 1),
        find("statistics-probability", "descriptive-data", 2),
        find("statistics-probability", "probability-inference", 0),
        find("statistics-probability", "probability-inference", 1),
        find("statistics-probability", "probability-inference", 2),
        find("differential-calculus", "limits-derivatives", 0),
        find("differential-calculus", "limits-derivatives", 1),
        find("differential-calculus", "limits-derivatives", 2),
        find("differential-calculus", "limits-derivatives", 3),
        find("differential-calculus", "derivative-applications", 0),
        find("differential-calculus", "derivative-applications", 1),
        find("differential-calculus", "derivative-applications", 2),
        find("differential-calculus", "derivative-applications", 3),
        find("integral-calculus", "integral-theory", 0),
        find("integral-calculus", "integral-theory", 1),
        find("integral-calculus", "integral-theory", 2),
        find("integral-calculus", "integration-applications", 0),
        find("integral-calculus", "integration-applications", 1),
        find("integral-calculus", "integration-applications", 2),
        find("differential-equations", "first-order-odes", 0),
        find("differential-equations", "first-order-odes", 1),
        find("differential-equations", "first-order-odes", 2),
        find("differential-equations", "higher-order-systems", 0),
        find("differential-equations", "higher-order-systems", 1),
        find("differential-equations", "higher-order-systems", 2)
    ];
    assert.equal(reviewed.length, 50);
    assert.ok(reviewed.every(mapping => mapping?.status === "candidate"));
    assert.ok(reviewed.every(mapping => mapping?.semanticReview?.reviewedAt === "2026-12-29"));
    assert.ok(reviewed.every(mapping => Array.isArray(mapping?.semanticReview?.missingCapabilities)));
    assert.ok(reviewed.every(mapping => mapping.semanticReview.status === "sufficient" || mapping.semanticReview.missingCapabilities.length > 0));
    assert.ok(reviewed.slice(0, 7).every(mapping => mapping.semanticReview.status === "partial"));
    assert.equal(reviewed[7].semanticReview.status, "unsupported");
    assert.ok(reviewed[7].semanticReview.rationale.includes("approximation error"));
    assert.ok(reviewed.slice(8, 16).every(mapping => mapping.semanticReview.status === "partial"));
    assert.ok(reviewed[15].semanticReview.missingCapabilities.some(item => item.includes("phase")));
    assert.deepEqual(reviewed.slice(16, 24).map(mapping => mapping.semanticReview.status), [
        "partial", "sufficient", "partial", "sufficient", "sufficient", "sufficient", "partial", "partial"
    ]);
    assert.ok(reviewed[17].semanticReview.rationale.includes("square metres"));
    assert.ok(reviewed[23].semanticReview.missingCapabilities.some(item => item.includes("rotated")));
    assert.deepEqual(reviewed.slice(24, 30).map(mapping => mapping.semanticReview.status), [
        "sufficient", "partial", "sufficient", "sufficient", "sufficient", "sufficient"
    ]);
    assert.deepEqual(reviewed.slice(30).map(mapping => mapping.semanticReview.status), [
        "partial", "sufficient", "sufficient", "partial",
        "partial", "partial", "partial", "partial",
        "partial", "sufficient", "sufficient",
        "partial", "partial", "partial",
        "partial", "partial", "sufficient",
        "partial", "partial", "sufficient"
    ]);
    assert.ok(reviewed[30].semanticReview.rationale.includes("finite difference quotient"));
    assert.ok(reviewed[34].semanticReview.missingCapabilities.some(item => item.toLowerCase().includes("implicit constraint")));
    assert.ok(reviewed[43].semanticReview.missingCapabilities.some(item => item.includes("error bounds")));
    assert.ok(reviewed[48].semanticReview.missingCapabilities.some(item => item.toLowerCase().includes("complex-conjugate")));
});
test("MESL course candidate outcome mappings retain typed-model semantic reviews", () => {
    const find = (courseId, moduleId, outcomeIndex) => model.meslCourses
        .find(course => course.id === courseId)?.modules.find(module => module.id === moduleId)
        ?.candidateOutcomeMappings.find(mapping => mapping.sourceOutcomeIndex === outcomeIndex);
    const reviewed = [
        find("mesl-advanced-mathematics", "linear-algebra", 0),
        find("mesl-advanced-mathematics", "linear-algebra", 1),
        find("mesl-advanced-mathematics", "linear-algebra", 2),
        find("mesl-advanced-mathematics", "advanced-analysis", 0),
        find("mesl-advanced-mathematics", "advanced-analysis", 1),
        find("mesl-advanced-mathematics", "advanced-analysis", 2),
        find("mesl-advanced-mathematics", "advanced-analysis", 3),
        find("mesl-statics", "force-equilibrium", 0),
        find("mesl-statics", "force-equilibrium", 1),
        find("mesl-statics", "force-equilibrium", 2),
        find("mesl-statics", "force-equilibrium", 3),
        find("mesl-statics", "force-equilibrium", 4),
        find("mesl-statics", "structures-friction", 0),
        find("mesl-statics", "structures-friction", 1),
        find("mesl-statics", "structures-friction", 2),
        find("mesl-statics", "structures-friction", 3),
        find("mesl-dynamics", "kinematics", 0),
        find("mesl-dynamics", "kinematics", 1),
        find("mesl-dynamics", "kinematics", 2),
        find("mesl-dynamics", "kinetics-vibration", 0),
        find("mesl-dynamics", "kinetics-vibration", 1),
        find("mesl-dynamics", "kinetics-vibration", 2),
        find("mesl-strength-of-materials", "stress-deformation", 0),
        find("mesl-strength-of-materials", "stress-deformation", 1),
        find("mesl-strength-of-materials", "stress-deformation", 2),
        find("mesl-strength-of-materials", "torsion-bending-failure", 0),
        find("mesl-strength-of-materials", "torsion-bending-failure", 1),
        find("mesl-strength-of-materials", "torsion-bending-failure", 2),
        find("mesl-strength-of-materials", "torsion-bending-failure", 3),
        find("mesl-engineering-economics", "time-value", 0),
        find("mesl-engineering-economics", "time-value", 1),
        find("mesl-engineering-economics", "alternatives-risk", 0),
        find("mesl-engineering-economics", "alternatives-risk", 1)
    ];
    assert.equal(reviewed.length, 33);
    assert.ok(reviewed.every(mapping => mapping?.status === "candidate"));
    assert.ok(reviewed.every(mapping => mapping?.semanticReview?.reviewedAt === "2026-12-29"));
    assert.ok(reviewed.every(mapping => Array.isArray(mapping?.semanticReview?.missingCapabilities)));
    assert.ok(reviewed.every(mapping => mapping.semanticReview.status === "sufficient" || mapping.semanticReview.missingCapabilities.length > 0));
    assert.equal(reviewed[12].semanticReview.status, "partial");
    assert.ok(reviewed[12].semanticReview.rationale.includes("external load components"));
    assert.ok(reviewed[29].semanticReview.rationale.includes("PHP"));
    assert.equal(reviewed[30].semanticReview.status, "sufficient");
    assert.ok(reviewed[32].semanticReview.missingCapabilities.some(item => item.includes("currency")));
});
test("PRC weights, MESL scope, and recommended prerequisite labels remain coherent", () => {
    assert.equal(model.prcGroups.reduce((sum, group) => sum + group.weightPercent, 0), 100);
    assert.equal(model.meslFoundations.length, catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative").foundationIds.length);
    assert.equal(model.meslCourses.length, catalog.curriculum.meslCurriculum.courses.length);
    assert.equal(model.meslPracticeTopics.length, 4);
    assert.equal(model.meslFoundations.length, 10);
    assert.equal(model.meslStudyReferences.length, catalog.curriculum.meslCurriculum.studyReferences.length);
    assert.ok(model.meslStudyReferences.some(reference => reference.publisher === "OpenStax"));
    assert.ok(model.meslStudyReferences.some(reference => reference.publisher === "MIT OpenCourseWare"));
    assert.ok(model.meslFoundations.find(item => item.id === "plane-solid-geometry").referenceCoverageNote.includes("solid-geometry"));
    const course = model.courses.find(item => item.prerequisiteIds.length > 0);
    if (course) {
        const expected = course.prerequisiteIds.map(id => catalog.curriculum.courses.find(item => item.id === id)?.title ?? id);
        assert.deepEqual(course.prerequisiteTitles, expected);
    }
});
test("knowledge graph is derived from canonical loaded topic models and preserves candidate-only semantics", async () => {
    const graph = await loadCurriculumKnowledgeGraph();
    assert.ok(graph.diagnostics.modelCount > 0);
    assert.ok(graph.diagnostics.quantityCount > 0);
    assert.ok(graph.diagnostics.relationCount > 0);
    assert.equal(graph.views.quantity.nodes.length, graph.diagnostics.quantityCount);
    assert.ok(graph.views.relation.nodes.some(node => node.type === "relation"));
    assert.ok(graph.views.model.nodes.some(node => node.type === "model"));
    assert.ok(graph.views.model.nodes.some(node => node.label.startsWith("MESL Statics")));
    assert.ok(graph.views.model.nodes.some(node => node.label.startsWith("MESL Dynamics")));
    assert.ok(graph.views.model.nodes.some(node => node.label.startsWith("MESL Strength")));
    assert.ok(graph.views.model.nodes.some(node => node.label.startsWith("MESL Advanced Mathematics")));
    assert.ok(graph.views.model.nodes.some(node => node.label.startsWith("MESL — Derivative of a Constant")));
    assert.ok(graph.views.subject.nodes.some(node => node.type === "subject"));
    assert.ok(graph.views.concept.nodes.some(node => node.id === "concept:mathematics.real-scalar"));
    assert.ok(graph.candidateCorrespondences.every(candidate => candidate.canUnify === false));
    assert.equal(graph.views.quantity.edges.some(edge => edge.type === "corresponds-to"), false);
    const preview = buildKnowledgeGraphExplorerModel(graph, "quantity", "", 5);
    assert.equal(preview.totalNodes, graph.views.quantity.nodes.length);
    assert.equal(preview.nodes.length, Math.min(5, preview.totalNodes));
    assert.equal(preview.totalEdges, graph.views.quantity.edges.length);
    assert.equal(preview.candidateCount, graph.candidateCorrespondences.length);
});
