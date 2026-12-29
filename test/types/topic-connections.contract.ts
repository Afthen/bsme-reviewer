import {
  CrossSubjectGenerationError,
  discoverCrossSubjectConnections,
  generateCrossSubjectProblem
} from "../../src/core/knowledge/topic_connections.js";
import type {
  CrossSubjectConnection,
  CrossSubjectProblem,
  CrossSubjectTopic
} from "../../src/core/knowledge/topic_connections.js";

const discover: typeof discoverCrossSubjectConnections = discoverCrossSubjectConnections;
const generate: typeof generateCrossSubjectProblem = generateCrossSubjectProblem;
const connection: CrossSubjectConnection | null = null;
const topic: CrossSubjectTopic | null = null;
const problem: CrossSubjectProblem | null = null;
const failure: typeof CrossSubjectGenerationError = CrossSubjectGenerationError;
void [discover, generate, connection, topic, problem, failure];
