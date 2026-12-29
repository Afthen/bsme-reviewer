import type { BinaryOperator, EvaluationState, MathAst, UnitResolver } from "../../src/cas/ast.js";
import { astToExprStr, evalAST, parseMathAST } from "../../src/cas/ast.js";
import type { InversionResult, IsolationResult, VariableDatabase } from "../../src/cas/algebra.js";
import { invertEquationAST, isolateVariable, resolveCanonicalKey } from "../../src/cas/algebra.js";
import type { SubstitutionMap } from "../../src/cas/latex.js";
import { astToLatex, casToTex } from "../../src/cas/latex.js";
import type { DimensionalAuditResult, EquationEntity, EquationEntityAudit, UnitOverrideMap } from "../../src/cas/units/dimensional_analysis.js";
import { auditEquationDimensions, auditEquationEntity, auditExpressionDimensions } from "../../src/cas/units/dimensional_analysis.js";
import type { PhysicalEvaluationState, TemperatureAnalysis, UnitAnalysisResult } from "../../src/cas/units/analysis.js";
import { analyzeTempAST, solveUnitAlgebra } from "../../src/cas/units/analysis.js";
import type { PhysicalEvaluationResult } from "../../src/cas/units/evaluator.js";
import { evaluatePhysicalAST, isExpressionInDegrees } from "../../src/cas/units/evaluator.js";
import { unitToCancelledTex } from "../../src/cas/units/definitions.js";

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

const physicalState: PhysicalEvaluationState = { x: 2, _u: { x: "m" } };
const temperatureAnalysis: TemperatureAnalysis = analyzeTempAST(parseMathAST("x"), key => physicalState._u?.[key], varsDb);
const unitAnalysis: UnitAnalysisResult = solveUnitAlgebra(parseMathAST("x"), physicalState, "x", "m", varsDb);
const physicalResult: PhysicalEvaluationResult = evaluatePhysicalAST(parseMathAST("x"), physicalState, "x", varsDb);
const angleCheck: boolean = isExpressionInDegrees(parseMathAST("x"), physicalState, varsDb);
void [temperatureAnalysis, unitAnalysis, physicalResult, angleCheck];

const partialCancellation: string = unitToCancelledTex("kg*m", false, null, new Set<number>([0]));
void partialCancellation;

import type { UnitFactor, UnitTokenEntry, ScaleConversionResult, DimensionalAuditResult as BarrelDimensionalAuditResult, UnitAnalysisResult as BarrelUnitAnalysisResult, PhysicalEvaluationResult as BarrelPhysicalEvaluationResult } from "../../src/cas/units/index.js";
import { parseUnitAST as parseUnitASTFromBarrel, formatPairConversion as formatPairConversionFromBarrel, auditExpressionDimensions as auditExpressionDimensionsFromBarrel, solveUnitAlgebra as solveUnitAlgebraFromBarrel, evaluatePhysicalAST as evaluatePhysicalASTFromBarrel } from "../../src/cas/units/index.js";

const barrelFactor: UnitFactor = { base: "meter", prefix: null, power: 1 };
const barrelToken: UnitTokenEntry = { tok: "x", uName: "m", exp: 1 };
const barrelScale: ScaleConversionResult = formatPairConversionFromBarrel("m", "cm");
const barrelAudit: BarrelDimensionalAuditResult = auditExpressionDimensionsFromBarrel("a + b", "x", varsDb);
const barrelAnalysis: BarrelUnitAnalysisResult = solveUnitAlgebraFromBarrel(parseMathAST("x"), physicalState, "x", "m", varsDb);
const barrelEvaluation: BarrelPhysicalEvaluationResult = evaluatePhysicalASTFromBarrel(parseMathAST("x"), physicalState, "x", varsDb);
const barrelAst = parseUnitASTFromBarrel("kg*m/s^2");
void [barrelFactor, barrelToken, barrelScale, barrelAudit, barrelAnalysis, barrelEvaluation, barrelAst];
