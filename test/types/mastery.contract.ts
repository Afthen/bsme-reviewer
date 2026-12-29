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
import type { TopicSelectionRandomSource } from "../../src/core/knowledge/topic_mix.js";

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
const topicSelectionRandomSource: TopicSelectionRandomSource = () => 0.5;
void [fibonacciValue, goldenRatio, snappedWindow, variance, mastery, posterior, selectedIndex, order, projection, scale, topicSelectionRandomSource];

import type { MasteryDetails, MasterySummary, MasteryState, UnitConversionFlags } from "../../src/mastery/types.js";
import { getMasteryDetails, recordAttempt, exportMasteryJSON, importMasteryJSON } from "../../src/mastery/engine.js";
import { combineMasterySummaries, summarizeMasteryMaterial } from "../../src/mastery/aggregation.js";
import { readMasteryReplicas, readUnitConversionFlags, validateMasteryReplicas } from "../../src/mastery/storage.js";
import { recordUnitConversionAttempt, getUnitConversionMastery } from "../../src/mastery/unit_conversion.js";
import * as masteryApi from "../../src/mastery/index.js";

const details: MasteryDetails = getMasteryDetails("eq_typed");
const summary: MasterySummary = summarizeMasteryMaterial([], () => details);
const combined: MasterySummary = combineMasterySummaries([summary]);
const state: MasteryState = masteryApi.loadMastery();
const flags: UnitConversionFlags = readUnitConversionFlags();
const replicaValidator: (value: unknown) => value is ReturnType<typeof readMasteryReplicas> = validateMasteryReplicas;
const attemptRecorder: typeof recordAttempt = recordAttempt;
const exporter: typeof exportMasteryJSON = exportMasteryJSON;
const importer: typeof importMasteryJSON = importMasteryJSON;
const conversionRecorder: typeof recordUnitConversionAttempt = recordUnitConversionAttempt;
const conversionLookup: typeof getUnitConversionMastery = getUnitConversionMastery;
void [combined, state, flags, replicaValidator, attemptRecorder, exporter, importer, conversionRecorder, conversionLookup];