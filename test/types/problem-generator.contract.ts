import {
  ProblemGenerationDepthError,
  determineGraphDistance,
  generateAutonomousProblem,
  generateProblem,
  isGoalEligibleParameter,
  projectSolutionPathForStatement,
  snapProblemGivens
} from "../../src/core/problem/problem_gen.js";
import type { GeneratedProblem, ProblemTopic } from "../../src/core/problem/problem_types.js";

const generate: typeof generateProblem = generateProblem;
const generateAutonomous: typeof generateAutonomousProblem = generateAutonomousProblem;
const snap: typeof snapProblemGivens = snapProblemGivens;
const distance: typeof determineGraphDistance = determineGraphDistance;
const eligible: typeof isGoalEligibleParameter = isGoalEligibleParameter;
const project: typeof projectSolutionPathForStatement = projectSolutionPathForStatement;
const depthError: typeof ProblemGenerationDepthError = ProblemGenerationDepthError;
const topic: ProblemTopic | null = null;
const problem: GeneratedProblem | null = null;
void [generate, generateAutonomous, snap, distance, eligible, project, depthError, topic, problem];
