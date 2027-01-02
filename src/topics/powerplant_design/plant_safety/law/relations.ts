import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

const ONE_METER_IN_FEET = 3.280839895;

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_bosh_top_rail_height",
    name: "Top Rail Height",
    canonicalTex: "h_{tr}=1\\ \\text{m}",
    formula: "h_tr = 1",
    ...systemUnitVariants("h_tr = 1", { h_tr: "m" }, { h_tr: "ft" }, `h_tr = ${ONE_METER_IN_FEET}`)
  }),
  defineRelation({
    id: "eq_bosh_tools_setback",
    name: "Tools and Materials Setback",
    canonicalTex: "d_{tools}=1\\ \\text{m}",
    formula: "d_tools = 1",
    ...systemUnitVariants("d_tools = 1", { d_tools: "m" }, { d_tools: "ft" }, `d_tools = ${ONE_METER_IN_FEET}`)
  }),
  defineRelation({
    id: "eq_bosh_machinery_setback",
    name: "Machinery Setback from Excavation",
    canonicalTex: "d_{mach}=h_{exc}/3",
    formula: "d_mach = h_exc / 3",
    variants: {
      SI: { formula: "d_mach = h_exc / 3" },
      US: { formula: "d_mach = h_exc / 3" }
    }
  }),
  defineRelation({
    id: "eq_bosh_spoil_berm",
    name: "Excavated Spoil Berm",
    canonicalTex: "h_{berm}=h_{exc}/3",
    formula: "h_berm = h_exc / 3",
    variants: {
      SI: { formula: "h_berm = h_exc / 3" },
      US: { formula: "h_berm = h_exc / 3" }
    }
  }),
  defineRelation({
    id: "eq_bosh_barricade_height",
    name: "Excavation Barricade Height",
    canonicalTex: "h_{barr}=1\\ \\text{m}",
    formula: "h_barr = 1",
    ...systemUnitVariants("h_barr = 1", { h_barr: "m" }, { h_barr: "ft" }, `h_barr = ${ONE_METER_IN_FEET}`)
  }),
  defineRelation({
    id: "eq_bosh_shoring_depth",
    name: "Shoring Trigger Depth",
    canonicalTex: "h_{shore}=1\\ \\text{m}",
    formula: "h_shore = 1",
    ...systemUnitVariants("h_shore = 1", { h_shore: "m" }, { h_shore: "ft" }, `h_shore = ${ONE_METER_IN_FEET}`)
  }),
  defineRelation({
    id: "eq_bosh_safety_seminar",
    name: "Safety Seminar Duration",
    canonicalTex: "t_{seminar}=8\\ \\text{h}",
    formula: "t_seminar = 8",
    ...systemUnitVariants("t_seminar = 8", { t_seminar: "h" }, { t_seminar: "h" }, "t_seminar = 8")
  }),
  defineRelation({
    id: "eq_bosh_so1_orientation",
    name: "SO1 Orientation Duration",
    canonicalTex: "t_{SO1}=8\\ \\text{h}",
    formula: "t_so1 = 8",
    ...systemUnitVariants("t_so1 = 8", { t_so1: "h" }, { t_so1: "h" }, "t_so1 = 8")
  }),
  defineRelation({
    id: "eq_bosh_so2_course",
    name: "SO2 Course Duration",
    canonicalTex: "t_{SO2}=40\\ \\text{h}",
    formula: "t_so2 = 40",
    ...systemUnitVariants("t_so2 = 40", { t_so2: "h" }, { t_so2: "h" }, "t_so2 = 40")
  })
]);
