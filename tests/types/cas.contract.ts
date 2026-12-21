import type { BinaryOperator, EvaluationState, MathAst, UnitResolver } from "../../src/cas/ast.js";
import { astToExprStr, evalAST, parseMathAST } from "../../src/cas/ast.js";

const expression: MathAst = {
  type: "binary",
  op: "+" satisfies BinaryOperator,
  left: { type: "num", val: "1" },
  right: { type: "id", name: "x" }
};
const state: EvaluationState = { x: 2 };
const unitResolver: UnitResolver = (_argument, value) => value;
const parsed: MathAst | null = parseMathAST("x + 1");
const serialized: string = astToExprStr(parsed);
const evaluated: number = evalAST(expression, state, unitResolver);

void [serialized, evaluated];
