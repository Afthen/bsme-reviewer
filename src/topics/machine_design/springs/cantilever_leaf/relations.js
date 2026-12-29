/**
 * src/topics/machine_design/springs/cantilever_leaf/relations.js
 * Invertible relations for a graduated-length multi-leaf cantilever spring.
 * The graduated-leaf deflection is δ = 6 F L^3/(n E b t^3) = S L^2/(E t),
 * Khurmi & Gupta, A Textbook of Machine Design, 14th ed. (2005), Ch. 23,
 * p. 869, Fig. 23.29, eq. (vi). The same-length arrangement instead uses
 * δ = 4 F L^3/(n E b t^3) = 2 S L^2/(3 E t), p. 868, Fig. 23.28, eq. (iv).
 * Do not interchange these coefficients or imply that this topic models both
 * arrangements. Rectangular-section identities use I = n*b*t^3/12 and Z = I/(t/2).
 * Source scan: https://d2t1xqejof9utc.cloudfront.net/files/12615/CH-23.PDF?1338278308=#page=49
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { SPRING_BASE_RELATIONS } from "@topics/machine_design/springs/common/relations.js";
export const CANTILEVER_LEAF_RELATIONS = compileRelations([
    ...SPRING_BASE_RELATIONS,
    defineRelation({
        id: "eq_cantilever_leaf_moment",
        name: "Cantilever Root Bending Moment",
        canonicalTex: "M = FL",
        formula: "M = F * L"
    }),
    defineRelation({
        id: "eq_cantilever_leaf_second_moment",
        name: "Stacked Leaf Second Moment of Area",
        canonicalTex: "I = \\frac{n b t^3}{12}",
        formula: "I = n_leaves * b * (t^3) / 12"
    }),
    defineRelation({
        id: "eq_cantilever_leaf_section_modulus",
        name: "Stacked Leaf Section Modulus",
        canonicalTex: "Z = \\frac{I}{t/2}",
        formula: "Z = I / (t / 2)"
    }),
    defineRelation({
        id: "eq_cantilever_leaf_stress_from_section",
        name: "Bending Stress from Moment and Section Modulus",
        canonicalTex: "S = \\frac{M}{Z}",
        formula: "S = M / Z"
    }),
    defineRelation({
        id: "eq_cantilever_leaf_deflection",
        name: "Cantilever Leaf Deflection",
        canonicalTex: "\\delta = \\frac{S L^2}{t E}",
        formula: "delta = (S * (L^2)) / (t * E)"
    }),
    defineRelation({
        id: "eq_cantilever_leaf_stress",
        name: "Cantilever Leaf Bending Stress",
        canonicalTex: "S = \\frac{6 F L}{n b t^2}",
        formula: "S = (6 * F * L) / (n_leaves * b * (t^2))"
    }),
]);
