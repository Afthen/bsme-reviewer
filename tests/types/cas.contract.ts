import type { BinaryOperator, EvaluationState, MathAst, UnitResolver } from "../../src/cas/ast.js";
import { astToExprStr, evalAST, parseMathAST } from "../../src/cas/ast.js";
import type { InversionResult, IsolationResult, VariableDatabase } from "../../src/cas/algebra.js";
import { invertEquationAST, isolateVariable, resolveCanonicalKey } from "../../src/cas/algebra.js";
import type { SubstitutionMap } from "../../src/cas/latex.js";
import { astToLatex, casToTex } from "../../src/cas/latex.js";
import type { DimensionalAuditResult, EquationEntity, EquationEntityAudit, UnitOverrideMap } from "../../src/cas/units/dimensional_analysis.js";
import { auditEquationDimensions, auditEquationEntity, auditExpressionDimensions } from "../../src/cas/units/dimensional_analysis.js";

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

const varsDb: VariableDatabase = { velocity: { aliases: ["v"], symbol: "v" } };
const canonicalKey: string = resolveCanonicalKey("v", varsDb);
const isolation: Readonly<IsolationResult> = isolateVariable("y = x + 1", "x", varsDb);
const inversion: InversionResult = invertEquationAST(parseMathAST("x + 1"), parseMathAST("2"), "x");
const substitutions: SubstitutionMap = { x: "2" };
const latex: string = astToLatex(parseMathAST("x"), substitutions, varsDb);
const equationLatex: string = casToTex("x + 1 = 2", varsDb);
void [canonicalKey, isolation, inversion, latex, equationLatex];

const requiredUnits: UnitOverrideMap = { x: "m", a: "m", b: "m" };
const dimensionalResult: DimensionalAuditResult = auditExpressionDimensions("a + b", "x", varsDb, requiredUnits);
const equationResult: DimensionalAuditResult = auditEquationDimensions("x = a + b", varsDb, requiredUnits);
const equationEntity: EquationEntity = { baseFormula: "x = a + b", requiredUnits };
const equationAudit: EquationEntityAudit = auditEquationEntity(equationEntity, varsDb);
void [dimensionalResult, equationResult, equationAudit];
