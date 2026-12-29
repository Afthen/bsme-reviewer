import { generateSelectedProblem } from "../../src/core/problem/problem_selection.js";
import type {
  ProblemSelectionOptions,
  SelectedProblemResult
} from "../../src/core/problem/problem_selection.js";
import type { CrossSubjectTopic } from "../../src/core/knowledge/topic_connections.js";

const generate: typeof generateSelectedProblem = generateSelectedProblem;
const options: ProblemSelectionOptions = { crossSubjectChance: 0.25 };
const result: SelectedProblemResult | null = null;
const topics: readonly CrossSubjectTopic[] = [];
void [generate, options, result, topics];
