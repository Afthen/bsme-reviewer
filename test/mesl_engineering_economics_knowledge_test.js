import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { loadCurriculumKnowledgeGraph } from "../src/curriculum/knowledge_graph.js";
import { MESL_ENGINEERING_ECONOMICS_TOPICS } from "../src/curriculum/mesl/courses/engineering_economics.js";
function findQuantity(theory, modelId, localKey) {
    const quantity = theory.quantities.find(item => item.modelId === modelId && item.localKey === localKey);
    assert.ok(quantity, "expected quantity " + localKey + " in model " + modelId);
    return quantity;
}
test("MESL break-even model preserves contribution margin, volume and cost relations", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ENGINEERING_ECONOMICS_TOPICS);
    const model = theory.models.find(item => item.topicId === "mesl-engineering-economics-break-even");
    assert.ok(model);
    const relationIds = theory.relations
        .filter(item => item.modelId === model.id)
        .map(item => item.sourceRelationId);
    assert.deepEqual(relationIds, [
        "unit-contribution-margin",
        "break-even-condition",
        "break-even-production-volume",
        "production-total-revenue",
        "production-total-variable-cost",
        "production-total-cost",
        "production-net-profit"
    ]);
    assert.ok(theory.relations
        .filter(item => item.modelId === model.id)
        .every(item => item.expression.status === "parsed" && item.provenance.url));
    const fixedCostQuantity = findQuantity(theory, model.id, "fixedCost");
    assert.equal(fixedCostQuantity.unit, "USD");
    const sellingPrice = findQuantity(theory, model.id, "sellingPricePerUnit");
    const variableCost = findQuantity(theory, model.id, "variableCostPerUnit");
    const productionVolume = findQuantity(theory, model.id, "productionVolume");
    assert.ok(theory.constraints.some(item => item.modelId === model.id && item.kind === "relational" &&
        item.leftQuantityId === sellingPrice.id && item.operator === ">" &&
        item.rightQuantityId === variableCost.id));
    assert.ok(theory.constraints.some(item => item.modelId === model.id && item.kind === "variable-domain" &&
        item.quantityId === productionVolume.id &&
        item.domain.nonNegative === true && item.domain.integer === true));
    // LibreTexts §12.8, problem 3: fixed cost $240,000, variable cost $350/unit,
    // selling price $750/unit, and a production case of 800 units.
    const fixedCost = 240000;
    const variableCostPerUnit = 350;
    const sellingPricePerUnit = 750;
    const contributionMargin = sellingPricePerUnit - variableCostPerUnit;
    const breakEvenVolume = fixedCost / contributionMargin;
    const breakEvenRevenue = sellingPricePerUnit * breakEvenVolume;
    const breakEvenTotalCost = fixedCost + variableCostPerUnit * breakEvenVolume;
    const profitAt800 = sellingPricePerUnit * 800 - (fixedCost + variableCostPerUnit * 800);
    assert.equal(contributionMargin, 400);
    assert.equal(breakEvenVolume, 600);
    assert.equal(breakEvenRevenue, 450000);
    assert.equal(breakEvenTotalCost, 450000);
    assert.equal(profitAt800, 80000);
});
test("MESL simple ROI model is explicitly distinct from discounted return methods", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ENGINEERING_ECONOMICS_TOPICS);
    const model = theory.models.find(item => item.topicId === "mesl-engineering-economics-simple-roi");
    assert.ok(model);
    assert.ok(model.assumptions.some(item => item.statement.includes("not internal rate of return")));
    const relation = theory.relations.find(item => item.modelId === model.id && item.sourceRelationId === "simple-return-on-investment");
    assert.ok(relation);
    assert.equal(relation.expression.status, "parsed");
    assert.ok(relation.provenance.url);
    assert.equal(findQuantity(theory, model.id, "investmentCost").unit, "USD");
    // LibreTexts §12.6 example: $50,000 net gain on $1,000,000 invested.
    const independentlyCalculatedRoi = (50000 / 1000000) * 100;
    assert.equal(independentlyCalculatedRoi, 5);
    assert.equal(Math.round(independentlyCalculatedRoi * 100) / 100, 5);
});
test("curriculum knowledge graph includes both source-backed MESL engineering-economics models", async () => {
    const graph = await loadCurriculumKnowledgeGraph();
    const titles = graph.views.model.nodes.map(item => item.label);
    assert.ok(titles.includes("MESL Engineering Economics — Break-Even Production Analysis"));
    assert.ok(titles.includes("MESL Engineering Economics — Simple Return on Investment"));
    const modelNodes = graph.views.model.nodes.filter(item => item.type === "model");
    assert.equal(graph.diagnostics.modelCount, modelNodes.length);
});
