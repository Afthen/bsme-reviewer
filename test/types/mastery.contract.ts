import {
  COGNITIVE_FADING_THRESHOLD,
  EQUATION_SELECTION_WEIGHT,
  GRAPH_DISTANCE_MAX_HOPS,
  MASTERY_POLICY_VERSION,
  MCQ_RECENCY_WINDOW,
  retentionDecayMultiplier
} from "@mastery/constants.js";
import {
  betaVariance,
  normalizeSelectionMasses,
  sampleBetaPosterior,
  sampleCategoricalIndex,
  samplePosteriorMastery,
  weightedSampleOrder,
  type MasteryObservation
} from "@mastery/statistics.js";
import {
  buildEquationMaterialProjection,
  formulaComplexity,
  getMasteryMaterialScale,
  type MaterialScale,
  type MaterialTopic
} from "@mastery/material.js";
import type { TopicSelectionRandomSource } from "@core/knowledge/topic_mix.js";

const policyVersion: string = MASTERY_POLICY_VERSION;
const maxHops: number = GRAPH_DISTANCE_MAX_HOPS;
const selectionWeight: number = EQUATION_SELECTION_WEIGHT;
const recencyWindow: number = MCQ_RECENCY_WINDOW;
const fadingThreshold: number = COGNITIVE_FADING_THRESHOLD;
const retainedMultiplier: number = retentionDecayMultiplier(2, 3);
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
void [
  policyVersion, maxHops, selectionWeight, recencyWindow, fadingThreshold, retainedMultiplier,
  variance, mastery, posterior, selectedIndex, order, projection, scale, topicSelectionRandomSource
];

import type { MasteryDetails, MasterySummary, MasteryState, UnitConversionFlags } from "@mastery/types.js";
import { getMasteryDetails, recordAttempt, exportMasteryJSON, importMasteryJSON } from "@mastery/engine.js";
import { combineMasterySummaries, summarizeMasteryMaterial } from "@mastery/aggregation.js";
import { readMasteryReplicas, readUnitConversionFlags, validateMasteryReplicas } from "@mastery/storage.js";
import { recordUnitConversionAttempt, getUnitConversionMastery } from "@mastery/unit_conversion.js";
import * as masteryApi from "@mastery/index.js";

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