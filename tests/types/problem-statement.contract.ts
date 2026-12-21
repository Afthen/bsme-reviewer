import {
  buildStatementIR,
  createStatementChooser,
  composeStatementIR,
  validateStatementIR,
  validateStatementComposition,
  type StatementIR,
  type StatementIRInput,
  type StatementComposition
} from "../../src/core/statement_ir.js";
import {
  buildProblemStatement,
  buildProblemStatementDocument,
  renderProblemStatementDocument,
  composeProblemStatementBlocks,
  type StatementBlock,
  type ProblemStatementSystem
} from "../../src/core/problem_statement.js";

const varsDb = {
  force: { name: "Force", symbol: "F", unit: "N", dimension: "force" }
};
const system: ProblemStatementSystem = { force: 12, _u: { force: "N" } };
const input: StatementIRInput = {
  givens: ["force"],
  visibleGoals: ["force"],
  system,
  varsDb,
  topicConfig: { id: "typed-topic", title: "Typed system" }
};
const ir: StatementIR = buildStatementIR(input);
const validation = validateStatementIR(ir);
const composition: StatementComposition = composeStatementIR(ir, createStatementChooser(42));
const compositionValidation = validateStatementComposition(ir, composition.selected);
const document: readonly StatementBlock[] = buildProblemStatementDocument(
  ["force"], ["force"], system, varsDb, input.topicConfig
);
const html: string = buildProblemStatement(["force"], ["force"], system, varsDb, input.topicConfig);
const rendered: string = renderProblemStatementDocument(document);
const blocks: StatementBlock[] = composeProblemStatementBlocks(
  { type: "paragraph", role: "opening", content: [{ type: "text", text: "Given." }], sourceFactIds: [] },
  document,
  { type: "paragraph", role: "closing", content: [{ type: "text", text: "Determine." }], sourceFactIds: [] },
  () => 0.5
);
void [validation, compositionValidation, html, rendered, blocks];
