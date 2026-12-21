import { applyProblemUnitSampling, candidateUnitsFor, findCoupledGroup, makeDraw, sampleConstantUnit, sampleSystemMode, weightedCandidateOrder } from "../../src/core/unit_sampler.js";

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
