import {
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_METHODS,
  type QuadratureMethod,
  integrateUniform,
  uniformQuadratureFormula
} from "../../src/core/physics/numerical_quadrature.js";

const methods: readonly QuadratureMethod[] = QUADRATURE_METHODS;
const defaultMethod: QuadratureMethod = DEFAULT_QUADRATURE_METHOD;
const integral: number = integrateUniform([0, 1, 4], 1, "simpson_1_3");
const formula: string = uniformQuadratureFormula(["y0", "y1", "y2"], "h", "simpson_1_3", "A");

void methods;
void defaultMethod;
void integral;
void formula;
