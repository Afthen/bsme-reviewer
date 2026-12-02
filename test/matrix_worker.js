/**
 * test/matrix_worker.js
 * Parallel worker evaluating derivation matrix Layers 1 & 2 for a subset of topics.
 * Applies KaTeX structural template memoization and deterministic-system seed deduplication.
 */

import { parentPort, workerData } from "node:worker_threads";
import { buildMatrixWorkItems } from "../scripts/test_matrix_sharding.js";
import assert from "node:assert/strict";
import { loadTopics } from "../src/topics/index.js";
import { parseMathAST } from "../src/cas/ast.js";
import { generateProblem } from "../src/core/problem_gen.js";
import { valueToCoherentBase, formatValueInUnit } from "../src/cas/units/index.js";
import { validateDerivationLatex, validateStatementLatex } from "./latex_oracle.js";
import {
  SEEDS, GEN_SEEDS, mulberry32, withSeededRandom,
  unitLevels, coveringRows, restate, collectSteps, checkStep, levelStats
} from "./matrix_helpers.js";

function collectCalls(n, acc = new Set()) {
  if (!n) return acc;
  if (n.type === "call") { acc.add(n.fn); collectCalls(n.arg, acc); }
  else if (n.type === "group") collectCalls(n.expr, acc);
  else if (n.type === "binary") { collectCalls(n.left, acc); collectCalls(n.right, acc); }
  return acc;
}

function tagsOf(step, tUnit, varsDb) {
  const tags = [];
  if (!tUnit || tUnit === "dimless" || tUnit === "ratio" || tUnit === "%") tags.push("target:dimless");
  for (const fn of collectCalls(parseMathAST(step.rhsExpr))) tags.push(`call:${fn}`);
  if (step.requiredUnits) tags.push("requiredUnits");
  const dims = new Set(step.nodes.map(k => varsDb[k]?.dimension).filter(Boolean));
  if (dims.size > 2) tags.push("mixed-dims");
  for (const d of dims) tags.push(`dim:${d}`);
  return tags;
}

function normalizeLatexStructure(derivLatex) {
  return derivLatex.replace(/[+-]?\d[\d.,{}]*(?:e[+-]?\d+)?/gi, "0");
}

function sameSystemState(a, b) {
  if (!a || !b) return false;
  const keysA = Object.keys(a).filter(k => !k.startsWith("_")).sort();
  const keysB = Object.keys(b).filter(k => !k.startsWith("_")).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (k !== keysB[i] || a[k] !== b[k] || a._u?.[k] !== b._u?.[k]) return false;
  }
  return true;
}

async function runMatrixWorkItemsLocal(workItems) {
  if (!Array.isArray(workItems) || workItems.length === 0) {
    throw new Error("Derivation matrix worker requires at least one work item.");
  }
  const topicIds = [...new Set(workItems.map(item => item.topicId))];
  const topics = await loadTopics(topicIds);
  const topicsById = new Map(topics.map(topic => [topic.id, topic]));
  for (const item of workItems) {
    const topic = topicsById.get(item.topicId);
    if (!topic) throw new Error(`Unknown matrix topic in work item: ${item.topicId}`);
    if (item.layer === "steps") {
      if (item.system !== "SI" && item.system !== "US") throw new Error(`Invalid step-system work item: ${item.system}`);
      const existsInSystemRelations = topic.solverRelations.some(relation =>
        (relation.variants?.[item.system]?.nodes || relation.nodes || []).includes(item.targetVar)
      );
      if (typeof item.targetVar !== "string" || !existsInSystemRelations || topic.varsDb[item.targetVar]?.isConstant) {
        throw new Error(`Invalid step target work item: ${item.topicId}/${item.system}/${item.targetVar}`);
      }
    } else if (item.layer === "generator") {
      if (!["SI", "US", "MIXED"].includes(item.mode) || !GEN_SEEDS.includes(item.seed)) {
        throw new Error(`Invalid generator work item: ${item.mode}/${item.seed}`);
      }
    } else {
      throw new Error(`Unknown derivation matrix work-item layer: ${item.layer}`);
    }
  }
  const seenLatexTemplates = new Set();
  const validateLatexFast = (derivLatex) => {
    const tpl = normalizeLatexStructure(derivLatex);
    if (!seenLatexTemplates.has(tpl)) {
      validateDerivationLatex(derivLatex);
      seenLatexTemplates.add(tpl);
      return;
    }
    assert.ok(typeof derivLatex === "string" && derivLatex.length > 0, "Derivation LaTeX must be non-empty");
    assert.ok(derivLatex.includes("\\boxed{"), "Derivation step missing boxed answer");
    assert.ok(derivLatex.includes("="), "Derivation step missing equality");
    assert.ok(!derivLatex.includes("\\cdot^"), `\\cdot cannot take a direct superscript in step: ${derivLatex}`);
    assert.ok(!derivLatex.includes("\\cancel{}") && !derivLatex.includes("\\cancel{ }"), `Empty cancel bracket in step: ${derivLatex}`);
    assert.ok(!derivLatex.includes("\\cfrac{\\cfrac{\\cfrac{"), `Illegal nested fraction tower (exceeds 2 levels) in step: ${derivLatex}`);
  };

  const failures = [];
  let cases = 0;

  // Layer 1: Pairwise step-level covering matrix. Work items are split by
  // target variable, then coalesced within each worker to share system setup.
  const stepGroups = new Map();
  for (const item of workItems) {
    if (item.layer !== "steps") continue;
    const key = `${item.topicId}|${item.system}`;
    if (!stepGroups.has(key)) {
      stepGroups.set(key, {
        topicId: item.topicId,
        system: item.system,
        targetVars: new Set()
      });
    }
    stepGroups.get(key).targetVars.add(item.targetVar);
  }

  for (const group of stepGroups.values()) {
    const topic = topicsById.get(group.topicId);
    const sys = group.system;
    let firstSeedState = null;
    for (const seed of SEEDS) {
      let S;
      try { S = withSeededRandom(seed, () => topic.createSystem({ sys })); }
      catch (e) {
        failures.push({ layer: "createSystem", where: `${topic.id}[${sys}]`, msg: e.message });
        continue;
      }

      if (firstSeedState && sameSystemState(firstSeedState, S)) continue;
      if (!firstSeedState) firstSeedState = S;

      for (const step of collectSteps(topic, sys, S, { targetVars: group.targetVars })) {
        const rhsAst = parseMathAST(step.rhsExpr);
        const callNames = [...collectCalls(rhsAst)];
        const dimensions = [...new Set(step.nodes.map(key => topic.varsDb[key]?.dimension).filter(Boolean))];
        const rng = mulberry32(seed * 7919 + step.targetVar.length);
        const tokens = [...new Set([...step.nodes, step.targetVar])].filter(key => topic.varsDb[key]);
        const levels = tokens.map(key => unitLevels(
          S._u?.[key] || topic.varsDb[key].unit,
          topic.varsDb[key],
          rng,
          S[key]
        ));
        const rows = coveringRows(levels.map(level => level.length), rng);

        const targetIndex = tokens.indexOf(step.targetVar);
        rows.push(tokens.map((key, index) => {
          const canonicalIndex = levels[index].indexOf(levels[targetIndex][0]);
          return canonicalIndex >= 0 ? canonicalIndex : 0;
        }));

        for (const row of rows) {
          cases++;
          const unitsByToken = Object.fromEntries(tokens.map((key, index) => [key, levels[index][row[index]]]));
          const strictOutputUnit = step.requiredUnits?.[step.targetVar];
          if (strictOutputUnit) unitsByToken[step.targetVar] = strictOutputUnit;
          const where = `${topic.id}[${sys}] ${step.id} -> ${step.targetVar} {${tokens.map(key => `${key}:${unitsByToken[key]}`).join(", ")}} seed=${seed}`;
          const S2 = restate(S, tokens, unitsByToken, topic.varsDb, sys);
          const cur = { ...step, expectedVal: S2[step.targetVar] };
          const tUnit = S2._u?.[step.targetVar] || topic.varsDb[step.targetVar].unit;
          const changed = tokens.filter(key =>
            unitsByToken[key] !== (S._u?.[key] || topic.varsDb[key].unit)
          ).length;

          const tags = [];
          if (!tUnit || tUnit === "dimless" || tUnit === "ratio" || tUnit === "%") tags.push("target:dimless");
          for (const fn of callNames) tags.push(`call:${fn}`);
          if (step.requiredUnits) tags.push("requiredUnits");
          if (dimensions.length > 2) tags.push("mixed-dims");
          for (const dimension of dimensions) tags.push(`dim:${dimension}`);

          const res = checkStep({
            step: cur,
            S: S2,
            varsDb: topic.varsDb,
            relations: topic.solverRelations,
            where,
            topicTag: `${topic.id}[${sys}]`,
            tags,
            changed,
            rhsAst,
            validateLatexFn: validateLatexFast
          });
          failures.push(...res.failures);
        }
      }
    }
  }

  // Layer 2: Seeded problem-generator matrix. Each topic/mode/seed is a
  // separate task, so a single expensive topic cannot pin an entire shard.
  for (const item of workItems) {
    if (item.layer !== "generator") continue;
    const topic = topicsById.get(item.topicId);
    const mode = item.mode;
    const seed = item.seed;
    const mastery = seed % 3 === 0 ? 0 : (seed % 3 === 1 ? 0.5 : 0.9);
    const genWhere = `${topic.id}[gen:${mode}] seed=${seed}`;
    let problem;
    try {
      problem = withSeededRandom(seed, () => generateProblem(topic, () => mastery, { mode }));
    } catch (e) {
      failures.push({ layer: "generateProblem", where: genWhere, topic: `${topic.id}[${mode}]`, msg: e.message });
      continue;
    }
    if (!problem) {
      failures.push({ layer: "generateProblem", where: genWhere, topic: `${topic.id}[${mode}]`, msg: "returned null" });
      continue;
    }

    try {
      validateStatementLatex(problem.statement, genWhere);
    } catch (e) {
      failures.push({ layer: "statement-latex", where: genWhere, topic: `${topic.id}[${mode}]`, msg: e.message });
    }

    for (const gVar of problem.givens) {
      const val = problem.system[gVar];
      const meta = problem.varsDb[gVar] || {};
      const unit = problem.system._u?.[gVar] || meta.unit;
      if (typeof val !== "number" || isNaN(val) || !unit) {
        failures.push({ layer: "given-invalid", where: `${genWhere} given=${gVar}`, topic: `${topic.id}[${mode}]`, msg: `val=${val}, unit=${unit}` });
        continue;
      }
      const baseVal = valueToCoherentBase(val, unit, meta.dimension);
      if (!Number.isFinite(baseVal)) {
        failures.push({ layer: "given-nonfinite", where: `${genWhere} given=${gVar}`, topic: `${topic.id}[${mode}]`, msg: `baseVal=${baseVal}` });
      }
    }

    for (const step of problem.solution) {
      cases++;
      const meta = problem.varsDb[step.targetVar] || {};
      const tUnit = problem.system._u?.[step.targetVar] || meta.unit || "";
      const where = `${topic.id}[gen:${mode}] ${step.id || step.eqId} -> ${step.targetVar} seed=${seed}`;

      if (!step.isFaded) {
        if (typeof step.expectedVal !== "number" || !Number.isFinite(step.expectedVal)) {
          failures.push({ layer: "step-nonfinite", where, topic: `${topic.id}[${mode}]`, msg: `expectedVal=${step.expectedVal}` });
          continue;
        }
        const baseVal = valueToCoherentBase(step.expectedVal, tUnit, meta.dimension);
        const projected = formatValueInUnit(baseVal, tUnit, meta.dimension);
        const relErr = Math.abs(projected - step.expectedVal) / (Math.abs(step.expectedVal) || 1);
        if (!Number.isFinite(baseVal) || !(relErr < 1e-3)) {
          failures.push({ layer: "step-roundtrip", where, topic: `${topic.id}[${mode}]`, msg: `expected ${step.expectedVal}, projected ${projected}` });
        }
      }

      const res = checkStep({
        step,
        S: problem.system,
        varsDb: problem.varsDb,
        relations: topic.solverRelations,
        allSteps: problem.allSteps,
        where,
        topicTag: `${topic.id}[gen:${mode}]`,
        tags: tagsOf(step, tUnit, problem.varsDb),
        changed: 0,
        validateLatexFn: validateLatexFast
      });
      failures.push(...res.failures);
    }
  }

  return { failures, cases, skipped: levelStats.skipped };
}

export async function runMatrixForWorkItems(workItems) {
  return runMatrixWorkItemsLocal(workItems);
}

export async function runMatrixForTopicIds(topicIds) {
  const topics = await loadTopics(topicIds);
  return runMatrixForWorkItems(buildMatrixWorkItems(topics, GEN_SEEDS));
}

if (parentPort && workerData) {
  runMatrixForWorkItems(workerData.workItems)
    .then(res => parentPort.postMessage(res))
    .catch(err => { throw err; });
}
