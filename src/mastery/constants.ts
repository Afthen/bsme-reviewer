/**
 * Explicit mastery policy constants and named rules.
 *
 * Every numeric value here is a versioned policy hypothesis
 * (docs/learning-design.md §2.1), not a universal mathematical law. Changing a
 * value or rule requires updating MASTERY_POLICY_VERSION and the decision record
 * in docs/flow-state-decisions.md.
 */

export const MASTERY_POLICY_VERSION = "mastery-policy-2026-12-30";

export const MASTERY_PRIOR_MEAN = 0.5;
export const MASTERY_PRIOR_STRENGTH = 6;

/** Faded intermediate steps are those at or above this selection mastery. */
export const COGNITIVE_FADING_THRESHOLD = 0.7639320225002103;

export interface GraphDistanceBand {
  readonly belowMastery: number;
  readonly hops: number;
}

/** Mastery-ordered graph-hop ladder used to match generated problem depth. */
export const GRAPH_DISTANCE_BANDS: readonly GraphDistanceBand[] = Object.freeze([
  Object.freeze({ belowMastery: 0.3819660112501051, hops: 1 }),
  Object.freeze({ belowMastery: 0.6180339887498948, hops: 2 }),
  Object.freeze({ belowMastery: 0.7639320225002103, hops: 3 }),
  Object.freeze({ belowMastery: 0.8541019662496846, hops: 5 }),
  Object.freeze({ belowMastery: 0.9098300562505258, hops: 5 }),
  Object.freeze({ belowMastery: 0.9442719099991588, hops: 8 })
]);

/** Hops requested when mastery is at or above every explicit band. */
export const GRAPH_DISTANCE_MAX_HOPS = 21;

/** Maximum candidate givens allowed while expanding a graph path. */
export const GRAPH_CANDIDATE_SET_CAP = 21;

/** Path exploration attempts for below-threshold and high-mastery learners. */
export const GRAPH_PATH_TRIALS = 3;
export const GRAPH_PATH_TRIALS_HIGH_MASTERY = 5;

/** Probability of including one distractor given in a generated problem. */
export const DISTRACTOR_INCLUSION_PROBABILITY = 0.14589803375031543;

/** Relative evidence and material-work weight for equation-selection practice. */
export const EQUATION_SELECTION_WEIGHT = 0.3819660112501051;

/** Bayesian prior and recency weighting for MCQ question mastery. */
export const MCQ_RECENCY_WINDOW = 5;
export const MCQ_RECENCY_WEIGHT_DECAY = 0.6180339887498948;
export const MCQ_WEAK_MASTERY_THRESHOLD = 0.6180339887498948;

/** Numeric answer tolerance policy: relative multiplier with an absolute floor. */
export const NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER = 0.008130618755783347;
export const NUMERIC_TOLERANCE_ABSOLUTE_FLOOR = 1e-4;

/** Partial-credit policy constants for variable-role and equivalent-unit answers. */
export const WRONG_VARIABLE_CORRECT_UNIT_CREDIT = 0.3819660112501051;
export const WRONG_VARIABLE_WRONG_UNIT_CREDIT = 0.23606797749978967;
export const WRONG_VARIABLE_ROLE_SCALE_ANOTHER_REQUIRED = 1;
export const WRONG_VARIABLE_ROLE_SCALE_GIVEN = 0.6180339887498948;
export const WRONG_VARIABLE_ROLE_SCALE_DAG_CONNECTED = 0.3819660112501051;
export const EQUIVALENT_UNIT_PARTIAL_CREDIT = 0.6180339887498948;

/** Per-edge fade weight for a faded prerequisite one solution-DAG edge upstream. */
export const ANCESTOR_FADE_DECAY_PER_DEPTH = 0.6180339887498948;

/** Named retention rule: evidence decays exponentially with complexity times elapsed material exposure. */
export function retentionDecayMultiplier(complexity: number, elapsedExposure: number): number {
  return Math.exp(-complexity * elapsedExposure);
}

/** Resolve requested graph hops from selection mastery using the explicit ladder. */
export function graphDistanceHops(mastery: number): number {
  const band = GRAPH_DISTANCE_BANDS.find(entry => mastery < entry.belowMastery);
  return band ? band.hops : GRAPH_DISTANCE_MAX_HOPS;
}

/** Resolve faded-ancestor feedback weight from the graph distance to the prerequisite. */
export function ancestorFadeWeight(depth: number): number {
  if (!Number.isFinite(depth) || depth <= 0) return 0;
  return Math.pow(ANCESTOR_FADE_DECAY_PER_DEPTH, Math.trunc(depth));
}
