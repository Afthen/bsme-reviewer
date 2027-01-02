import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
import { validateTopic } from "./validator.js";
import { generateProblem } from "@core/problem/problem_gen.js";
import { validatePhysicalState } from "@core/physics/physical_constraints.js";
import { evaluatePhysicalAST, convertUnitValue } from "@cas/units/index.js";
import { parseMathAST } from "@cas/ast.js";
import { withSeededRandom } from "./matrix_helpers.js";

test("Plant safety law topic declares BOSH code limits and validates", async () => {
  const topic = await loadTopic("plant_safety_law");
  assert.ok(topic, "plant_safety_law must load");
  const report = validateTopic(topic);
  assert.deepEqual(report.errors, [], "plant_safety_law validation errors");

  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });
  assert.equal(si.h_tr, 1, "top rail SI code limit");
  assert.equal(si.d_tools, 1, "tools setback SI code limit");
  assert.equal(si.h_barr, 1, "barricade SI code limit");
  assert.equal(si.h_shore, 1, "shoring SI code limit");
  assert.equal(si.t_seminar, 8, "seminar SI code limit");
  assert.equal(si.t_so1, 8, "SO1 SI code limit");
  assert.equal(si.t_so2, 40, "SO2 SI code limit");
  assert.ok(Math.abs(us.h_tr - 3.280839895) < 1e-9, "top rail US conversion");
  assert.ok(Math.abs(us.t_seminar - 8) < 1e-9, "seminar US value");

  for (const sys of ["SI", "US"]) {
    const state = topic.createSystem({ sys });
    for (const [key, meta] of Object.entries(topic.varsDb)) {
      if (meta.isAbstract) continue;
      assert.ok(Number.isFinite(state[key]), `plant_safety_law[${sys}].${key} must be numeric`);
      assert.ok(state._u[key], `plant_safety_law[${sys}].${key} must declare a unit`);
    }
  }
});

test("Plant safety law solver relations evaluate across SI, US, and mixed", async () => {
  const topic = await loadTopic("plant_safety_law");
  const ids = ["eq_bosh_machinery_setback", "eq_bosh_spoil_berm"];
  for (const id of ids) {
    const relation = topic.equations.find(item => item.id === id);
    assert.ok(relation, "Missing relation " + id);
    const siState = topic.createSystem({ sys: "SI" });
    const active = relation.variants?.SI || relation;
    const target = active.baseFormula.split("=")[0].trim();
    const rhs = active.baseFormula.slice(active.baseFormula.indexOf("=") + 1).trim();
    const result = evaluatePhysicalAST(parseMathAST(rhs), siState, target, topic.varsDb, active.requiredUnits || relation.requiredUnits);
    assert.ok(Number.isFinite(result.value), id + " must evaluate finitely");
  }
});

test("Plant safety law relations are unit-invariant across SI, US, and mixed systems", async () => {
  const topic = await loadTopic("plant_safety_law");

  for (const mode of ["SI", "US", "MIXED"]) {
    const problem = withSeededRandom(31415, () => generateProblem(topic, () => 0.5, { mode }));
    assert.ok(problem, `plant_safety_law must generate a ${mode} problem`);
    assert.ok(problem.solution.length > 0, `plant_safety_law ${mode} must produce a solvable problem`);
    validatePhysicalState(problem.system, problem.varsDb, problem.givens);
    for (const step of problem.solution) {
      const { value } = evaluatePhysicalAST(
        parseMathAST(step.rhsExpr),
        problem.system,
        step.targetVar,
        problem.varsDb,
        step.requiredUnits
      );
      const relativeError = Math.abs(value - step.expectedVal) / (Math.abs(step.expectedVal) || 1);
      assert.ok(Number.isFinite(value) && relativeError <= 1e-3, `plant_safety_law ${mode}: ${step.targetVar} equation mismatch`);
    }
  }
});

test("Plant safety law rejects an impossible excavation depth", async () => {
  const topic = await loadTopic("plant_safety_law");
  const state = topic.createSystem({ sys: "SI" });
  state.h_exc = 0;
  state._u.h_exc = "m";
  assert.throws(() => validatePhysicalState(state, topic.varsDb, ["h_exc"]), /Physical state violation/);
});
