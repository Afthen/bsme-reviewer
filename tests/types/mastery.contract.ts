import { fib, phi, snapToFibonacci } from "../../src/mastery/constants.js";
import {
  betaVariance,
  normalizeSelectionMasses,
  sampleBetaPosterior,
  sampleCategoricalIndex,
  samplePosteriorMastery,
  weightedSampleOrder,
  type MasteryObservation
} from "../../src/mastery/statistics.js";
import {
  buildEquationMaterialProjection,
  formulaComplexity,
  getMasteryMaterialScale,
  type MaterialScale,
  type MaterialTopic
} from "../../src/mastery/material.js";

const fibonacciValue: number = fib(8);
const goldenRatio: number = phi(1);
const snappedWindow: number = snapToFibonacci(4);
const variance: number = betaVariance(2, 3);
const posterior: number = sampleBetaPosterior(2, 3, () => 0.5);
const observation: MasteryObservation = { posteriorAlpha: 4, posteriorBeta: 2 };
const mastery: number = samplePosteriorMastery(observation, () => 0.5);
const normalized: number[] = normalizeSelectionMasses([1, 2, 3]);
const selectedIndex: number = sampleCategoricalIndex(normalized, () => 0.2);
const order: string[] = weightedSampleOrder(["a", "bb"], item => item.length, () => 1, () => 0.5);
const topics: readonly MaterialTopic[] = [{ id: "typed", equations: [{ id: "eq_typed", baseFormula: "x = a + b" }] }];
const projection = buildEquationMaterialProjection(topics);
const complexity: number = formulaComplexity("x = a + b");
const scale: MaterialScale = getMasteryMaterialScale(complexity);
void [fibonacciValue, goldenRatio, snappedWindow, variance, posterior, mastery, selectedIndex, order, projection, scale];
