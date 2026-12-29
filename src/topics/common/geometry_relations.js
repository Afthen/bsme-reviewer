import { defineRelation } from "../../core/knowledge/relation_builder.js";
/**
 * Shared core geometry primitive for the area of a solid circular cross-section.
 * The caller supplies topic-local variable names; the equation definition remains centralized.
 */
export function defineCircularCrossSectionAreaRelation(options) {
    return defineRelation({
        id: options.id,
        name: options.name,
        canonicalTex: options.canonicalTex,
        formula: options.areaVariable + " = (pi * (" + options.diameterVariable + "^2)) / 4"
    });
}
