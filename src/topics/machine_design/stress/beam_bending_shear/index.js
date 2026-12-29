/**
 * src/topics/machine_design/stress/beam_bending_shear/index.js
 * Beam Bending & Transverse Shear Topic.
 */
import { BEAM_BENDING_VARS_DB } from "@topics/machine_design/stress/beam_bending_shear/schema.js";
import { BEAM_BENDING_RELATIONS } from "@topics/machine_design/stress/beam_bending_shear/relations.js";
import { createBeamBendingSystem } from "@topics/machine_design/stress/beam_bending_shear/system.js";
export const beamBendingShearTopic = Object.freeze({
    id: "stress_beam_bending_shear",
    title: "Beam Bending & Transverse Shear",
    subject: "Machine Design",
    category: "Stress",
    noun: "simply supported rectangular beam",
    varsDb: BEAM_BENDING_VARS_DB,
    equations: BEAM_BENDING_RELATIONS,
    createSystem: createBeamBendingSystem
});
