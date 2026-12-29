import { applyProblemUnitSampling, candidateUnitsFor, findCoupledGroup, makeDraw, sampleConstantUnit, sampleSystemMode, weightedCandidateOrder } from "../../src/core/physics/unit_sampler.js";

const mode: "SI" | "US" | "MIXED" = sampleSystemMode("MIXED");
const candidates = candidateUnitsFor("SI", "Length", "m");
const firstUnit: string | undefined = candidates[0]?.unit;
const draw: number = makeDraw({ length: { typical: [1, 10] } }, () => 0.5)("length");
const constant = sampleConstantUnit("g", "US");
const group: ReadonlySet<string> | null = findCoupledGroup("T_1");
const ordered = weightedCandidateOrder([{ unit: "m", tokens: 1 }]);
const state = applyProblemUnitSampling({ length: 2, _u: { length: "m" } }, {
  length: { dimension: "Length", unit: "m" }
}, "SI");
void [mode, firstUnit, draw, constant, group, ordered, state];

import { expandIndexedVarsDb } from "../../src/core/knowledge/relation_builder.js";
import type { VariableDatabase } from "../../src/cas/algebra.js";

const indexedVariables: VariableDatabase = expandIndexedVarsDb({
  force_i: {
    name: "Force {i}",
    symbol: "F_{i}",
    unit: "N",
    aliases: ["F_i"],
    nameAliases: ["force {i}"],
    symbolAliases: ["F_i"]
  }
}, 2);
void indexedVariables;
