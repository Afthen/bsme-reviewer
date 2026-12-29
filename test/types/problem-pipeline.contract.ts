import type {
  EquationPathResult,
  EquationSelectionFrontier,
  LearnerDerivation,
  ProblemSession,
  SolutionDerivationLayers
} from "../../src/core/problem/problem_types.js";
import {
  ensureProblemMeasurementId,
  createProblemMeasurementEventId,
  saveProblemSession,
  loadProblemSession,
  restoreProblemSession,
  clearProblemSession
} from "../../src/core/problem/problem_session.js";
import {
  getEquationSelectionCandidates,
  buildEquationSelectionExercise,
  getEquationSelectionFrontier,
  assessEquationChoice,
  validateEquationPath
} from "../../src/core/knowledge/equation_path.js";
import {
  findLearnerAvailableDerivation,
  getLearnerVisibleEquationDerivation,
  getUnansweredPrerequisiteSteps,
  projectLearnerKnowledge,
  getInferablePrerequisiteChain
} from "../../src/core/study/learner_knowledge.js";
import { buildSolutionDerivationLayers } from "../../src/core/knowledge/solution_derivation.js";

const ensureId: typeof ensureProblemMeasurementId = ensureProblemMeasurementId;
const createEventId: typeof createProblemMeasurementEventId = createProblemMeasurementEventId;
const saveSession: typeof saveProblemSession = saveProblemSession;
const loadSession: typeof loadProblemSession = loadProblemSession;
const restoreSession: typeof restoreProblemSession = restoreProblemSession;
const clearSession: typeof clearProblemSession = clearProblemSession;
const candidates: typeof getEquationSelectionCandidates = getEquationSelectionCandidates;
const buildExercise: typeof buildEquationSelectionExercise = buildEquationSelectionExercise;
const frontier: typeof getEquationSelectionFrontier = getEquationSelectionFrontier;
const assessChoice: typeof assessEquationChoice = assessEquationChoice;
const validatePath: typeof validateEquationPath = validateEquationPath;
const findDerivation: typeof findLearnerAvailableDerivation = findLearnerAvailableDerivation;
const visibleDerivation: typeof getLearnerVisibleEquationDerivation = getLearnerVisibleEquationDerivation;
const unanswered: typeof getUnansweredPrerequisiteSteps = getUnansweredPrerequisiteSteps;
const projectKnowledge: typeof projectLearnerKnowledge = projectLearnerKnowledge;
const inferChain: typeof getInferablePrerequisiteChain = getInferablePrerequisiteChain;
const buildLayers: typeof buildSolutionDerivationLayers = buildSolutionDerivationLayers;

const session: ProblemSession | null = null;
const pathResult: EquationPathResult | null = null;
const selectionFrontier: EquationSelectionFrontier | null = null;
const learnerDerivation: LearnerDerivation | null = null;
const layers: SolutionDerivationLayers | null = null;
void [
  ensureId, createEventId, saveSession, loadSession, restoreSession, clearSession,
  candidates, buildExercise, frontier, assessChoice, validatePath, findDerivation,
  visibleDerivation, unanswered, projectKnowledge, inferChain, buildLayers,
  session, pathResult, selectionFrontier, learnerDerivation, layers
];
