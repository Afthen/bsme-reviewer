/**
 * src/topics/machine_design/shafting/rigidity_deflection/index.js
 */
import { SHAFT_RIGIDITY_DEFLECTION_VARS_DB } from "@topics/machine_design/shafting/rigidity_deflection/schema.js";
import { SHAFT_RIGIDITY_DEFLECTION_RELATIONS } from "@topics/machine_design/shafting/rigidity_deflection/relations.js";
import { createShaftBearingSpanSpatialView } from "@topics/machine_design/shafting/rigidity_deflection/diagram.js";
import { createShaftRigidityDeflectionSystem } from "@topics/machine_design/shafting/rigidity_deflection/system.js";
export const shaftRigidityDeflectionTopic = Object.freeze({
    id: "shafting_rigidity_deflection",
    title: "Lateral Rigidity: Deflection, Slope & Alignment",
    subject: "Machine Design",
    category: "Shafting",
    noun: "stiffness-critical transmission shaft",
    varsDb: SHAFT_RIGIDITY_DEFLECTION_VARS_DB,
    equations: SHAFT_RIGIDITY_DEFLECTION_RELATIONS,
    // Reuse the span relation's canonical constraints so topic-wide validation
    // and equation-path validation cannot drift apart.
    constraints: Object.freeze(SHAFT_RIGIDITY_DEFLECTION_RELATIONS.find(relation => relation.id === "eq_shaft_rdef_span")
        .constraints.filter(constraint => constraint.left || constraint.terms)),
    createSystem: createShaftRigidityDeflectionSystem,
    createSpatialView: createShaftBearingSpanSpatialView
});
