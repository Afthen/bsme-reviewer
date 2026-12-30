/**
 * Explicit mastery policy constants and named rules.
 *
 * Every numeric value here is a versioned policy hypothesis
 * (docs/learning-design.md §2.1), not a universal mathematical law. Values
 * without a direct citation in docs/learning-ux-evidence.md are labeled plain
 * defaults. Changing a value or rule requires updating MASTERY_POLICY_VERSION
 * and the decision record in docs/flow-state-decisions.md.
 */

export const MASTERY_POLICY_VERSION = "mastery-policy-2026-12-30-r2";

export const MASTERY_PRIOR_MEAN = 0.5;
export const MASTERY_PRIOR_STRENGTH = 6;

/** Mastery criterion 0.80 (Bloom, 1968, Learning for Mastery; evidence E1). */
export const MASTERY_CRITERION = 0.8;

/**
 * Plain-default fading rule: support fades one step per mastery band and starts
 * once equation mastery reaches the mastered band (0.80 mastery criterion).
 */
export const COGNITIVE_FADING_THRESHOLD = MASTERY_CRITERION;

export interface GraphDistanceBand {
  readonly belowMastery: number;
  readonly hops: number;
}

/**
 * Plain-default mastery bands mapped to mastery-to-challenge graph hops:
 * building 0.00-0.39 -> 1, developing 0.40-0.59 -> 2, proficient 0.60-0.79 -> 3,
 * mastered 0.80-0.89 -> 4, higher mastery 0.90-0.99 -> 5. Full mastery uses
 * GRAPH_DISTANCE_MAX_HOPS (7).
 */
export const GRAPH_DISTANCE_BANDS: readonly GraphDistanceBand[] = Object.freeze([
  Object.freeze({ belowMastery: 0.4, hops: 1 }),
  Object.freeze({ belowMastery: 0.6, hops: 2 }),
  Object.freeze({ belowMastery: 0.8, hops: 3 }),
  Object.freeze({ belowMastery: 0.9, hops: 4 }),
  Object.freeze({ belowMastery: 1.0, hops: 5 })
]);

/** Hops requested when mastery is at or above every explicit band (full mastery). */
export const GRAPH_DISTANCE_MAX_HOPS = 7;

/** Plain default: maximum candidate givens allowed while expanding a graph path. */
export const GRAPH_CANDIDATE_SET_CAP = 20;

/** Plain default: path exploration attempts for below-threshold and high-mastery learners. */
export const GRAPH_PATH_TRIALS = 3;
export const GRAPH_PATH_TRIALS_HIGH_MASTERY = 5;

/**
 * Plain default: include at most this many eligible candidate distractors.
 * Generated-problem distractors carry no misconception metadata, so every
 * eligible non-alternative candidate is included deterministically up to this cap.
 */
export const DISTRACTOR_INCLUSION_CAP = 3;

/** Plain default: 0.5/0.5 evidence and material-work weight for equation-selection practice. */
export const EQUATION_SELECTION_WEIGHT = 0.5;

/**
 * Plain default: linear recency weights over the last MCQ_RECENCY_WINDOW items.
 * Position 0 is the oldest retained attempt with weight 1; each newer attempt
 * adds 1, up to weight 5 for the newest attempt.
 */
export const MCQ_RECENCY_WINDOW = 5;
export function mcqRecencyWeight(positionIndex: number): number {
  if (!Number.isFinite(positionIndex) || positionIndex < 0) return 0;
  return Math.trunc(positionIndex) + 1;
}

/** Plain default: MCQ weakness is mastery below the proficient band start (0.60). */
export const MCQ_WEAK_MASTERY_THRESHOLD = 0.6;

/** Plain default: 1% relative numeric answer tolerance with an absolute floor. */
export const NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER = 0.01;
export const NUMERIC_TOLERANCE_ABSOLUTE_FLOOR = 1e-4;

/** Plain-default partial-credit policy for variable-role and equivalent-unit answers. */
export const WRONG_VARIABLE_CORRECT_UNIT_CREDIT = 0.5;
export const WRONG_VARIABLE_WRONG_UNIT_CREDIT = 0.25;
export const WRONG_VARIABLE_ROLE_SCALE_ANOTHER_REQUIRED = 1;
export const WRONG_VARIABLE_ROLE_SCALE_GIVEN = 0.75;
export const WRONG_VARIABLE_ROLE_SCALE_DAG_CONNECTED = 0.5;
export const EQUIVALENT_UNIT_PARTIAL_CREDIT = 0.5;

/** Plain default: halve faded-prerequisite feedback weight per solution-DAG edge. */
export const ANCESTOR_FADE_DECAY_PER_DEPTH = 0.5;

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
