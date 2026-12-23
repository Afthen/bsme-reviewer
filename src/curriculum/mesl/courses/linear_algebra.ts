import { DIMENSIONS } from "../../../core/dimensions.js";
import type { KnowledgeTopicInput } from "../../../core/engineering_theory.js";

const MIT = Object.freeze({
  citation: "MIT OpenCourseWare, 18.06SC Linear Algebra, Fall 2011: determinants, linear systems, eigenvalues and eigenvectors",
  url: "https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/"
});
function q(name: string, symbol: string, dimension: string, unit: string, semanticRole: string) {
  return Object.freeze({ name, symbol, dimension, unit, semanticRole, provenance: MIT });
}
function model(input: KnowledgeTopicInput): KnowledgeTopicInput {
  return Object.freeze({
    subject: "Advanced Mathematics",
    category: "MESL Course",
    assumptions: ["All matrix entries and right-hand-side components are real scalars; the stated matrix structure and non-singularity conditions apply."],
    ...input
  });
}

export const MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS: readonly KnowledgeTopicInput[] = Object.freeze([
  model({
    id: "mesl-advanced-math-2x2-determinant",
    title: "MESL Advanced Mathematics — Determinant of a 2×2 Matrix",
    varsDb: {
      detA: q("Determinant of matrix A", "detA", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-determinant"),
      a: q("Matrix entry a", "a", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      b: q("Matrix entry b", "b", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      c: q("Matrix entry c", "c", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      d: q("Matrix entry d", "d", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry")
    },
    equations: [{
      id: "determinant-2x2",
      name: "Determinant of a 2×2 matrix",
      baseFormula: "detA = a * d - b * c",
      kind: "matrix-determinant",
      assumptions: ["A is the 2×2 matrix [[a,b],[c,d]]."],
      provenance: MIT
    }]
  }),
  model({
    id: "mesl-advanced-math-cramers-rule-2x2",
    title: "MESL Advanced Mathematics — Cramer's Rule for a 2×2 System",
    varsDb: {
      x: q("First unknown", "x", DIMENSIONS.DIMENSIONLESS, "dimless", "linear-system-unknown"),
      y: q("Second unknown", "y", DIMENSIONS.DIMENSIONLESS, "dimless", "linear-system-unknown"),
      a: q("Coefficient a", "a", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      b: q("Coefficient b", "b", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      c: q("Coefficient c", "c", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      d: q("Coefficient d", "d", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-entry"),
      e: q("Right-hand side e", "e", DIMENSIONS.DIMENSIONLESS, "dimless", "linear-system-right-hand-side"),
      f: q("Right-hand side f", "f", DIMENSIONS.DIMENSIONLESS, "dimless", "linear-system-right-hand-side"),
      detA: q("Coefficient determinant", "detA", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-determinant")
    },
    equations: [
      { id: "cramers-rule-x", name: "Cramer's rule for x", baseFormula: "x = (e * d - b * f) / detA", kind: "linear-system-solution", assumptions: ["The coefficient determinant detA = a*d - b*c is nonzero."], provenance: MIT },
      { id: "cramers-rule-y", name: "Cramer's rule for y", baseFormula: "y = (a * f - e * c) / detA", kind: "linear-system-solution", assumptions: ["The coefficient determinant detA = a*d - b*c is nonzero."], provenance: MIT }
    ],
    constraints: [{ left: "detA", operator: "!=", right: 0, provenance: MIT }]
  }),
  model({
    id: "mesl-advanced-math-triangular-eigenvalues",
    title: "MESL Advanced Mathematics — Eigenvalues of a Triangular Matrix",
    varsDb: {
      eig1: q("First eigenvalue", "eig1", DIMENSIONS.DIMENSIONLESS, "dimless", "eigenvalue"),
      eig2: q("Second eigenvalue", "eig2", DIMENSIONS.DIMENSIONLESS, "dimless", "eigenvalue"),
      a: q("First diagonal entry", "a", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-diagonal-entry"),
      d: q("Second diagonal entry", "d", DIMENSIONS.DIMENSIONLESS, "dimless", "matrix-diagonal-entry")
    },
    equations: [
      { id: "triangular-eigenvalue-1", name: "First eigenvalue of a triangular matrix", baseFormula: "eig1 = a", kind: "matrix-eigenvalue", assumptions: ["The matrix is triangular, so its eigenvalues are its diagonal entries."], provenance: MIT },
      { id: "triangular-eigenvalue-2", name: "Second eigenvalue of a triangular matrix", baseFormula: "eig2 = d", kind: "matrix-eigenvalue", assumptions: ["The matrix is triangular, so its eigenvalues are its diagonal entries."], provenance: MIT }
    ]
  })
]);
