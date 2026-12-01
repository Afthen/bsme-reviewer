/**
 * Pure equation-path validation for Study's equation-selection activity.
 *
 * This module validates symbolic dependency paths only. It never evaluates
 * numerical values, reads UI state, or writes mastery evidence.
 */
import { isolateVariable } from "../cas/algebra.js";

function canIsolate(formula, variable, varsDb) {
  try { return isolateVariable(formula, variable, varsDb).success; }
  catch { return false; }
}

function activeRelation(relation, systemMode) {
  const variant = relation?.variants && systemMode
    ? relation.variants[systemMode]
    : null;
  const nodes = Array.isArray(variant?.nodes)
    ? variant.nodes
    : (Array.isArray(relation?.nodes) ? relation.nodes : []);
  const baseFormula = variant?.baseFormula ||
    relation?.baseFormula ||
    (relation?.canonical
      ? `${relation.canonical.lhs} = ${relation.canonical.rhs}`
      : "");
  return { variant, nodes: [...new Set(nodes)], baseFormula };
}

export function getEquationSelectionCandidates(relations = [], systemMode, varsDb = {}) {
  return (Array.isArray(relations) ? relations : []).filter(relation => {
    const active = activeRelation(relation, systemMode);
    if (!relation?.id || relation.solverCapable === false || relation.mastery === false ||
        active.nodes.length < 2 || !active.baseFormula) return false;
    return active.nodes.some(target => canIsolate(active.baseFormula, target, varsDb));
  });
}

/**
 * Validate an ordered sequence of relation IDs from explicit givens to goals.
 *
 * A valid path may differ from the generator's reference path. Each selected
 * relation must derive exactly one previously unknown variable. Completion
 * additionally requires every selected relation to belong to the reverse
 * dependency closure of the requested target(s).
 */
/**
 * Build the learner-facing equation-selection payload from a generated problem.
 * Numeric system values, reference solution steps, and answer values are
 * deliberately omitted; only explicit givens, terminal goals, and eligible
 * symbolic relations are returned.
 */
export function buildEquationSelectionExercise(problem) {
  if (!problem || typeof problem.topicId !== "string" ||
      !Array.isArray(problem.givens) || !problem.varsDb ||
      !Array.isArray(problem.solverRelations)) {
    throw new TypeError("A complete generated problem is required for equation selection.");
  }
  const targets = Array.isArray(problem.targets)
    ? [...problem.targets]
    : (typeof problem.goalVar === "string" ? [problem.goalVar] : []);
  if (targets.length === 0 || targets.some(target => problem.givens.includes(target))) {
    throw new TypeError("The generated problem must expose an explicit terminal goal outside its givens.");
  }
  const systemMode = problem.system?.sys || null;
  const exercise = {
    topicId: problem.topicId,
    systemMode,
    givens: [...problem.givens],
    targets,
    relations: getEquationSelectionCandidates(problem.solverRelations, systemMode, problem.varsDb),
    varsDb: problem.varsDb
  };
  const frontier = getEquationSelectionFrontier(exercise);
  if (!frontier.validPrefix || !frontier.targetReachable) {
    throw new TypeError("The generated problem target has no valid isolatable derivation path from its givens.");
  }
  return exercise;
}

/**
 * Return the currently selectable frontier of a dependency DAG.
 *
 * Reverse dependency closure starts at the requested targets and walks
 * backward through isolatable relations. The live frontier then contains
 * only relations that (a) derive exactly one currently unknown variable and
 * (b) derive a variable in that target closure. This keeps unrelated but
 * locally applicable equations from becoming dead-end choices.
 */
function buildReachableDerivationIndex({ givens = [], relations = [], systemMode = null, varsDb = {} } = {}) {
  const depths = new Map([...new Set(Array.isArray(givens) ? givens : [])].map(variable => [variable, 0]));
  const producers = new Map();
  const relationList = Array.isArray(relations) ? relations : [];
  let changed = true;

  while (changed) {
    changed = false;
    for (const relation of relationList) {
      const active = activeRelation(relation, systemMode);
      if (!relation?.id || relation.solverCapable === false || relation.mastery === false ||
          active.nodes.length < 2 || !active.baseFormula) continue;

      for (const outputVariable of active.nodes) {
        if (!canIsolate(active.baseFormula, outputVariable, varsDb)) continue;
        const inputVariables = active.nodes.filter(variable => variable !== outputVariable);
        if (!inputVariables.every(variable => depths.has(variable))) continue;

        const candidateDepth = 1 + Math.max(...inputVariables.map(variable => depths.get(variable)));
        const existingDepth = depths.get(outputVariable);
        const producer = {
          equationId: relation.id,
          outputVariable,
          inputVariables,
          depth: candidateDepth
        };

        if (existingDepth === undefined || candidateDepth < existingDepth) {
          depths.set(outputVariable, candidateDepth);
          producers.set(outputVariable, [producer]);
          changed = true;
        } else if (candidateDepth === existingDepth) {
          const alternatives = producers.get(outputVariable) || [];
          if (!alternatives.some(item => item.equationId === relation.id)) {
            alternatives.push(producer);
            producers.set(outputVariable, alternatives);
          }
        }
      }
    }
  }

  return { depths, producers };
}

/**
 * Return the target-rooted, currently applicable frontier of a derivation DAG.
 *
 * First compute variables that are actually reachable from the current known
 * state. Then trace backward from each requested target through the shortest
 * acyclic producers. This prevents a locally applicable equation from
 * becoming "relevant" merely because it shares a variable with a prerequisite.
 */
export function getEquationSelectionFrontier({
  givens = [],
  targets = [],
  selectedEquationIds = [],
  relations = [],
  systemMode = null,
  varsDb = {}
} = {}) {
  const targetList = Array.isArray(targets) ? targets : (typeof targets === "string" && targets ? [targets] : []);
  const path = validateEquationPath({
    givens, targets, selectedEquationIds, relations, systemMode, varsDb
  });
  if (path.status !== "incomplete" && path.status !== "complete") {
    return {
      validPrefix: false,
      targetReachable: false,
      knownVariables: [...(Array.isArray(givens) ? givens : [])],
      requiredVariables: [],
      availableEquationIds: [],
      lockedReasons: {}
    };
  }
  if (path.complete) {
    return {
      validPrefix: true,
      targetReachable: true,
      knownVariables: [...path.knownVariables],
      requiredVariables: [...new Set(targetList)],
      availableEquationIds: [],
      lockedReasons: {}
    };
  }

  const known = new Set(path.knownVariables);
  const derivations = buildReachableDerivationIndex({
    givens: [...known], relations, systemMode, varsDb
  });
  const targetReachable = targetList.every(target => derivations.depths.has(target));
  const requiredVariables = new Set();
  const relevantProducerIds = new Set();
  const traced = new Set();

  const traceRequired = variable => {
    if (traced.has(variable)) return;
    traced.add(variable);
    requiredVariables.add(variable);
    if (known.has(variable)) return;
    for (const producer of derivations.producers.get(variable) || []) {
      relevantProducerIds.add(producer.equationId);
      producer.inputVariables.forEach(traceRequired);
    }
  };
  targetList.forEach(traceRequired);

  const selected = new Set(selectedEquationIds);
  const availableEquationIds = [];
  const lockedReasons = {};
  for (const relation of Array.isArray(relations) ? relations : []) {
    if (!relation?.id || selected.has(relation.id)) continue;
    const relevantProducers = [...derivations.producers.values()]
      .flat()
      .filter(producer => producer.equationId === relation.id &&
        requiredVariables.has(producer.outputVariable));
    const applicable = relevantProducers.some(producer =>
      !known.has(producer.outputVariable) &&
      producer.inputVariables.every(variable => known.has(variable))
    );

    if (applicable) {
      availableEquationIds.push(relation.id);
    } else {
      lockedReasons[relation.id] = relevantProducerIds.has(relation.id)
        ? "prerequisite_not_determined"
        : "not_on_target_path";
    }
  }

  return {
    validPrefix: true,
    targetReachable,
    knownVariables: [...known],
    requiredVariables: [...requiredVariables],
    availableEquationIds,
    lockedReasons
  };
}
/**
 * Assess one learner-proposed equation/output-variable pair.
 *
 * This is deliberately an assessment API, not a candidate-unlocking API:
 * every eligible relation remains inspectable and selectable in the activity.
 * The learner supplies both the relation and the quantity they intend to
 * isolate; the domain model then explains whether that reasoning is valid.
 */
export function assessEquationChoice({
  givens = [],
  targets = [],
  selectedEquationIds = [],
  equationId,
  targetVar,
  relations = [],
  systemMode = null,
  varsDb = {}
} = {}) {
  const relationList = Array.isArray(relations) ? relations : [];
  const relation = relationList.find(item => item?.id === equationId);
  if (!relation) {
    return { valid: false, reason: "unknown_equation", equationId };
  }

  const frontier = getEquationSelectionFrontier({
    givens, targets, selectedEquationIds, relations: relationList, systemMode, varsDb
  });
  if (!frontier.validPrefix) {
    return { valid: false, reason: "invalid_prefix", equationId };
  }
  if (selectedEquationIds.includes(equationId)) {
    return { valid: false, reason: "equation_already_used", equationId };
  }

  const active = activeRelation(relation, systemMode);
  if (relation.solverCapable === false || relation.mastery === false ||
      active.nodes.length < 2 || !active.baseFormula) {
    return { valid: false, reason: "ineligible_relation", equationId };
  }
  if (!active.nodes.includes(targetVar)) {
    return { valid: false, reason: "invalid_output_variable", equationId, targetVar };
  }

  const known = new Set(frontier.knownVariables);
  // A learner may propose any variable in the equation, but the assessment
  // boundary must remain categorical: never return the unresolved set or a
  // correct-output alias, because either would disclose answer data.
  if (known.has(targetVar)) {
    return {
      valid: false, reason: "output_already_known", equationId, targetVar,
      knownVariables: [...known]
    };
  }
  const unknownVariables = active.nodes.filter(variable => !known.has(variable));
  if (unknownVariables.length > 1) {
    // Keep the diagnosis categorical; the unresolved variable set contains
    // the correct output and must never cross the assessment boundary.
    return { valid: false, reason: "prerequisites_not_known", equationId, targetVar };
  }
  // targetVar was validated as a member of active.nodes and is not known, so
  // exactly one unknown must be targetVar. Keep a non-revealing guard anyway.
  if (unknownVariables.length !== 1 || unknownVariables[0] !== targetVar) {
    return { valid: false, reason: "invalid_output_variable", equationId, targetVar };
  }
  if (!canIsolate(active.baseFormula, targetVar, varsDb)) {
    return { valid: false, reason: "not_isolatable", equationId, targetVar };
  }
  if (!frontier.requiredVariables.includes(targetVar)) {
    return { valid: false, reason: "not_target_relevant", equationId, targetVar };
  }

  const path = validateEquationPath({
    givens,
    targets,
    selectedEquationIds: [...selectedEquationIds, equationId],
    relations: relationList,
    systemMode,
    varsDb
  });
  if (path.status !== "incomplete" && path.status !== "complete") {
    // The path validator may contain unresolved-variable identities. Expose
    // only its categorical reason across the learner assessment boundary.
    return { valid: false, reason: path.reason || "invalid_path", equationId, targetVar };
  }
  return {
    valid: true,
    reason: null,
    equationId,
    targetVar,
    inputVariables: active.nodes.filter(variable => variable !== targetVar),
    knownVariables: [...known],
    path
  };
}

export function validateEquationPath({
  givens = [],
  targets = [],
  selectedEquationIds = [],
  relations = [],
  systemMode = null,
  varsDb = {}
} = {}) {
  const givenList = Array.isArray(givens) ? [...new Set(givens)] : [];
  const targetList = Array.isArray(targets)
    ? [...new Set(targets)]
    : (typeof targets === "string" && targets ? [targets] : []);
  const selected = Array.isArray(selectedEquationIds) ? selectedEquationIds : [];
  const relationList = Array.isArray(relations) ? relations : [];

  if (givenList.length !== givens.length ||
      targetList.length === 0 ||
      selected.some(id => typeof id !== "string" || !id)) {
    return { status: "invalid-input", valid: false, complete: false, reason: "invalid_input" };
  }
  if (targetList.some(target => givenList.includes(target))) {
    return { status: "invalid-input", valid: false, complete: false, reason: "target_is_given" };
  }

  const relationById = new Map();
  for (const relation of relationList) {
    if (!relation?.id || relationById.has(relation.id)) {
      return { status: "invalid-relations", valid: false, complete: false, reason: "duplicate_or_missing_relation_id" };
    }
    relationById.set(relation.id, relation);
  }

  const known = new Set(givenList);
  const producedBy = new Map();
  const acceptedSteps = [];
  const seen = new Set();

  for (let index = 0; index < selected.length; index++) {
    const equationId = selected[index];
    if (seen.has(equationId)) {
      return { status: "invalid", valid: false, complete: false, reason: "duplicate_equation", equationId, index };
    }
    seen.add(equationId);
    const relation = relationById.get(equationId);
    if (!relation) {
      return { status: "invalid", valid: false, complete: false, reason: "unknown_equation", equationId, index };
    }

    const active = activeRelation(relation, systemMode);
    if (relation.solverCapable === false || relation.mastery === false ||
        active.nodes.length < 2 || !active.baseFormula) {
      return { status: "invalid", valid: false, complete: false, reason: "ineligible_relation", equationId, index };
    }
    const unknowns = active.nodes.filter(node => !known.has(node));
    if (unknowns.length !== 1) {
      return {
        status: "invalid",
        valid: false,
        complete: false,
        reason: unknowns.length === 0 ? "redundant_equation" : "not_yet_applicable",
        equationId,
        index,
        unknownVariables: unknowns
      };
    }

    const targetVar = unknowns[0];
    if (!canIsolate(active.baseFormula, targetVar, varsDb)) {
      return { status: "invalid", valid: false, complete: false, reason: "not_isolatable", equationId, index, targetVar };
    }

    const inputVars = active.nodes.filter(node => node !== targetVar);
    const step = {
      equationId,
      masteryId: relation.masteryId || relation.id,
      targetVar,
      inputVars
    };
    acceptedSteps.push(step);
    producedBy.set(targetVar, step);
    known.add(targetVar);
  }

  const missingTargets = targetList.filter(target => !known.has(target));
  if (missingTargets.length > 0) {
    return {
      status: "incomplete",
      valid: false,
      complete: false,
      reason: "target_unreachable",
      missingTargets,
      knownVariables: [...known],
      steps: acceptedSteps
    };
  }

  const requiredEquationIds = new Set();
  const tracedVariables = new Set();
  const traceVariable = variable => {
    if (tracedVariables.has(variable)) return;
    tracedVariables.add(variable);
    const producer = producedBy.get(variable);
    if (!producer) return;
    requiredEquationIds.add(producer.equationId);
    producer.inputVars.forEach(traceVariable);
  };
  targetList.forEach(traceVariable);

  const irrelevantEquationIds = acceptedSteps
    .filter(step => !requiredEquationIds.has(step.equationId))
    .map(step => step.equationId);
  if (irrelevantEquationIds.length > 0) {
    return {
      status: "invalid",
      valid: false,
      complete: false,
      reason: "irrelevant_equation",
      irrelevantEquationIds,
      knownVariables: [...known],
      steps: acceptedSteps
    };
  }

  return {
    status: "complete",
    valid: true,
    complete: true,
    reason: null,
    knownVariables: [...known],
    steps: acceptedSteps,
    contributingEquationIds: acceptedSteps.map(step => step.equationId),
    contributingMasteryIds: acceptedSteps.map(step => step.masteryId)
  };
}
