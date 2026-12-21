import {
  flattenUnitAST,
  parseUnitAST,
  tokenizeUnitExpr,
  type UnitExpression,
  type UnitFactor,
  type UnitToken
} from "../../src/cas/units/ast.js";

const tokens: UnitToken[] = tokenizeUnitExpr("kg*m/s^2");
const expression: UnitExpression | null = parseUnitAST("kg*m/s^2");
const factors: UnitFactor[] = flattenUnitAST(expression);
void [tokens, factors];

// @ts-expect-error Lexer token kinds are a closed union.
const invalidToken: UnitToken = { type: "identifier", val: "m" };
// @ts-expect-error A unit node requires a numeric power.
const invalidExpression: UnitExpression = { type: "unit", prefix: null, base: "meter", raw: "m" };
void [invalidToken, invalidExpression];
