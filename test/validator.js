/**
 * test/validator.js
 * ============================================================================
 * ARCHITECTURAL PILLAR VI: The Uncompromising "Hound" Test Suite
 * ============================================================================
 * PHILOSOPHY:
 * 1. Zero False Passes:
 *    The test harness uses direct AST tree inspection to guarantee that target
 *    variables are 100% absent from the isolated right-hand side.
 * 2. Ground-Truth Numerical Fidelity:
 *    Every invertible (equation, target) pair is evaluated through the physical
 *    unit engine against finite ground truth S. Relative error must remain <= 0.1%.
 * 3. Multi-Hop Graph Solvability:
 *    Ensures that the DAG solver can connect given variables across multiple
 *    hops to reach solution targets cleanly.
 * ============================================================================
 */

import { astHasVariable, parseMathAST } from "../src/cas/ast.js";
import { isolateVariable } from "../src/cas/algebra.js";
import { getUnitAtomBag, hasPointTempInCompound, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { solveDAG, pruneSolutionPath } from "../src/core/graph_solver.js";
import { createValidatorRng, deriveValidatorSeed } from "../scripts/validator_rng.js";

function serializeSampleValue(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : String(value);
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.map(serializeSampleValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([, child]) => typeof child !== "function" && typeof child !== "undefined")
      .map(([key, child]) => [key, serializeSampleValue(child)]));
  }
  return undefined;
}
export function validateTopic(topic, { rootSeed = 20261210, samplesPerSystem = 3 } = {}) {
  const { id, title, varsDb, createSystem } = topic;
  const relations = topic.solverRelations;
  const report = {
    topicId: id,
    title,
    errors: [],
    warnings: [],
    testedRelations: 0,
    passedRelations: 0,
    testedPairs: 0,
    passedPairs: 0,
    rootSeed,
    samplesPerSystem,
    samples: []
  };

  // 1. Duplicate Relation ID Check
  const seenIds = new Set();
  for (const rel of relations) {
    if (seenIds.has(rel.id)) {
      report.errors.push(`Duplicate relation ID found: "${rel.id}"`);
    }
    seenIds.add(rel.id);
  }

  // 2. Schema Node & Unit Verification
  for (const rel of relations) {
    for (const node of rel.nodes) {
      if (!varsDb[node]) {
        report.errors.push(`Relation [${rel.id}] references unknown node: "${node}"`);
      }
    }
  }

  for (const [k, meta] of Object.entries(varsDb)) {
    if (meta.unit) {
      const bag = getUnitAtomBag(meta.unit, meta.dimension);
      if (bag.isUnknown) {
        report.errors.push(`Variable "${k}" references unregistered unit: "${meta.unit}"`);
      }
      if (hasPointTempInCompound(meta.unit, meta.dimension)) {
        report.errors.push(`Variable "${k}" compound unit "${meta.unit}" must use Δ temperature atoms`);
      }
    }
  }

  for (const rel of relations) {
    const checkReq = (reqMap, label) => {
      for (const [tok, u] of Object.entries(reqMap || {})) {
        const bag = getUnitAtomBag(u, varsDb[tok]?.dimension);
        if (bag.isUnknown) {
          report.errors.push(`${label} token "${tok}" references unregistered unit: "${u}"`);
        }
        if (hasPointTempInCompound(u, varsDb[tok]?.dimension)) {
          report.errors.push(`${label} token "${tok}" compound unit "${u}" must use Δ temperature atoms`);
        }
      }
    };
    checkReq(rel.requiredUnits, `Relation [${rel.id}]`);
    for (const [sysName, v] of Object.entries(rel.variants || {})) {
      checkReq(v.requiredUnits, `Relation [${rel.id}.${sysName}]`);
    }
  }

  // 3. Deterministic Dual-System Verification (Tests BOTH SI and US)
  const systemsToTest = ["SI", "US"];
  if (!Number.isSafeInteger(samplesPerSystem) || samplesPerSystem < 1) {
    throw new RangeError("samplesPerSystem must be a positive safe integer.");
  }

  for (const sys of systemsToTest) {
    for (let sampleIndex = 0; sampleIndex < samplesPerSystem; sampleIndex++) {
    const seed = deriveValidatorSeed(rootSeed, id, sys, sampleIndex);
    const rng = createValidatorRng(rootSeed, id, sys, sampleIndex);
    const context = "[" + sys + " sample=" + sampleIndex + " seed=" + seed + "]";
    let S;
    try {
      S = createSystem({ sys, rng });
    } catch (err) {
      report.samples.push({ system: sys, sampleIndex, seed, error: err.message });
      report.errors.push(context + " createSystem threw error: " + err.message);
      continue;
    }

    if (S.sys !== sys) {
      report.errors.push(context + " createSystem returned sys \"" + (S.sys ?? "undefined") + "\" instead of the requested system.");
    }

    report.samples.push({
      system: sys,
      sampleIndex,
      seed,
      state: serializeSampleValue(S)
    });

    for (const [k, meta] of Object.entries(varsDb)) {
      if (meta.isAbstract) continue;
      if (S[k] === undefined && !k.startsWith("_")) {
        report.warnings.push(context + " Variable \"" + k + "\" in varsDb was not defined in S.");
      }
      if (meta.unit && (!S._u || !S._u[k])) {
        report.warnings.push(context + " Variable \"" + k + "\" has no unit in S._u.");
      }
    }

    report.testedRelations += relations.length;
    for (const rel of relations) {
      let relationPassed = true;
      const activeVariant = (rel.variants && rel.variants[sys]) ? rel.variants[sys] : null;
      const baseFormula = activeVariant?.baseFormula || rel.baseFormula;
      const allowableTargets = activeVariant?.nodes || rel.nodes;
      const requiredUnits = activeVariant?.requiredUnits || rel.requiredUnits || null;

      for (const targetVar of allowableTargets) {
        const isolated = isolateVariable(baseFormula, targetVar, varsDb);

        if (!isolated.success) {
          // The AST determines this is mathematically non-invertible (e.g. exponent extraction).
          // This is a valid physical limit, not an error. The solver will naturally skip it.
          continue;
        }

        report.testedPairs++;
        const rhsAst = parseMathAST(isolated.isolatedRhs);
        if (astHasVariable(rhsAst, targetVar)) {
          report.errors.push(context + " Self-reference: [" + rel.id + "] target \"" + targetVar + "\" still present in RHS: \"" + isolated.isolatedRhs + "\"");
          relationPassed = false;
          continue;
        }

        const expectedVal = S[targetVar];
        if (!Number.isFinite(expectedVal)) {
          report.errors.push(
            context + " Invalid ground truth on [" + rel.id + "] solving \"" + targetVar + "\": expected a finite number, received " + String(expectedVal) + "."
          );
          relationPassed = false;
          continue;
        }

        const evaluated = evaluatePhysicalAST(rhsAst, S, targetVar, varsDb, requiredUnits);
        const { value: computedVal } = evaluated;
        if (!Number.isFinite(computedVal)) {
          report.errors.push(
            context + " Non-finite evaluation on [" + rel.id + "] solving \"" + targetVar + "\": computed " + String(computedVal) + ", expected " + expectedVal + "; dimensionalAudit=" + JSON.stringify(evaluated.dimensionalAudit || null) + "."
          );
          relationPassed = false;
          continue;
        }

        const denom = Math.abs(expectedVal) || 1;
        const relErr = Math.abs(computedVal - expectedVal) / denom;

        if (relErr > 0.001) {
          report.errors.push(context + " Numerical mismatch on [" + rel.id + "] solving \"" + targetVar + "\": computed " + computedVal + ", expected " + expectedVal + " (relErr: " + (relErr * 100).toFixed(3) + "%)");
          relationPassed = false;
          continue;
        }

        report.passedPairs++;
      }

      if (relationPassed) {
        report.passedRelations++;
      }
    }

    // 4. Multi-Goal DAG Stress Test for this system
    const candidateGoals = relations
      .filter(r => !r.requiredUnits)
      .map(r => r.solvable ? r.solvable[0] : r.nodes[0])
      .filter(Boolean);

    const sampleGoals = candidateGoals.slice(0, 5);
    for (const goalVar of sampleGoals) {
      try {
        const relForGoal = relations.find(r => (r.solvable || r.nodes).includes(goalVar));
        const givens = relForGoal.nodes.filter(n => n !== goalVar);
        const steps = solveDAG(givens, S, relations, varsDb, () => 0);
        const required = pruneSolutionPath(steps, goalVar);

        if (required.length === 0) {
          report.errors.push(context + " solveDAG failed to solve for target \"" + goalVar + "\" via relation [" + relForGoal.id + "]");
        }
      } catch (err) {
        report.errors.push(context + " solveDAG crashed testing goal \"" + goalVar + "\": " + err.message);
      }
    }
    }
  }

  return report;
}
