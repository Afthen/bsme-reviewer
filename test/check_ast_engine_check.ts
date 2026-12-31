import test from "node:test";
import assert from "node:assert/strict";
import { findRuntimeFormulaEvaluation } from "../scripts/ci/check_ast_engine.js";

const entry = (path: string, content: string) => ({ path, content });

test("AST engine check flags eval() in src", () => {
  const findings = findRuntimeFormulaEvaluation([entry("src/core/knowledge/equation.ts", "const x = eval('1+1');")]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.code, "runtime-formula-evaluation");
  assert.ok(findings[0]?.path.includes("equation.ts"));
});

test("AST engine check flags new Function() in src", () => {
  const findings = findRuntimeFormulaEvaluation([
    entry("src/cas/ast.ts", "const fn = new Function('a', 'return a;');")
  ]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.code, "runtime-formula-evaluation");
});

test("AST engine check passes a clean AST-based file", () => {
  const findings = findRuntimeFormulaEvaluation([
    entry("src/core/knowledge/graph_solver.ts", "export const solve = (node) => node.reduce();")
  ]);
  assert.equal(findings.length, 0);
});

test("AST engine check ignores vendor files", () => {
  const findings = findRuntimeFormulaEvaluation([
    entry("src/vendor/iapws-if97/index.ts", "const x = eval('1');")
  ]);
  assert.equal(findings.length, 0);
});
