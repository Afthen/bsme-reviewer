import { defineRelation, compileRelations, expandIndexedVarsDb, systemUnitVariants, type CompiledRelation } from "../../src/core/knowledge/relation_builder.js";
import {
  defineEquation,
  getSolverRelations,
  applyDimensionalSolverAdmission,
  validateEquationDerivations,
  getDerivationGraph,
  type EquationEntityLike,
  type SolverAdmissionResult
} from "../../src/core/knowledge/equation.js";
import { solveDAG, canSolveTarget, pruneSolutionPath, type SolutionStep } from "../../src/core/knowledge/graph_solver.js";
import { DIMENSIONS } from "../../src/core/physics/dimensions.js";

const varsDb = {
  force: { unit: "N", dimension: DIMENSIONS.FORCE },
  mass: { unit: "kg", dimension: DIMENSIONS.MASS },
  acceleration: { unit: "m/s^2", dimension: DIMENSIONS.ACCELERATION }
};
const variants = systemUnitVariants(
  "force = mass * acceleration",
  { force: "N", mass: "kg", acceleration: "m/s^2" },
  { force: "lb_f", mass: "slug", acceleration: "ft/s^2" }
);
const built = defineRelation({
  id: "typed_newton",
  name: "Newton's second law",
  formula: "force = mass * acceleration",
  ...variants
}, { varsDb });
const relation: CompiledRelation = Array.isArray(built) ? built[0] as CompiledRelation : built;
const batch: readonly CompiledRelation[] = compileRelations([relation]);
const expanded = expandIndexedVarsDb({ force_i: { name: "Force {i}", unit: "N" } }, 3);
const equation: EquationEntityLike = defineEquation({
  id: "typed_equation",
  name: "Typed equation",
  canonicalTex: "F=ma",
  formula: "force = mass * acceleration",
  ...variants
}) as EquationEntityLike;
const solverRelations = getSolverRelations([equation], varsDb);
const admission = applyDimensionalSolverAdmission(equation, varsDb);
const audit: SolverAdmissionResult | EquationEntityLike = admission as SolverAdmissionResult | EquationEntityLike;
const valid: true = validateEquationDerivations([equation]);
const graph = getDerivationGraph({ nodes: [], edges: [] });
const steps: SolutionStep[] = solveDAG(["mass", "acceleration"], {
  mass: 2, acceleration: 3, force: 6
}, solverRelations, varsDb);
const reachable: boolean = canSolveTarget(["mass", "acceleration"], "force", solverRelations, {}, varsDb);
const pruned: SolutionStep[] = pruneSolutionPath(steps, "force");
void [relation, batch, expanded, audit, valid, graph, reachable, pruned];
