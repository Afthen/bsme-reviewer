import { buildStatementIR, composeStatementIR, attachStatementMetadata } from "../../src/core/problem/statement_ir.js";
import {
  renderProblemStatementComposition,
  renderProblemStatementDocument
} from "../../src/core/problem/problem_statement.js";
import type {
  StatementDocument,
  StatementIRInput,
  StatementInlineSegment
} from "../../src/core/problem/statement_types.js";

const input: StatementIRInput = {
  givens: ["T_1"],
  visibleGoals: ["P_1"],
  system: {
    T_1: 25,
    P_1: 101.325,
    _u: { T_1: "°C", P_1: "kPa" }
  },
  varsDb: {
    T_1: { name: "Temperature", symbol: "T", unit: "°C", dimension: "Temperature" },
    P_1: { name: "Pressure", symbol: "P", unit: "kPa", dimension: "Pressure" }
  },
  topicConfig: { id: "statement-contract", noun: "system" }
};

const ir = buildStatementIR(input);
const compositions = composeStatementIR(ir);
const blocks = renderProblemStatementComposition(ir, compositions.selected);
const document: StatementDocument = attachStatementMetadata(blocks, ir, compositions);
const html: string = renderProblemStatementDocument(document);
const inline: StatementInlineSegment = { type: "text", text: html };

void inline;
